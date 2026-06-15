import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  hospitalRegistrationSchema,
  createHospitalAdminSchema,
  createDoctorSchema,
  createHospitalUserSchema,
} from "@/lib/schemas";
import { z } from "zod";

async function getAdmin() {
  const m = await import("@/integrations/supabase/client.server");
  return m.supabaseAdmin;
}


// ===== Public: Register hospital + create hospital_admin =====
export const registerHospital = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => hospitalRegistrationSchema.parse(d))
  .handler(async ({ data }) => {
    const supabaseAdmin = await getAdmin();
    // Insert hospital (pending)
    const { data: hospital, error: hErr } = await supabaseAdmin
      .from("hospitals")
      .insert({
        name: data.hospital_name,
        location: data.location,
        contact_phone: data.contact_phone,
        email: data.email,
        license_number: data.license_number,
        issuing_authority: data.issuing_authority,
        license_expiry: data.license_expiry,
        document_path: data.document_path ?? null,
        status: "pending",
      })
      .select("id")
      .single();

    if (hErr || !hospital) {
      return { ok: false as const, error: hErr?.message ?? "Failed to create hospital" };
    }

    // Create auth user (auto-confirm)
    const { data: authUser, error: aErr } = await supabaseAdmin.auth.admin.createUser({
      email: data.admin_email,
      password: data.admin_password,
      email_confirm: true,
      user_metadata: { full_name: data.admin_full_name },
    });

    if (aErr || !authUser.user) {
      // rollback hospital
      await supabaseAdmin.from("hospitals").delete().eq("id", hospital.id);
      return { ok: false as const, error: aErr?.message ?? "Failed to create admin account" };
    }

    // Update profile with hospital and is_active=false (trigger created profile)
    await supabaseAdmin
      .from("profiles")
      .update({
        hospital_id: hospital.id,
        full_name: data.admin_full_name,
        is_active: false,
      })
      .eq("id", authUser.user.id);

    // Add role
    await supabaseAdmin.from("user_roles").insert({
      user_id: authUser.user.id,
      role: "hospital_admin",
    });

    return { ok: true as const, hospital_id: hospital.id };
  });

// ===== Super admin: approve / reject hospital =====
export const setHospitalStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      hospital_id: z.string().uuid(),
      status: z.enum(["approved", "rejected"]),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const supabaseAdmin = await getAdmin();
    const { supabase, userId } = context;
    // Verify caller is super_admin
    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    const isSuper = (roles ?? []).some((r: { role: string }) => r.role === "super_admin");
    if (!isSuper) return { ok: false as const, error: "Forbidden" };

    // Update hospital
    await supabaseAdmin.from("hospitals").update({ status: data.status }).eq("id", data.hospital_id);

    // Activate / deactivate hospital_admin profiles for that hospital
    const targetActive = data.status === "approved";
    await supabaseAdmin
      .from("profiles")
      .update({ is_active: targetActive })
      .eq("hospital_id", data.hospital_id);

    return { ok: true as const };
  });

// ===== Super admin: create hospital_admin =====
export const createHospitalAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => createHospitalAdminSchema.parse(d))
  .handler(async ({ data, context }) => {
    const supabaseAdmin = await getAdmin();
    const { supabase, userId } = context;
    const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", userId);
    if (!(roles ?? []).some((r: { role: string }) => r.role === "super_admin"))
      return { ok: false as const, error: "Forbidden" };

    // Verify hospital is approved
    const { data: hospital } = await supabaseAdmin
      .from("hospitals")
      .select("status")
      .eq("id", data.hospital_id)
      .single();
    if (!hospital || hospital.status !== "approved")
      return { ok: false as const, error: "Hospital not approved" };

    const { data: authUser, error: aErr } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: data.full_name },
    });
    if (aErr || !authUser.user) return { ok: false as const, error: aErr?.message ?? "Failed" };

    await supabaseAdmin
      .from("profiles")
      .update({ hospital_id: data.hospital_id, full_name: data.full_name, is_active: true })
      .eq("id", authUser.user.id);
    await supabaseAdmin.from("user_roles").insert({ user_id: authUser.user.id, role: "hospital_admin" });

    return { ok: true as const, user_id: authUser.user.id };
  });

// ===== Hospital admin: create doctor in own hospital (legacy, kept for compat) =====
export const createDoctor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => createDoctorSchema.parse(d))
  .handler(async ({ data, context }) => {
    const supabaseAdmin = await getAdmin();
    const { supabase, userId } = context;

    const [{ data: roles }, { data: callerProfile }] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", userId),
      supabase.from("profiles").select("hospital_id, is_active").eq("id", userId).single(),
    ]);
    const isHosAdmin = (roles ?? []).some((r: { role: string }) => r.role === "hospital_admin");
    if (!isHosAdmin || !callerProfile?.is_active || !callerProfile.hospital_id) {
      return { ok: false as const, error: "Forbidden" };
    }

    const { data: authUser, error: aErr } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: data.full_name },
    });
    if (aErr || !authUser.user) return { ok: false as const, error: aErr?.message ?? "Failed" };

    await supabaseAdmin
      .from("profiles")
      .update({ hospital_id: callerProfile.hospital_id, full_name: data.full_name, is_active: true })
      .eq("id", authUser.user.id);
    await supabaseAdmin.from("user_roles").insert({ user_id: authUser.user.id, role: "doctor" });

    return { ok: true as const, user_id: authUser.user.id };
  });

