import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import {
  consultationSchema,
  updateLabTestSchema,
  finalizeConsultationSchema,
  patientSchema,
} from "@/lib/schemas";

async function getAdmin() {
  const m = await import("@/integrations/supabase/client.server");
  return m.supabaseAdmin;
}


async function getCallerCtx(supabase: any, userId: string) {
  const [{ data: roles }, { data: profile }] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", userId),
    supabase.from("profiles").select("hospital_id, is_active").eq("id", userId).single(),
  ]);
  const roleSet = new Set((roles ?? []).map((r: any) => r.role));
  return { roleSet, profile };
}

// ===== Doctor: create consultation + lab test requests =====
export const createConsultation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => consultationSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { roleSet, profile } = await getCallerCtx(supabase, userId);
    if (!roleSet.has("doctor") || !profile?.is_active || !profile.hospital_id) {
      return { ok: false as const, error: "Forbidden" };
    }
    const hospital_id = profile.hospital_id;

    let patient_id = data.patient_id ?? null;
    if (!patient_id) {
      if (!data.new_patient) return { ok: false as const, error: "Patient required" };
      const parsed = patientSchema.safeParse(data.new_patient);
      if (!parsed.success) return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid patient" };
      const { data: existing } = await supabase
        .from("patients")
        .select("id")
        .eq("phone", parsed.data.phone)
        .maybeSingle();
      if (existing) return { ok: false as const, error: "Patient with this phone already exists" };
      const { data: p, error } = await supabase
        .from("patients")
        .insert({ ...parsed.data, hospital_id })
        .select("id")
        .single();
      if (error || !p) return { ok: false as const, error: error?.message ?? "Failed to create patient" };
      patient_id = p.id;
    }

    const { data: cons, error: cErr } = await supabase
      .from("consultations")
      .insert({
        patient_id,
        hospital_id,
        doctor_id: userId,
        symptoms: data.symptoms ?? null,
        provisional_diagnosis: data.provisional_diagnosis ?? null,
        consultation_notes: data.consultation_notes ?? null,
        status: "pending_lab",
      })
      .select("id")
      .single();
    if (cErr || !cons) return { ok: false as const, error: cErr?.message ?? "Failed" };

    const rows = data.tests.map((t) => ({
      consultation_id: cons.id,
      patient_id: patient_id!,
      hospital_id,
      doctor_id: userId,
      test_name: t,
      status: "pending" as const,
    }));
    const { error: tErr } = await supabase.from("lab_tests").insert(rows);
    if (tErr) return { ok: false as const, error: tErr.message };

    return { ok: true as const, consultation_id: cons.id };
  });

// ===== Lab tech / doctor: update a single lab test =====
export const updateLabTest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => updateLabTestSchema.parse(d))
  .handler(async ({ data, context }) => {
    const supabaseAdmin = await getAdmin();
    const { supabase, userId } = context;
    const { roleSet, profile } = await getCallerCtx(supabase, userId);
    if (!profile?.is_active || !profile.hospital_id) return { ok: false as const, error: "Forbidden" };
    if (!roleSet.has("lab_technician") && !roleSet.has("doctor") && !roleSet.has("hospital_admin")) {
      return { ok: false as const, error: "Forbidden" };
    }

    const update: any = {
      status: data.status,
      result_notes: data.result_notes ?? null,
      result_file_url: data.result_file_url ?? null,
    };
    if (data.status === "completed") {
      update.completed_at = new Date().toISOString();
      update.completed_by = userId;
    }

    const { error } = await supabase
      .from("lab_tests")
      .update(update)
      .eq("id", data.id)
      .eq("hospital_id", profile.hospital_id);
    if (error) return { ok: false as const, error: error.message };

    // Look up the consultation_id separately so RLS edge cases don't break the save
    const { data: row } = await supabase
      .from("lab_tests")
      .select("consultation_id")
      .eq("id", data.id)
      .maybeSingle();

    if (row?.consultation_id) {
      try {
        const { data: tests } = await supabaseAdmin
          .from("lab_tests")
          .select("status")
          .eq("consultation_id", row.consultation_id)
          .eq("hospital_id", profile.hospital_id);
        const list = tests ?? [];
        const allDone = list.length > 0 && list.every((t: any) => t.status === "completed");
        // Use admin client because lab_technician role has no UPDATE policy on consultations
        await supabaseAdmin
          .from("consultations")
          .update({ status: allDone ? "lab_completed" : "pending_lab" })
          .eq("id", row.consultation_id)
          .eq("hospital_id", profile.hospital_id)
          .neq("status", "finalized");
      } catch (e) {
        console.error("lab cascade failed", e);
      }
    }

    return { ok: true as const };
  });

// ===== Doctor: finalize consultation into a medical record =====
export const finalizeConsultation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => finalizeConsultationSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { roleSet, profile } = await getCallerCtx(supabase, userId);
    if (!roleSet.has("doctor") || !profile?.is_active || !profile.hospital_id) {
      return { ok: false as const, error: "Forbidden" };
    }

    const { data: cons } = await supabase
      .from("consultations")
      .select("id, patient_id, hospital_id, doctor_id, status, consultation_notes")
      .eq("id", data.consultation_id)
      .single();
    if (!cons) return { ok: false as const, error: "Consultation not found" };
    if (cons.hospital_id !== profile.hospital_id) return { ok: false as const, error: "Forbidden" };
    if (cons.status === "finalized") return { ok: false as const, error: "Already finalized" };

    const treatmentParts = [data.treatment, data.prescription ? `Prescription: ${data.prescription}` : null]
      .filter(Boolean)
      .join("\n\n");
    const notes = [cons.consultation_notes, data.final_notes].filter(Boolean).join("\n\n");

    const { data: rec, error: rErr } = await supabase
      .from("medical_records")
      .insert({
        patient_id: cons.patient_id,
        hospital_id: cons.hospital_id,
        doctor_id: userId,
        visit_date: data.visit_date,
        symptoms: notes || null,
        diagnosis: data.diagnosis,
        treatment: treatmentParts || null,
        allergies: data.allergies ?? null,
        consultation_id: cons.id,
      })
      .select("id")
      .single();
    if (rErr || !rec) return { ok: false as const, error: rErr?.message ?? "Failed" };

    await supabase
      .from("consultations")
      .update({ status: "finalized", final_record_id: rec.id })
      .eq("id", cons.id);

    return { ok: true as const, record_id: rec.id };
  });

// ===== List consultations for the caller's hospital =====
export const listConsultations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        scope: z.enum(["doctor", "lab", "all"]).default("all"),
        status: z.enum(["pending_lab", "lab_completed", "finalized"]).nullable().optional(),
      })
      .parse(d ?? {}),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { roleSet, profile } = await getCallerCtx(supabase, userId);
    if (!profile?.is_active) return { ok: false as const, error: "Forbidden", consultations: [] };

    let q = supabase
      .from("consultations")
      .select(
        "id, status, created_at, doctor_id, patient_id, hospital_id, provisional_diagnosis, patient:patients(full_name, phone)",
      )
      .order("created_at", { ascending: false })
      .limit(200);

    if (!roleSet.has("super_admin")) {
      if (!profile.hospital_id) return { ok: true as const, consultations: [] };
      q = q.eq("hospital_id", profile.hospital_id);
    }
    if (data.scope === "doctor" && roleSet.has("doctor")) q = q.eq("doctor_id", userId);
    if (data.status) q = q.eq("status", data.status);

    const { data: rows, error } = await q;
    if (error) return { ok: false as const, error: error.message, consultations: [] };
    return { ok: true as const, consultations: rows ?? [] };
  });
