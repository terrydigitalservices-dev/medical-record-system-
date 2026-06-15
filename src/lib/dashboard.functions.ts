import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function getAdmin() {
  const m = await import("@/integrations/supabase/client.server");
  return m.supabaseAdmin;
}

export const getDashboardStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const supabaseAdmin = await getAdmin();
    const { supabase, userId } = context;

    const [{ data: rolesRows }, { data: profile }] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", userId),
      supabase.from("profiles").select("hospital_id").eq("id", userId).single(),
    ]);
    const roles = (rolesRows ?? []).map((r: { role: string }) => r.role);
    const hospitalId = profile?.hospital_id ?? null;

    const role = roles.includes("super_admin")
      ? "super_admin"
      : roles.includes("hospital_admin")
        ? "hospital_admin"
        : roles.includes("lab_technician")
          ? "lab_technician"
          : "doctor";

    if (role === "lab_technician" && hospitalId) {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const [{ count: pending }, { count: inProgress }, { count: completedToday }] =
        await Promise.all([
          supabaseAdmin
            .from("lab_tests")
            .select("*", { count: "exact", head: true })
            .eq("hospital_id", hospitalId)
            .eq("status", "pending"),
          supabaseAdmin
            .from("lab_tests")
            .select("*", { count: "exact", head: true })
            .eq("hospital_id", hospitalId)
            .eq("status", "in_progress"),
          supabaseAdmin
            .from("lab_tests")
            .select("*", { count: "exact", head: true })
            .eq("hospital_id", hospitalId)
            .eq("status", "completed")
            .gte("completed_at", todayStart.toISOString()),
        ]);

      const { data: recentCons } = await supabaseAdmin
        .from("consultations")
        .select("id, created_at, status, patient:patients(full_name)")
        .eq("hospital_id", hospitalId)
        .in("status", ["pending_lab", "lab_completed"])
        .order("created_at", { ascending: false })
        .limit(8);

      return {
        role,
        stats: {
          pending: pending ?? 0,
          in_progress: inProgress ?? 0,
          completed_today: completedToday ?? 0,
        },
        recent_consultations: recentCons ?? [],
      };
    }

    if (role === "super_admin") {
      const [hosp, users, pats, recs] = await Promise.all([
        supabaseAdmin.from("hospitals").select("*", { count: "exact", head: true }),
        supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }),
        supabaseAdmin.from("patients").select("*", { count: "exact", head: true }),
        supabaseAdmin.from("medical_records").select("*", { count: "exact", head: true }),
      ]);
      const { data: recent } = await supabaseAdmin
        .from("medical_records")
        .select("id, visit_date, diagnosis, hospital:hospitals(name), patient:patients(full_name)")
        .order("created_at", { ascending: false })
        .limit(10);
      return {
        role,
        stats: {
          hospitals: hosp.count ?? 0,
          users: users.count ?? 0,
          patients: pats.count ?? 0,
          records: recs.count ?? 0,
        },
        recent: recent ?? [],
      };
    }

    if (role === "hospital_admin" && hospitalId) {
      // doctors in hospital
      const { data: docRoles } = await supabaseAdmin
        .from("user_roles")
        .select("user_id")
        .eq("role", "doctor");
      const docIds = (docRoles ?? []).map((r: { user_id: string }) => r.user_id);
      const { count: doctorCount } = await supabaseAdmin
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("hospital_id", hospitalId)
        .in("id", docIds.length ? docIds : ["00000000-0000-0000-0000-000000000000"]);

      const { data: hospRecs } = await supabaseAdmin
        .from("medical_records")
        .select("patient_id")
        .eq("hospital_id", hospitalId);
      const uniquePatients = new Set((hospRecs ?? []).map((r: { patient_id: string }) => r.patient_id));

      const { count: recordsCount } = await supabaseAdmin
        .from("medical_records")
        .select("*", { count: "exact", head: true })
        .eq("hospital_id", hospitalId);

      const { data: recent } = await supabaseAdmin
        .from("medical_records")
        .select("id, visit_date, diagnosis, hospital:hospitals(name), patient:patients(full_name)")
        .eq("hospital_id", hospitalId)
        .order("created_at", { ascending: false })
        .limit(10);

      return {
        role,
        stats: {
          doctors: doctorCount ?? 0,
          patients: uniquePatients.size,
          records: recordsCount ?? 0,
        },
        recent: recent ?? [],
      };
    }

    // doctor
    const { data: docRecs } = await supabaseAdmin
      .from("medical_records")
      .select("patient_id")
      .eq("doctor_id", userId);
    const uniquePatients = new Set((docRecs ?? []).map((r: { patient_id: string }) => r.patient_id));

    const { count: recordsCount } = await supabaseAdmin
      .from("medical_records")
      .select("*", { count: "exact", head: true })
      .eq("doctor_id", userId);

    const { count: pendingLab } = await supabaseAdmin
      .from("consultations")
      .select("*", { count: "exact", head: true })
      .eq("doctor_id", userId)
      .eq("status", "pending_lab");

    const { count: readyToFinalize } = await supabaseAdmin
      .from("consultations")
      .select("*", { count: "exact", head: true })
      .eq("doctor_id", userId)
      .eq("status", "lab_completed");

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const { count: todayConsults } = await supabaseAdmin
      .from("consultations")
      .select("*", { count: "exact", head: true })
      .eq("doctor_id", userId)
      .gte("created_at", todayStart.toISOString());

    const { data: recent } = await supabaseAdmin
      .from("medical_records")
      .select("id, visit_date, diagnosis, hospital:hospitals(name), patient:patients(full_name)")
      .eq("doctor_id", userId)
      .order("created_at", { ascending: false })
      .limit(10);

    const { data: pendingConsults } = await supabaseAdmin
      .from("consultations")
      .select("id, status, created_at, provisional_diagnosis, patient:patients(full_name)")
      .eq("doctor_id", userId)
      .in("status", ["pending_lab", "lab_completed"])
      .order("created_at", { ascending: false })
      .limit(8);

    return {
      role,
      stats: {
        patients: uniquePatients.size,
        records: recordsCount ?? 0,
        pending_lab: pendingLab ?? 0,
        ready_to_finalize: readyToFinalize ?? 0,
        today_consults: todayConsults ?? 0,
      },
      recent: recent ?? [],
      pending_consultations: pendingConsults ?? [],
    };
  });
