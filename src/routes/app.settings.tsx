import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useT } from "@/i18n/LanguageProvider";
import { useAuth } from "@/auth/AuthProvider";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { UserCircle2, ShieldCheck } from "lucide-react";
import {
  getOwnProfile,
  updateOwnProfile,
  updateOwnEmail,
  updateOwnPassword,
} from "@/lib/account.functions";

export const Route = createFileRoute("/app/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const { t } = useT();
  const { primaryRole, refresh } = useAuth();
  const fetchProfile = useServerFn(getOwnProfile);
  const saveProfile = useServerFn(updateOwnProfile);
  const saveEmail = useServerFn(updateOwnEmail);
  const savePassword = useServerFn(updateOwnPassword);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["own-profile"],
    queryFn: () => fetchProfile(),
  });

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [originalEmail, setOriginalEmail] = useState("");
  const [currentPwdForEmail, setCurrentPwdForEmail] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    if (data?.profile) {
      setFullName(data.profile.full_name ?? "");
      setEmail(data.profile.email ?? "");
      setOriginalEmail(data.profile.email ?? "");
      setPhone((data.profile as any).phone ?? "");
    }
  }, [data]);

  // Allow lab tech / doctor / hospital_admin only (super_admin also fine; sidebar gates exposure)
  if (primaryRole === null) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      // Always save name + phone
      const r1 = await saveProfile({
        data: { full_name: fullName.trim(), phone: phone.trim() || null },
      });
      if (!r1.ok) throw new Error(r1.error);

      // Email change requires current password
      if (email.trim() && email.trim() !== originalEmail) {
        if (!currentPwdForEmail) {
          toast.error(t("current_password") + " : " + t("required_field"));
          setSavingProfile(false);
          return;
        }
        const r2 = await saveEmail({
          data: { current_password: currentPwdForEmail, new_email: email.trim() },
        });
        if (!r2.ok) throw new Error(r2.error);
        setOriginalEmail(email.trim());
        setCurrentPwdForEmail("");
        toast.success(t("email_updated"));
      } else {
        toast.success(t("profile_updated"));
      }
      await refetch();
      await refresh();
    } catch (err: any) {
      toast.error(err?.message || t("generic_error"));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd.length < 8) {
      toast.error(t("password_min"));
      return;
    }
    if (newPwd !== confirmPwd) {
      toast.error(t("passwords_do_not_match"));
      return;
    }
    setSavingPwd(true);
    try {
      const r = await savePassword({
        data: { current_password: currentPwd, new_password: newPwd },
      });
      if (!r.ok) throw new Error(r.error);
      toast.success(t("password_updated"));
      setCurrentPwd("");
      setNewPwd("");
      setConfirmPwd("");
    } catch (err: any) {
      toast.error(err?.message || t("generic_error"));
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-3xl font-bold">{t("settings")}</h1>
        <p className="text-muted-foreground">{t("settings_subtitle")}</p>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary grid place-items-center">
              <UserCircle2 className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-bold">{t("profile_settings")}</h2>
          </div>
          {isLoading ? (
            <p className="text-muted-foreground">{t("loading")}</p>
          ) : (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="full_name">{t("full_name")}</Label>
                  <Input
                    id="full_name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="phone">{t("phone_number")}</Label>
                  <Input
                    id="phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="email">{t("email")}</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                {email.trim() !== originalEmail && (
                  <div className="md:col-span-2">
                    <Label htmlFor="cpwd-email">
                      {t("current_password")} ({t("email")})
                    </Label>
                    <Input
                      id="cpwd-email"
                      type="password"
                      value={currentPwdForEmail}
                      onChange={(e) => setCurrentPwdForEmail(e.target.value)}
                      autoComplete="current-password"
                    />
                  </div>
                )}
              </div>
              <Button type="submit" disabled={savingProfile}>
                {savingProfile ? t("loading") : t("save_changes")}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary grid place-items-center">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-bold">{t("security_settings")}</h2>
          </div>
          <form onSubmit={handleSavePassword} className="space-y-4">
            <div>
              <Label htmlFor="cpwd">{t("current_password")}</Label>
              <Input
                id="cpwd"
                type="password"
                value={currentPwd}
                onChange={(e) => setCurrentPwd(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="npwd">{t("new_password")}</Label>
                <Input
                  id="npwd"
                  type="password"
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
              </div>
              <div>
                <Label htmlFor="cnpwd">{t("confirm_new_password")}</Label>
                <Input
                  id="cnpwd"
                  type="password"
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
              </div>
            </div>
            <Button type="submit" disabled={savingPwd}>
              {savingPwd ? t("loading") : t("update_password")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
