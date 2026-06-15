import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useT } from "@/i18n/LanguageProvider";
import { ThemeToggle, LanguageToggle } from "@/components/Toggles";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { HeartPulse } from "lucide-react";
import { loginSchema } from "@/lib/schemas";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const { t } = useT();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      toast.error(t("invalid_credentials"));
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    if (error || !data.user) {
      setLoading(false);
      toast.error(t("invalid_credentials"));
      return;
    }

    // Check approval status
    const userId = data.user.id;
    const [{ data: prof }, { data: roles }] = await Promise.all([
      supabase.from("profiles").select("is_active, hospital_id").eq("id", userId).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", userId),
    ]);
    const isSuper = (roles ?? []).some((r) => r.role === "super_admin");

    if (!prof?.is_active) {
      await supabase.auth.signOut();
      setLoading(false);
      toast.error(t("account_inactive"));
      return;
    }

    if (!isSuper && prof.hospital_id) {
      const { data: hosp } = await supabase
        .from("hospitals")
        .select("status")
        .eq("id", prof.hospital_id)
        .maybeSingle();
      if (hosp?.status !== "approved") {
        await supabase.auth.signOut();
        setLoading(false);
        toast.error(t("hospital_not_approved"));
        return;
      }
    }

    setLoading(false);
    navigate({ to: "/app" });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              {t("back_to_home")}
            </Link>
            <Link to="/" className="flex items-center gap-2 font-semibold">
              <HeartPulse className="h-5 w-5 text-primary" />
              <span>{t("app_name")}</span>
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-xl border bg-card p-8 shadow-sm">
          <h1 className="text-2xl font-bold">{t("welcome_back")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("sign_in_subtitle")}</p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="email">{t("email")}</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <div>
              <Label htmlFor="password">{t("password")}</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? t("signing_in") : t("sign_in")}
            </Button>
          </form>
          <div className="mt-6 text-center text-sm">
            <Link to="/register-hospital" className="text-primary hover:underline">
              {t("no_account_register_hospital")}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
