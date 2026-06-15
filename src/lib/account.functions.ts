import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

async function getAdmin() {
  const m = await import("@/integrations/supabase/client.server");
  return m.supabaseAdmin;
}


// ===== Update own profile (name, phone) =====
export const updateOwnProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        full_name: z.string().trim().min(1).max(255),
        phone: z.string().trim().max(50).optional().nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const supabaseAdmin = await getAdmin();
    const { userId } = context;
    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ full_name: data.full_name, phone: data.phone ?? null })
      .eq("id", userId);
    if (error) return { ok: false as const, error: error.message };
    return { ok: true as const };
  });

// ===== Update own email (requires current password) =====
export const updateOwnEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        current_password: z.string().min(1).max(200),
        new_email: z.string().email().max(255),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const supabaseAdmin = await getAdmin();
    const { userId } = context;
    // Get current email
    const { data: userInfo, error: gErr } =
      await supabaseAdmin.auth.admin.getUserById(userId);
    if (gErr || !userInfo.user?.email)
      return { ok: false as const, error: "Account not found" };
    // Re-authenticate with current password
    const { error: signErr } = await supabaseAdmin.auth.signInWithPassword({
      email: userInfo.user.email,
      password: data.current_password,
    });
    if (signErr) return { ok: false as const, error: "Current password is incorrect" };
    // Update email (auto-confirm so user can keep using account immediately)
    const { error: uErr } = await supabaseAdmin.auth.admin.updateUserById(userId, {
      email: data.new_email,
      email_confirm: true,
    });
    if (uErr) return { ok: false as const, error: uErr.message };
    await supabaseAdmin
      .from("profiles")
      .update({ email: data.new_email })
      .eq("id", userId);
    return { ok: true as const };
  });

// ===== Update own password (requires current password) =====
export const updateOwnPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        current_password: z.string().min(1).max(200),
        new_password: z.string().min(8).max(200),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const supabaseAdmin = await getAdmin();
    const { userId } = context;
    const { data: userInfo, error: gErr } =
      await supabaseAdmin.auth.admin.getUserById(userId);
    if (gErr || !userInfo.user?.email)
      return { ok: false as const, error: "Account not found" };
    const { error: signErr } = await supabaseAdmin.auth.signInWithPassword({
      email: userInfo.user.email,
      password: data.current_password,
    });
    if (signErr) return { ok: false as const, error: "Current password is incorrect" };
    const { error: uErr } = await supabaseAdmin.auth.admin.updateUserById(userId, {
      password: data.new_password,
    });
    if (uErr) return { ok: false as const, error: uErr.message };
    return { ok: true as const };
  });

// ===== Get own profile (includes phone) =====
export const getOwnProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const supabaseAdmin = await getAdmin();
    const { userId } = context;
    const { data } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name, email, phone")
      .eq("id", userId)
      .single();
    return { profile: data };
  });
