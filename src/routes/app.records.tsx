import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useT } from "@/i18n/LanguageProvider";
import { useAuth } from "@/auth/AuthProvider";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Calendar, Eye, Pencil, Search, Trash2, Building2 } from "lucide-react";

export const Route = createFileRoute("/app/records")({
  component: RecordsPage,
});

function initials(name?: string | null) {
  const src = (name && name.trim()) || "?";
  return src.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("");
}

function formatVisit(d?: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function shortDoctorName(d: any) {
  if (!d) return "—";
  if (d.full_name) {
    const parts = d.full_name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `Dr. ${parts[parts.length - 1]}`;
    return `Dr. ${parts[0]}`;
  }
  return d.email ?? "—";
}

function RecordsPage() {
  const { t } = useT();
  const { hasRole, profile } = useAuth();
  const isSuperAdmin = hasRole("super_admin");
  const canEdit = hasRole("doctor") || hasRole("hospital_admin");
  const canDelete = hasRole("hospital_admin") || hasRole("super_admin");
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["all-records", isSuperAdmin ? "all" : profile?.hospital_id ?? "none"],
    queryFn: async () => {
      let q = supabase
        .from("medical_records")
        .select("id, patient_id, hospital_id, visit_date, symptoms, diagnosis, treatment, allergies, doctor_id, hospital:hospitals(name), patient:patients(full_name, phone)")
        .eq("is_deleted", false)
        .order("visit_date", { ascending: false })
        .limit(500);
      if (!isSuperAdmin) {
        if (!profile?.hospital_id) return [];
        q = q.eq("hospital_id", profile.hospital_id);
      }
      const { data: records } = await q;
      const rows = records ?? [];
      const doctorIds = Array.from(new Set(rows.map((r: any) => r.doctor_id).filter(Boolean)));
      let doctorMap: Record<string, { full_name: string; email: string }> = {};
      if (doctorIds.length) {
        const { data: docs } = await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", doctorIds);
        doctorMap = Object.fromEntries((docs ?? []).map((d: any) => [d.id, { full_name: d.full_name, email: d.email }]));
      }
      return rows.map((r: any) => ({ ...r, doctor: doctorMap[r.doctor_id] ?? null }));
    },
  });

  const [search, setSearch] = useState("");
  const [doctorFilter, setDoctorFilter] = useState<string>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const doctors = useMemo(() => {
    const seen: Record<string, any> = {};
    (data ?? []).forEach((r: any) => {
      if (r.doctor_id && r.doctor) seen[r.doctor_id] = r.doctor;
    });
    return Object.entries(seen).map(([id, d]: any) => ({ id, ...d }));
  }, [data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter((r: any) => {
      if (q) {
        const hay = `${r.patient?.full_name ?? ""} ${r.diagnosis ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (doctorFilter !== "all" && r.doctor_id !== doctorFilter) return false;
      if (from && r.visit_date < from) return false;
      if (to && r.visit_date > to) return false;
      return true;
    });
  }, [data, search, doctorFilter, from, to]);

  const grouped = useMemo(() => {
    if (!isSuperAdmin) return null;
    const map = new Map<string, { name: string; rows: any[] }>();
    filtered.forEach((r: any) => {
      const key = r.hospital_id ?? "unknown";
      const name = r.hospital?.name ?? "—";
      if (!map.has(key)) map.set(key, { name, rows: [] });
      map.get(key)!.rows.push(r);
    });
    return Array.from(map.entries()).map(([id, v]) => ({ id, ...v })).sort((a, b) => a.name.localeCompare(b.name));
  }, [filtered, isSuperAdmin, t]);

  const [edit, setEdit] = useState<any | null>(null);
  const [del, setDel] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({ symptoms: "", diagnosis: "", treatment: "", allergies: "" });

  const openEdit = (r: any) => {
    setEditForm({
      symptoms: r.symptoms ?? "",
      diagnosis: r.diagnosis ?? "",
      treatment: r.treatment ?? "",
      allergies: r.allergies ?? "",
    });
    setEdit(r);
  };

  const updateMut = useMutation({
    mutationFn: async () => {
      if (!edit) return;
      if (!editForm.diagnosis.trim()) throw new Error(t("required_field"));
      const { error } = await supabase
        .from("medical_records")
        .update({
          symptoms: editForm.symptoms || null,
          diagnosis: editForm.diagnosis,
          treatment: editForm.treatment || null,
          allergies: editForm.allergies || null,
        })
        .eq("id", edit.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success(t("record_updated"));
      setEdit(null);
      qc.invalidateQueries({ queryKey: ["all-records"] });
      qc.invalidateQueries({ queryKey: ["records"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: async () => {
      if (!del) return;
      const { error } = await supabase.from("medical_records").update({ is_deleted: true }).eq("id", del.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success(t("record_deleted"));
      setDel(null);
      qc.invalidateQueries({ queryKey: ["all-records"] });
      qc.invalidateQueries({ queryKey: ["records"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">{t("medical_records")}</h1>
        <p className="text-muted-foreground">{t("records_browse_subtitle")}</p>
      </div>

      <div className="rounded-xl border bg-card p-3 grid gap-3 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("search_records_placeholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-10"
          />
        </div>
        <Select value={doctorFilter} onValueChange={setDoctorFilter}>
          <SelectTrigger className="h-10">
            <SelectValue placeholder={t("all_doctors")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("all_doctors")}</SelectItem>
            {doctors.map((d: any) => (
              <SelectItem key={d.id} value={d.id}>
                {shortDoctorName(d)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="relative">
          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input type="date" placeholder={t("from")} value={from} onChange={(e) => setFrom(e.target.value)} className="pl-10 h-10" />
        </div>
        <div className="relative">
          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input type="date" placeholder={t("to")} value={to} onChange={(e) => setTo(e.target.value)} className="pl-10 h-10" />
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground">{t("loading")}</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground">{t("no_records_yet")}</div>
      ) : isSuperAdmin && grouped ? (
        <div className="space-y-6">
          {grouped.map((g) => (
            <div key={g.id} className="rounded-xl border bg-card overflow-hidden">
              <div className="flex items-center gap-2 px-6 py-3 bg-muted/40 border-b">
                <Building2 className="h-4 w-4 text-primary" />
                <span className="font-semibold">{g.name}</span>
                <span className="text-xs text-muted-foreground">({g.rows.length})</span>
              </div>
              <RecordsHeader t={t} />
              {g.rows.map((r: any) => (
                <RecordRow key={r.id} r={r} t={t} canEdit={canEdit} canDelete={canDelete} onEdit={openEdit} onDelete={setDel} />
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border bg-card overflow-hidden">
          <RecordsHeader t={t} />
          {filtered.map((r: any) => (
            <RecordRow key={r.id} r={r} t={t} canEdit={canEdit} canDelete={canDelete} onEdit={openEdit} onDelete={setDel} />
          ))}
        </div>
      )}

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("edit_record")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>{t("symptoms")}</Label>
              <Textarea value={editForm.symptoms} onChange={(e) => setEditForm({ ...editForm, symptoms: e.target.value })} />
            </div>
            <div>
              <Label>{t("diagnosis")}</Label>
              <Textarea value={editForm.diagnosis} onChange={(e) => setEditForm({ ...editForm, diagnosis: e.target.value })} />
            </div>
            <div>
              <Label>{t("treatment")}</Label>
              <Textarea value={editForm.treatment} onChange={(e) => setEditForm({ ...editForm, treatment: e.target.value })} />
            </div>
            <div>
              <Label>{t("allergies")}</Label>
              <Textarea value={editForm.allergies} onChange={(e) => setEditForm({ ...editForm, allergies: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEdit(null)}>{t("cancel")}</Button>
            <Button onClick={() => updateMut.mutate()} disabled={updateMut.isPending}>
              {updateMut.isPending ? t("loading") : t("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!del} onOpenChange={(o) => !o && setDel(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("delete_record")}</DialogTitle>
          </DialogHeader>
          <p className="text-sm">{t("confirm_delete_record")}</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDel(null)}>{t("cancel")}</Button>
            <Button variant="destructive" onClick={() => deleteMut.mutate()} disabled={deleteMut.isPending}>
              {deleteMut.isPending ? t("loading") : t("confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RecordsHeader({ t }: { t: any }) {
  return (
    <div className="grid grid-cols-[2fr_3fr_1.2fr_1fr_1fr] gap-4 px-6 py-4 text-xs font-medium uppercase tracking-wider text-muted-foreground border-b">
      <div>{t("patient_profile")}</div>
      <div>{t("diagnosis")}</div>
      <div>{t("date")}</div>
      <div>{t("doctor")}</div>
      <div className="text-right">{t("actions")}</div>
    </div>
  );
}

function RecordRow({ r, t, canEdit, canDelete, onEdit, onDelete }: any) {
  return (
    <div className="grid grid-cols-[2fr_3fr_1.2fr_1fr_1fr] items-center gap-4 px-6 py-4 border-b last:border-b-0 hover:bg-muted/30">
      <div className="flex items-center gap-3 min-w-0">
        <div className="h-9 w-9 shrink-0 rounded-full bg-primary/15 text-primary grid place-items-center text-xs font-bold">
          {initials(r.patient?.full_name)}
        </div>
        <span className="font-semibold truncate">{r.patient?.full_name ?? "—"}</span>
      </div>
      <div>
        <Badge variant="outline" className="rounded-full border-primary/30 bg-primary/10 text-primary px-3 py-1 font-medium whitespace-normal text-left">
          {r.diagnosis}
        </Badge>
      </div>
      <div className="text-sm">{formatVisit(r.visit_date)}</div>
      <div className="text-sm">{shortDoctorName(r.doctor)}</div>
      <div className="flex items-center justify-end gap-1">
        {r.patient_id ? (
          <Button asChild size="sm" variant="ghost">
            <Link to="/app/patients/$patientId" params={{ patientId: r.patient_id }}>
              <Eye className="h-4 w-4 mr-1" /> {t("view_details")}
            </Link>
          </Button>
        ) : (
          <Button size="sm" variant="ghost" disabled>
            <Eye className="h-4 w-4 mr-1" /> {t("view_details")}
          </Button>
        )}
        {canEdit && (
          <Button size="sm" variant="ghost" onClick={() => onEdit(r)}>
            <Pencil className="h-4 w-4" />
          </Button>
        )}
        {canDelete && (
          <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => onDelete(r)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

