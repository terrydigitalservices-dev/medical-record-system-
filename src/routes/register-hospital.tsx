import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useT } from "@/i18n/LanguageProvider";
import { ThemeToggle, LanguageToggle } from "@/components/Toggles";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { HeartPulse } from "lucide-react";
import { hospitalRegistrationSchema } from "@/lib/schemas";
import { useServerFn } from "@tanstack/react-start";
import { registerHospital } from "@/lib/admin.functions";

export const Route = createFileRoute("/register-hospital")({
  component: RegisterHospital,
});

function RegisterHospital() {
  const { t } = useT();
  const register = useServerFn(registerHospital);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    hospital_name: "",
    location: "",
    contact_phone: "",
    email: "",
    license_number: "",
    issuing_authority: "",
    license_expiry: "",
    admin_full_name: "",
    admin_email: "",
    admin_password: "",
  });
  const [file, setFile] = useState<File | null>(null);

  const update = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((p) => ({ ...p, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = hospitalRegistrationSchema.safeParse({ ...form, document_path: null });
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      toast.error(first?.message ?? t("generic_error"));
      return;
    }
    setSubmitting(true);
    let docPath: string | null = null;
    if (file) {
      const ext = file.name.split(".").pop() ?? "bin";
      const path = `pending/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("hospital-documents")
        .upload(path, file, { upsert: false });
      if (upErr) {
        setSubmitting(false);
        toast.error(upErr.message);
        return;
      }
      docPath = path;
    }
    const result = await register({ data: { ...parsed.data, document_path: docPath } });
    setSubmitting(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-background">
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
      <main className="container mx-auto max-w-3xl px-4 py-10">
        {submitted ? (
          <div className="rounded-xl border bg-card p-8 text-center shadow-sm">
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-success/15 text-success">
              <HeartPulse className="h-7 w-7" />
            </div>
            <h1 className="text-2xl font-bold">{t("reg_success_title")}</h1>
            <p className="mx-auto mt-3 max-w-xl whitespace-pre-line text-muted-foreground">
              {t("reg_success_body")}
            </p>
            <div className="mt-6">
              <Link to="/">
                <Button size="lg">{t("return_to_home")}</Button>
              </Link>
            </div>
          </div>
        ) : (
          <>
            <h1 className="text-3xl font-bold">{t("register_hospital")}</h1>

            <form onSubmit={handleSubmit} className="mt-8 space-y-8 rounded-xl border bg-card p-6">
              <section>
                <h2 className="mb-4 text-lg font-semibold">{t("hospital_information")}</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label={t("hospital_name")}>
                    <Input value={form.hospital_name} onChange={update("hospital_name")} required />
                  </Field>
                  <Field label={t("location")}>
                    <Input value={form.location} onChange={update("location")} required />
                  </Field>
                  <Field label={t("contact_phone")}>
                    <Input value={form.contact_phone} onChange={update("contact_phone")} required />
                  </Field>
                  <Field label={t("email")}>
                    <Input type="email" value={form.email} onChange={update("email")} required />
                  </Field>
                </div>
              </section>

              <section>
                <h2 className="mb-4 text-lg font-semibold">{t("legal_information")}</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label={t("license_number")}>
                    <Input value={form.license_number} onChange={update("license_number")} required />
                  </Field>
                  <Field label={t("issuing_authority")}>
                    <Input value={form.issuing_authority} onChange={update("issuing_authority")} required />
                  </Field>
                  <Field label={t("license_expiry")}>
                    <Input type="date" value={form.license_expiry} onChange={update("license_expiry")} required />
                  </Field>
                  <Field label={t("upload_license")}>
                    <Input
                      type="file"
                      accept="application/pdf,image/*"
                      onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                    />
                  </Field>
                </div>
              </section>

              <section>
                <h2 className="mb-4 text-lg font-semibold">{t("admin_account")}</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label={t("admin_full_name")}>
                    <Input value={form.admin_full_name} onChange={update("admin_full_name")} required />
                  </Field>
                  <Field label={t("email")}>
                    <Input type="email" value={form.admin_email} onChange={update("admin_email")} required />
                  </Field>
                  <Field label={t("password")}>
                    <Input
                      type="password"
                      value={form.admin_password}
                      onChange={update("admin_password")}
                      required
                      minLength={8}
                    />
                  </Field>
                </div>
              </section>

              <Button type="submit" disabled={submitting} size="lg">
                {submitting ? t("loading") : t("submit_registration")}
              </Button>
            </form>
          </>
        )}
      </main>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label className="mb-1.5 block">{label}</Label>
      {children}
    </div>
  );
}

