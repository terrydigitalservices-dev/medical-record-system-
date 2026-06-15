import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useT } from "@/i18n/LanguageProvider";
import { useAuth } from "@/auth/AuthProvider";
import { supabase } from "@/integrations/supabase/client";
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
import { patientSchema } from "@/lib/schemas";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Eye, Pencil, Plus, Search, Trash2 } from "lucide-react";

export const Route = createFileRoute("/app/patients/")({
  component: PatientsPage,
});

const PAGE_SIZE = 8;

function initials(name?: string | null) {
  const src = (name && name.trim()) || "?";
  return src.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("");
}

function formatDOB(d?: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function PatientsPage() {
  const { t } = useT();
  const { hasRole, profile } = useAuth();
  const canCreate = hasRole("doctor") || hasRole("hospital_admin");
  const canEdit = hasRole("doctor") || hasRole("hospital_admin");
  const canDelete = hasRole("hospital_admin") || hasRole("super_admin");
  const isSuperAdmin = hasRole("super_admin");
  const hospitalId = profile?.hospital_id ?? null;
  const qc = useQueryClient();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [shown, setShown] = useState(PAGE_SIZE);
  const trimmed = query.trim();
  const isSearching = trimmed.length > 0;

  const load = async () => {
    let q = supabase
      .from("patients")
      .select("*")
      .eq("is_deleted", false)
      .order("created_at", { ascending: false })
      .limit(200);

    if (isSearching) {
      const safe = trimmed.replace(/[%,()]/g, " ");
      q = q.or(`full_name.ilike.%${safe}%,phone.ilike.%${safe}%`);
    } else if (!isSuperAdmin && hospitalId) {
      q = q.eq("hospital_id", hospitalId);
    } else if (!isSuperAdmin && !hospitalId) {
      setResults([]);
      setShown(PAGE_SIZE);
      return;
    }

    const { data, error } = await q;
    if (error) toast.error(error.message);
    setResults(data ?? []);
    setShown(PAGE_SIZE);
  };

  useEffect(() => {
    const id = setTimeout(load, isSearching ? 250 : 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trimmed, hospitalId, isSuperAdmin]);

  const filtered = results;
  const visible = filtered.slice(0, shown);

  // register dialog
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    date_of_birth: "",
    gender: "",
    phone: "",
    address: "",
  });

  const createMut = useMutation({
    mutationFn: async () => {
      const parsed = patientSchema.safeParse({
        full_name: form.full_name,
        date_of_birth: form.date_of_birth || null,
        gender: (form.gender || null) as any,
        phone: form.phone,
        address: form.address || null,
      });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid");
      const { data: existing } = await supabase
        .from("patients")
        .select("id")
        .eq("phone", parsed.data.phone)
        .maybeSingle();
      if (existing) throw new Error(t("patient_already_exists"));
      const { data, error } = await supabase
        .from("patients")
        .insert({ ...parsed.data, hospital_id: hospitalId })
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      toast.success(t("patient_registered"));
      setOpen(false);
      setForm({ full_name: "", date_of_birth: "", gender: "", phone: "", address: "" });
      load();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  // Edit
  const [editTarget, setEditTarget] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({
    full_name: "",
    date_of_birth: "",
    gender: "",
    phone: "",
    address: "",
  });
  const openEdit = (p: any) => {
    setEditTarget(p);
    setEditForm({
      full_name: p.full_name ?? "",
      date_of_birth: p.date_of_birth ?? "",
      gender: p.gender ?? "",
      phone: p.phone ?? "",
      address: p.address ?? "",
    });
  };
  const updateMut = useMutation({
    mutationFn: async () => {
      if (!editTarget) return;
      const parsed = patientSchema.safeParse({
        full_name: editForm.full_name,
        date_of_birth: editForm.date_of_birth || null,
        gender: (editForm.gender || null) as any,
        phone: editForm.phone,
        address: editForm.address || null,
      });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid");
      const { data: dup } = await supabase
        .from("patients")
        .select("id")
        .eq("phone", parsed.data.phone)
        .neq("id", editTarget.id)
        .maybeSingle();
      if (dup) throw new Error(t("patient_already_exists"));
      const { error } = await supabase.from("patients").update(parsed.data).eq("id", editTarget.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success(t("patient_updated"));
      setEditTarget(null);
      qc.invalidateQueries({ queryKey: ["patient"] });
      load();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Delete
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const deleteMut = useMutation({
    mutationFn: async () => {
      if (!deleteTarget) return;
      const { count } = await supabase
        .from("medical_records")
        .select("id", { count: "exact", head: true })
        .eq("patient_id", deleteTarget.id);
      if ((count ?? 0) > 0) throw new Error(t("patient_has_records_warning"));
      const { error } = await supabase.from("patients").update({ is_deleted: true }).eq("id", deleteTarget.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success(t("patient_deleted"));
      setDeleteTarget(null);
      load();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const genderClass = (g?: string | null) =>
    g === "male"
      ? "bg-primary/15 text-primary border-primary/30"
      : g === "female"
        ? "bg-success/15 text-success border-success/30"
        : "bg-muted text-muted-foreground";

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">{t("patients")}</h1>
          <p className="text-muted-foreground">{t("patients_subtitle")}</p>
        </div>
        {canCreate && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="lg" className="rounded-full">
                <Plus className="h-4 w-4 mr-1" /> {t("add_patient")}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("register_patient")}</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label>{t("full_name")}</Label>
                  <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
                </div>
                <div>
                  <Label>{t("date_of_birth")}</Label>
                  <Input type="date" value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
                <div>
                  <Label>{t("gender")}</Label>
                  <Select value={form.gender} onValueChange={(v) => setForm({ ...form, gender: v })}>
                    <SelectTrigger><SelectValue placeholder="-" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">{t("male")}</SelectItem>
                      <SelectItem value="female">{t("female")}</SelectItem>
                      <SelectItem value="other">{t("other")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>{t("phone")}</Label>
                  <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div>
                  <Label>{t("address")}</Label>
                  <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>{t("cancel")}</Button>
                <Button onClick={() => createMut.mutate()} disabled={createMut.isPending}>
                  {createMut.isPending ? t("loading") : t("save")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder={t("search_patients_placeholder")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-10 h-11 rounded-xl"
        />
      </div>

      {!isSuperAdmin && (
        <p className="text-xs text-muted-foreground -mt-2">
          {isSearching ? t("search_all_hospitals_hint") : t("scoped_to_hospital_hint")}
        </p>
      )}

      <div className="rounded-xl border bg-card">
        <div className="grid grid-cols-[2fr_1fr_1.2fr_1.2fr_1fr] gap-4 px-6 py-4 text-xs font-medium uppercase tracking-wider text-muted-foreground border-b">
          <div>{t("name")}</div>
          <div>{t("gender")}</div>
          <div>{t("phone")}</div>
          <div>{t("date_of_birth")}</div>
          <div className="text-right">{t("actions")}</div>
        </div>
        {visible.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">{t("no_patient_found")}</div>
        ) : (
          visible.map((p) => (
            <div
              key={p.id}
              className="grid grid-cols-[2fr_1fr_1.2fr_1.2fr_1fr] items-center gap-4 px-6 py-4 border-b last:border-b-0 hover:bg-muted/30"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 shrink-0 rounded-full bg-primary/15 text-primary grid place-items-center text-xs font-bold">
                  {initials(p.full_name)}
                </div>
                <span className="font-semibold truncate">{p.full_name}</span>
              </div>
              <div>
                {p.gender ? (
                  <Badge variant="outline" className={`rounded-full px-3 ${genderClass(p.gender)}`}>
                    {t(p.gender as any)}
                  </Badge>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </div>
              <div className="text-sm">{p.phone || "—"}</div>
              <div className="text-sm">{formatDOB(p.date_of_birth)}</div>
              <div className="flex items-center justify-end gap-1">
                <Button asChild size="sm" variant="ghost">
                  <Link to="/app/patients/$patientId" params={{ patientId: p.id }}>
                    <Eye className="h-4 w-4 mr-1" /> {t("view")}
                  </Link>
                </Button>
                {canEdit && (
                  <Button size="sm" variant="ghost" onClick={() => openEdit(p)}>
                    <Pencil className="h-4 w-4 mr-1" /> {t("edit")}
                  </Button>
                )}
                {canDelete && (
                  <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setDeleteTarget(p)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {filtered.length > 0 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {t("showing_x_of_y").replace("{x}", String(visible.length)).replace("{y}", String(filtered.length))}
          </span>
          {shown < filtered.length && (
            <Button variant="outline" onClick={() => setShown((s) => s + PAGE_SIZE)}>
              {t("load_more")}
            </Button>
          )}
        </div>
      )}

      {/* Edit dialog */}
      <Dialog open={!!editTarget} onOpenChange={(o) => !o && setEditTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("edit_patient")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>{t("full_name")}</Label>
              <Input value={editForm.full_name} onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })} />
            </div>
            <div>
              <Label>{t("date_of_birth")}</Label>
              <Input type="date" value={editForm.date_of_birth} onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })} />
            </div>
            <div>
              <Label>{t("gender")}</Label>
              <Select value={editForm.gender} onValueChange={(v) => setEditForm({ ...editForm, gender: v })}>
                <SelectTrigger><SelectValue placeholder="-" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">{t("male")}</SelectItem>
                  <SelectItem value="female">{t("female")}</SelectItem>
                  <SelectItem value="other">{t("other")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>{t("phone")}</Label>
              <Input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
            </div>
            <div>
              <Label>{t("address")}</Label>
              <Input value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditTarget(null)}>{t("cancel")}</Button>
            <Button onClick={() => updateMut.mutate()} disabled={updateMut.isPending}>
              {updateMut.isPending ? t("loading") : t("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("delete_patient")}</DialogTitle>
          </DialogHeader>
          <p className="text-sm">{t("confirm_delete_patient")}</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>{t("cancel")}</Button>
            <Button variant="destructive" onClick={() => deleteMut.mutate()} disabled={deleteMut.isPending}>
              {deleteMut.isPending ? t("loading") : t("confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
