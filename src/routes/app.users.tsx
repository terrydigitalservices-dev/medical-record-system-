import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useT } from "@/i18n/LanguageProvider";
import { useAuth } from "@/auth/AuthProvider";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listManagedUsers,
  createHospitalAdmin,
  createHospitalUser,
  setUserActive,
  deleteUser,
} from "@/lib/admin.functions";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/app/users")({
  component: UsersPage,
});

function UsersPage() {
  const { t } = useT();
  const { hasRole, user } = useAuth();
  const isSuper = hasRole("super_admin");
  const isHosAdmin = hasRole("hospital_admin");

  const list = useServerFn(listManagedUsers);
  const createSuper = useServerFn(createHospitalAdmin);
  const createUserFn = useServerFn(createHospitalUser);
  const toggleActive = useServerFn(setUserActive);
  const remove = useServerFn(deleteUser);
  const qc = useQueryClient();

  const usersQ = useQuery({
    queryKey: ["managed-users"],
    queryFn: async () => {
      const r = await list();
      return r.ok ? r.users : [];
    },
  });

  const hospitalsQ = useQuery({
    queryKey: ["approved-hospitals"],
    queryFn: async () => {
      const { data } = await supabase
        .from("hospitals")
        .select("id, name")
        .eq("status", "approved")
        .order("name");
      return data ?? [];
    },
    enabled: isSuper,
  });

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<{
    full_name: string;
    email: string;
    password: string;
    hospital_id: string;
    role: "doctor" | "lab_technician";
  }>({ full_name: "", email: "", password: "", hospital_id: "", role: "doctor" });

  const createMut = useMutation({
    mutationFn: async () => {
      if (isSuper) {
        return createSuper({ data: { full_name: form.full_name, email: form.email, password: form.password, hospital_id: form.hospital_id } });
      }
      return createUserFn({
        data: { full_name: form.full_name, email: form.email, password: form.password, role: form.role },
      });
    },
    onSuccess: (res: any) => {
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(t("user_created"));
      setOpen(false);
      setForm({ full_name: "", email: "", password: "", hospital_id: "", role: "doctor" });
      qc.invalidateQueries({ queryKey: ["managed-users"] });
    },
  });

  const activeMut = useMutation({
    mutationFn: (vars: { user_id: string; is_active: boolean }) => toggleActive({ data: vars }),
    onSuccess: (res: any) => {
      if (!res.ok) toast.error(res.error);
      else qc.invalidateQueries({ queryKey: ["managed-users"] });
    },
  });

  const delMut = useMutation({
    mutationFn: (user_id: string) => remove({ data: { user_id } }),
    onSuccess: (res: any) => {
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(t("delete"));
        qc.invalidateQueries({ queryKey: ["managed-users"] });
      }
    },
  });

  if (!isSuper && !isHosAdmin) return <p>{t("account_inactive")}</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">{t("users")}</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>{t("create_user")}</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("create_user")}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>{t("full_name")}</Label>
                <Input
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                />
              </div>
              <div>
                <Label>{t("email")}</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div>
                <Label>{t("password")}</Label>
                <Input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
              {isSuper && (
                <div>
                  <Label>{t("hospital")}</Label>
                  <Select value={form.hospital_id} onValueChange={(v) => setForm({ ...form, hospital_id: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder={t("select_hospital")} />
                    </SelectTrigger>
                    <SelectContent>
                      {(hospitalsQ.data ?? []).map((h) => (
                        <SelectItem key={h.id} value={h.id}>
                          {h.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div>
                <Label>{t("role")}</Label>
                {isSuper ? (
                  <p className="text-sm text-muted-foreground">{t("hospital_admin")}</p>
                ) : (
                  <Select
                    value={form.role}
                    onValueChange={(v) => setForm({ ...form, role: v as "doctor" | "lab_technician" })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="doctor">{t("doctor")}</SelectItem>
                      <SelectItem value="lab_technician">{t("lab_technician")}</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                {t("cancel")}
              </Button>
              <Button
                onClick={() => createMut.mutate()}
                disabled={
                  createMut.isPending ||
                  !form.full_name ||
                  !form.email ||
                  form.password.length < 8 ||
                  (isSuper && !form.hospital_id)
                }
              >
                {createMut.isPending ? t("loading") : t("save")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("users")}</CardTitle>
        </CardHeader>
        <CardContent>
          {usersQ.isLoading ? (
            <p>{t("loading")}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-muted-foreground">
                  <tr>
                    <th className="py-2">{t("full_name")}</th>
                    <th>{t("email")}</th>
                    <th>{t("role")}</th>
                    <th>{t("hospital")}</th>
                    <th>{t("status")}</th>
                    <th>{t("actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {(usersQ.data ?? []).map((u: any) => (
                    <tr key={u.id} className="border-t">
                      <td className="py-2">{u.full_name || "—"}</td>
                      <td>{u.email}</td>
                      <td>{t(u.role)}</td>
                      <td>{u.hospital_name ?? "—"}</td>
                      <td>
                        <Badge className={u.is_active ? "bg-success text-success-foreground" : "bg-muted text-muted-foreground"}>
                          {u.is_active ? t("active") : t("inactive")}
                        </Badge>
                      </td>
                      <td>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={u.id === user?.id}
                            onClick={() =>
                              activeMut.mutate({ user_id: u.id, is_active: !u.is_active })
                            }
                          >
                            {u.is_active ? t("deactivate") : t("activate")}
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={u.id === user?.id}
                            onClick={() => {
                              if (confirm(t("delete") + "?")) delMut.mutate(u.id);
                            }}
                          >
                            {t("delete")}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