// ===== Hospital admin: create doctor or lab technician in own hospital =====
export const createHospitalUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => createHospitalUserSchema.parse(d))
  .handler(async ({ data, context }) => {
    const supabaseAdmin = await getAdmin();
    const { supabase, userId } = context;

    const [{ data: roles }, { data: callerProfile }] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", userId),
      supabase.from("profiles").select("hospital_id, is_active").eq("id", userId).single(),
    ]);
    const isHosAdmin = (roles ?? []).some((r: { role: string }) => r.role === "hospital_admin");
    if (!isHosAdmin || !callerProfile?.is_active || !callerProfile.hospital_id) {
      return { ok: false as const, error: "Forbidden" };
    }

    const { data: authUser, error: aErr } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: data.full_name },
    });
    if (aErr || !authUser.user) return { ok: false as const, error: aErr?.message ?? "Failed" };

    await supabaseAdmin
      .from("profiles")
      .update({ hospital_id: callerProfile.hospital_id, full_name: data.full_name, is_active: true })
      .eq("id", authUser.user.id);
    await supabaseAdmin.from("user_roles").insert({ user_id: authUser.user.id, role: data.role });

    return { ok: true as const, user_id: authUser.user.id };
  });

// ===== Set user active flag =====
export const setUserActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ user_id: z.string().uuid(), is_active: z.boolean() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const supabaseAdmin = await getAdmin();
    const { supabase, userId } = context;
    if (data.user_id === userId) return { ok: false as const, error: "Cannot modify self" };

    const { data: callerRoles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    const isSuper = (callerRoles ?? []).some((r: { role: string }) => r.role === "super_admin");
    const isHosAdmin = (callerRoles ?? []).some((r: { role: string }) => r.role === "hospital_admin");

    if (!isSuper && !isHosAdmin) return { ok: false as const, error: "Forbidden" };

    if (isHosAdmin && !isSuper) {
      // Ensure target is in same hospital
      const { data: callerProf } = await supabase
        .from("profiles")
        .select("hospital_id")
        .eq("id", userId)
        .single();
      const { data: targetProf } = await supabaseAdmin
        .from("profiles")
        .select("hospital_id")
        .eq("id", data.user_id)
        .single();
      if (!callerProf || !targetProf || callerProf.hospital_id !== targetProf.hospital_id) {
        return { ok: false as const, error: "Forbidden" };
      }
    }

    await supabaseAdmin
      .from("profiles")
      .update({ is_active: data.is_active })
      .eq("id", data.user_id);

    return { ok: true as const };
  });

// ===== Delete user =====
export const deleteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ user_id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const supabaseAdmin = await getAdmin();
    const { supabase, userId } = context;
    if (data.user_id === userId) return { ok: false as const, error: "Cannot delete self" };

    const { data: callerRoles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    const isSuper = (callerRoles ?? []).some((r: { role: string }) => r.role === "super_admin");
    const isHosAdmin = (callerRoles ?? []).some((r: { role: string }) => r.role === "hospital_admin");
    if (!isSuper && !isHosAdmin) return { ok: false as const, error: "Forbidden" };

    if (isHosAdmin && !isSuper) {
      const { data: callerProf } = await supabase
        .from("profiles")
        .select("hospital_id")
        .eq("id", userId)
        .single();
      const { data: targetProf } = await supabaseAdmin
        .from("profiles")
        .select("hospital_id")
        .eq("id", data.user_id)
        .single();
      if (!callerProf || !targetProf || callerProf.hospital_id !== targetProf.hospital_id) {
        return { ok: false as const, error: "Forbidden" };
      }
    }

    await supabaseAdmin.auth.admin.deleteUser(data.user_id);
    return { ok: true as const };
  });

// ===== List users (with role + hospital info) =====
export const listManagedUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const supabaseAdmin = await getAdmin();
    const { supabase, userId } = context;
    const { data: callerRoles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    const isSuper = (callerRoles ?? []).some((r: { role: string }) => r.role === "super_admin");
    const isHosAdmin = (callerRoles ?? []).some((r: { role: string }) => r.role === "hospital_admin");

    if (!isSuper && !isHosAdmin) return { ok: false as const, error: "Forbidden", users: [] };

    const targetRoles: ("hospital_admin" | "doctor" | "lab_technician")[] = isHosAdmin && !isSuper
      ? ["doctor", "lab_technician"]
      : ["hospital_admin"];

    let hospitalFilter: string | null = null;
    if (isHosAdmin && !isSuper) {
      const { data: cp } = await supabase
        .from("profiles")
        .select("hospital_id")
        .eq("id", userId)
        .single();
      hospitalFilter = cp?.hospital_id ?? null;
    }

    const { data: roleRows } = await supabaseAdmin
      .from("user_roles")
      .select("user_id, role")
      .in("role", targetRoles);

    const roleByUser = new Map<string, string>();
    (roleRows ?? []).forEach((r: any) => roleByUser.set(r.user_id, r.role));
    const ids = Array.from(roleByUser.keys());
    if (ids.length === 0) return { ok: true as const, users: [] };

    let q = supabaseAdmin
      .from("profiles")
      .select("id, full_name, email, is_active, hospital_id, hospitals(name)")
      .in("id", ids);
    if (hospitalFilter) q = q.eq("hospital_id", hospitalFilter);

    const { data: profiles } = await q;
    return {
      ok: true as const,
      users: (profiles ?? []).map((p: any) => ({
        id: p.id,
        full_name: p.full_name,
        email: p.email,
        is_active: p.is_active,
        hospital_id: p.hospital_id,
        hospital_name: p.hospitals?.name ?? null,
        role: roleByUser.get(p.id) ?? "doctor",
      })),
    };
  });
