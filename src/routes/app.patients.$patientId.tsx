import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useT } from "@/i18n/LanguageProvider";
import { useAuth } from "@/auth/AuthProvider";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { medicalRecordSchema } from "@/lib/schemas";
import {
  ArrowLeft,
  CalendarDays,
  Phone,
  MapPin,
  Pencil,
  FilePlus,
  Download,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from "lucide-react";

export const Route = createFileRoute("/app/patients/$patientId")({
  component: PatientProfile,
});

function initials(name?: string | null) {
  const src = (name && name.trim()) || "?";
  return src.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("");
}

function formatDOB(d?: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function formatVisit(d?: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function relTime(d?: string | null) {
  if (!d) return "";
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  return `${days}d ago`;
}

function ageFromDOB(d?: string | null) {
  if (!d) return null;
  const dob = new Date(d);
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age--;
  return age;
}

function PatientProfile() {
  const { patientId } = Route.useParams();
  const { t } = useT();
  const { hasRole, profile, user } = useAuth();
  const canAdd = hasRole("doctor") && !!profile?.hospital_id;
  const canEdit = hasRole("doctor") || hasRole("hospital_admin");
  const canDelete = hasRole("hospital_admin") || hasRole("super_admin");
  const qc = useQueryClient();

  const patientQ = useQuery({
    queryKey: ["patient", patientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("patients")
        .select("*")
        .eq("id", patientId)
        .eq("is_deleted", false)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const recordsQ = useQuery({
    queryKey: ["records", patientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("medical_records")
        .select("id, visit_date, symptoms, diagnosis, treatment, allergies, doctor_id, consultation_id, created_at, hospital_id, hospital:hospitals(name)")
        .eq("patient_id", patientId)
        .order("visit_date", { ascending: false });
      if (error) throw error;
      const records = data ?? [];
      const doctorIds = Array.from(new Set(records.map((r: any) => r.doctor_id).filter(Boolean)));
      let doctorMap: Record<string, { full_name: string; email: string }> = {};
      if (doctorIds.length) {
        const { data: docs } = await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", doctorIds);
        doctorMap = Object.fromEntries((docs ?? []).map((d: any) => [d.id, d]));
      }
      const consIds = Array.from(new Set(records.map((r: any) => r.consultation_id).filter(Boolean)));
      let testsByCons: Record<string, any[]> = {};
      if (consIds.length) {
        const { data: tests } = await supabase
          .from("lab_tests")
          .select("consultation_id, test_name, status, result_notes, completed_at")
          .in("consultation_id", consIds);
        (tests ?? []).forEach((tt: any) => {
          (testsByCons[tt.consultation_id] = testsByCons[tt.consultation_id] ?? []).push(tt);
        });
      }
      return records.map((r: any) => ({
        ...r,
        doctor: doctorMap[r.doctor_id] ?? null,
        lab_tests: r.consultation_id ? testsByCons[r.consultation_id] ?? [] : [],
      }));
    },
  });

  const hospitalQ = useQuery({
    queryKey: ["patient-hospital", patientId],
    enabled: !!profile?.hospital_id,
    queryFn: async () => {
      const { data } = await supabase
        .from("hospitals")
        .select("name, location, contact_phone, email, license_number")
        .eq("id", profile!.hospital_id!)
        .maybeSingle();
      return data;
    },
  });

  // Recurrence detection by diagnosis
  const recurrenceMap = useMemo(() => {
    const m: Record<string, number> = {};
    (recordsQ.data ?? []).forEach((r: any) => {
      const k = (r.diagnosis || "").trim().toLowerCase();
      if (!k) return;
      m[k] = (m[k] ?? 0) + 1;
    });
    return m;
  }, [recordsQ.data]);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    visit_date: new Date().toISOString().slice(0, 10),
    symptoms: "",
    diagnosis: "",
    treatment: "",
    allergies: "",
  });

  const addMut = useMutation({
    mutationFn: async () => {
      if (!profile?.hospital_id || !user) throw new Error("Forbidden");
      const parsed = medicalRecordSchema.safeParse({ patient_id: patientId, ...form });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid");
      const { error } = await supabase.from("medical_records").insert({
        patient_id: patientId,
        hospital_id: profile.hospital_id,
        doctor_id: user.id,
        visit_date: parsed.data.visit_date,
        symptoms: parsed.data.symptoms ?? null,
        diagnosis: parsed.data.diagnosis,
        treatment: parsed.data.treatment ?? null,
        allergies: parsed.data.allergies ?? null,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success(t("record_added"));
      setOpen(false);
      setForm({ visit_date: new Date().toISOString().slice(0, 10), symptoms: "", diagnosis: "", treatment: "", allergies: "" });
      qc.invalidateQueries({ queryKey: ["records", patientId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    full_name: "",
    date_of_birth: "",
    gender: "",
    phone: "",
    address: "",
  });
  const openEdit = () => {
    const pp = patientQ.data;
    if (!pp) return;
    setEditForm({
      full_name: pp.full_name ?? "",
      date_of_birth: pp.date_of_birth ?? "",
      gender: pp.gender ?? "",
      phone: pp.phone ?? "",
      address: pp.address ?? "",
    });
    setEditOpen(true);
  };
  const updateMut = useMutation({
    mutationFn: async () => {
      const { data: dup } = await supabase
        .from("patients")
        .select("id")
        .eq("phone", editForm.phone.trim())
        .neq("id", patientId)
        .maybeSingle();
      if (dup) throw new Error(t("patient_already_exists"));
      const payload = {
        full_name: editForm.full_name.trim(),
        date_of_birth: editForm.date_of_birth || null,
        gender: (editForm.gender || null) as any,
        phone: editForm.phone.trim(),
        address: editForm.address?.trim() || null,
      };
      if (!payload.full_name || !payload.phone) throw new Error(t("required_field"));
      const { error } = await supabase.from("patients").update(payload).eq("id", patientId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success(t("patient_updated"));
      setEditOpen(false);
      qc.invalidateQueries({ queryKey: ["patient", patientId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const [delOpen, setDelOpen] = useState(false);
  const navigate = Route.useNavigate();
  const deleteMut = useMutation({
    mutationFn: async () => {
      const { count } = await supabase
        .from("medical_records")
        .select("id", { count: "exact", head: true })
        .eq("patient_id", patientId);
      if ((count ?? 0) > 0) throw new Error(t("patient_has_records_warning"));
      const { error } = await supabase.from("patients").update({ is_deleted: true }).eq("id", patientId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success(t("patient_deleted"));
      setDelOpen(false);
      navigate({ to: "/app/patients" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  if (patientQ.isLoading) return <p>{t("loading")}</p>;
  if (!patientQ.data) return <p>{t("no_patient_found")}</p>;
  const p = patientQ.data;
  const age = ageFromDOB(p.date_of_birth);
  const records = recordsQ.data ?? [];

  const genderClass = (g?: string | null) =>
    g === "male"
      ? "bg-primary/15 text-primary border-primary/30"
      : g === "female"
        ? "bg-success/15 text-success border-success/30"
        : "bg-muted text-muted-foreground";

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <PatientRecordPrint
        patient={p}
        records={records}
        hospital={hospitalQ.data ?? null}
        t={t}
      />
      <div className="no-print screen-only">
        <Link to="/app/patients" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          <div>
            <div className="text-[10px] uppercase tracking-wider">{t("patient_profile")}</div>
            <div className="text-2xl font-bold text-foreground">{t("patient_overview")}</div>
          </div>
        </Link>
      </div>

      {/* Hero card */}
      <Card className="screen-only">

        <CardContent className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-full bg-primary/15 text-primary grid place-items-center text-lg font-bold">
                {initials(p.full_name)}
              </div>
              <div>
                <h2 className="text-2xl font-bold">{p.full_name}</h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
                  {p.gender && (
                    <Badge variant="outline" className={`rounded-full px-3 ${genderClass(p.gender)}`}>
                      {t(p.gender as any)}
                    </Badge>
                  )}
                  {age != null && (
                    <span className="rounded-full border bg-muted/50 px-3 py-0.5 text-xs">
                      {t("age")} {age}
                    </span>
                  )}
                  <span className="text-xs text-muted-foreground">
                    ID: {p.id?.slice(0, 8)}
                  </span>
                </div>
              </div>
            </div>
            <div className="no-print flex flex-wrap gap-2">
              {canEdit && (
                <Button variant="outline" onClick={openEdit}>
                  <Pencil className="h-4 w-4 mr-1" /> {t("edit_patient")}
                </Button>
              )}
              {canAdd && (
                <Dialog open={open} onOpenChange={setOpen}>
                  <DialogTrigger asChild>
                    <Button variant="default">
                      <FilePlus className="h-4 w-4 mr-1" /> {t("add_record_short")}
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{t("add_record")}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                      <div>
                        <Label>{t("visit_date")}</Label>
                        <Input type="date" value={form.visit_date} onChange={(e) => setForm({ ...form, visit_date: e.target.value })} />
                      </div>
                      <div>
                        <Label>{t("symptoms")}</Label>
                        <Textarea value={form.symptoms} onChange={(e) => setForm({ ...form, symptoms: e.target.value })} />
                      </div>
                      <div>
                        <Label>{t("diagnosis")}</Label>
                        <Textarea value={form.diagnosis} onChange={(e) => setForm({ ...form, diagnosis: e.target.value })} />
                      </div>
                      <div>
                        <Label>{t("treatment")}</Label>
                        <Textarea value={form.treatment} onChange={(e) => setForm({ ...form, treatment: e.target.value })} />
                      </div>
                      <div>
                        <Label>{t("allergies")}</Label>
                        <Textarea value={form.allergies} onChange={(e) => setForm({ ...form, allergies: e.target.value })} />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setOpen(false)}>{t("cancel")}</Button>
                      <Button onClick={() => addMut.mutate()} disabled={addMut.isPending || !form.diagnosis}>
                        {addMut.isPending ? t("loading") : t("save")}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              )}
              <Button variant="default" className="bg-success hover:bg-success/90 text-success-foreground" onClick={() => window.print()}>
                <Download className="h-4 w-4 mr-1" /> {t("download_pdf")}
              </Button>
              {canDelete && (
                <Button variant="destructive" onClick={() => setDelOpen(true)}>{t("delete")}</Button>
              )}
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3 border-t pt-6">
            <InfoRow icon={<CalendarDays className="h-4 w-4" />} label={t("date_of_birth")} value={formatDOB(p.date_of_birth)} />
            <InfoRow icon={<Phone className="h-4 w-4" />} label={t("phone")} value={p.phone || t("not_provided")} />
            <InfoRow icon={<MapPin className="h-4 w-4" />} label={t("address")} value={p.address || t("not_provided")} />
          </div>
        </CardContent>
      </Card>

      {/* Medical history timeline */}
      <Card className="screen-only">

        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold">{t("medical_history")}</h3>
            <span className="text-sm text-muted-foreground">
              {t("records_count").replace("{n}", String(records.length))}
            </span>
          </div>

          {recordsQ.isLoading ? (
            <p>{t("loading")}</p>
          ) : records.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("no_records_yet")}</p>
          ) : (
            <div className="space-y-3">
              {records.map((r: any) => {
                const k = (r.diagnosis || "").trim().toLowerCase();
                const recurrence = recurrenceMap[k] ?? 1;
                const isOpen = expanded[r.id] ?? false;
                return (
                  <div key={r.id} className="rounded-lg border bg-card/50 p-4">
                    <button
                      type="button"
                      onClick={() => setExpanded((s) => ({ ...s, [r.id]: !isOpen }))}
                      className="w-full flex items-start gap-3 text-left"
                    >
                      <div className="mt-1 h-6 w-6 rounded-full bg-warning/15 text-warning grid place-items-center shrink-0">
                        <AlertCircle className="h-3.5 w-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                          <span>{formatVisit(r.visit_date)}</span>
                          <span>·</span>
                          <span>{relTime(r.created_at)}</span>
                          {recurrence > 1 && (
                            <Badge variant="outline" className="rounded-full border-warning/40 bg-warning/15 text-warning">
                              {t("recurring_condition").replace("{n}", String(recurrence))}
                            </Badge>
                          )}
                        </div>
                        <div className="font-semibold mt-1">{r.diagnosis}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {t("attending")}: {r.doctor?.full_name ?? r.doctor?.email ?? "—"}
                          {r.hospital?.name ? ` · ${r.hospital.name}` : ""}
                        </div>
                      </div>
                      <div className="text-muted-foreground">
                        {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </div>
                    </button>
                    {isOpen && (
                      <div className="grid gap-4 sm:grid-cols-2 pt-4 mt-4 border-t pl-9">
                        <Field label={t("symptoms")} value={r.symptoms} />
                        <Field label={t("treatment")} value={r.treatment} />
                        <Field label={t("allergies")} value={r.allergies} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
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
            <Button variant="outline" onClick={() => setEditOpen(false)}>{t("cancel")}</Button>
            <Button onClick={() => updateMut.mutate()} disabled={updateMut.isPending}>
              {updateMut.isPending ? t("loading") : t("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={delOpen} onOpenChange={setDelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("delete_patient")}</DialogTitle>
          </DialogHeader>
          <p className="text-sm">{t("confirm_delete_patient")}</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDelOpen(false)}>{t("cancel")}</Button>
            <Button variant="destructive" onClick={() => deleteMut.mutate()} disabled={deleteMut.isPending}>
              {deleteMut.isPending ? t("loading") : t("confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <div className="h-8 w-8 rounded-lg bg-muted text-muted-foreground grid place-items-center shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
        <div className="text-sm font-semibold truncate">{value}</div>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="text-sm whitespace-pre-wrap">{value || "—"}</div>
    </div>
  );
}

function PatientRecordPrint({
  patient,
  records,
  hospital,
  t,
}: {
  patient: any;
  records: any[];
  hospital: { name: string; location: string; contact_phone: string; email: string; license_number: string } | null;
  t: (k: any) => string;
}) {
  const age = ageFromDOB(patient?.date_of_birth);
  const allergies = Array.from(
    new Set(
      records
        .map((r: any) => (r.allergies || "").trim())
        .filter(Boolean),
    ),
  );
  const labRecords = records.filter((r: any) => (r.lab_tests ?? []).length > 0);
  const now = new Date();
  return (
    <div className="print-only pr-doc">
      <div className="pr-letterhead">
        <div>
          <div className="pr-hosp-name">{hospital?.name ?? "Hospital"}</div>
          <div className="pr-hosp-meta">
            {hospital?.location ?? ""}
            {hospital?.contact_phone ? ` · Tel: ${hospital.contact_phone}` : ""}
            {hospital?.email ? ` · ${hospital.email}` : ""}
          </div>
          {hospital?.license_number && (
            <div className="pr-hosp-meta">License #: {hospital.license_number}</div>
          )}
        </div>
        <div className="pr-logo">{(hospital?.name ?? "H").slice(0, 1).toUpperCase()}</div>
      </div>

      <div className="pr-doc-title">{t("patient_medical_record")}</div>

      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "9.5pt", color: "#444" }}>
        <span>
          {t("generated_on")}: {now.toLocaleDateString()} {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </span>
        <span>
          {t("document_id")}: {patient.id?.slice(0, 8).toUpperCase()}-{Date.now().toString(36).toUpperCase()}
        </span>
      </div>

      <div className="pr-section-title">{t("demographics")}</div>
      <div className="pr-grid">
        <div className="pr-row"><div className="pr-k">{t("full_name")}</div><div className="pr-v">{patient.full_name || "—"}</div></div>
        <div className="pr-row"><div className="pr-k">{t("patient_id")}</div><div className="pr-v">{patient.id}</div></div>
        <div className="pr-row"><div className="pr-k">{t("date_of_birth")}</div><div className="pr-v">{formatDOB(patient.date_of_birth)}{age != null ? ` (${age} ${t("age")})` : ""}</div></div>
        <div className="pr-row"><div className="pr-k">{t("gender")}</div><div className="pr-v">{patient.gender ? t(patient.gender as any) : "—"}</div></div>
        <div className="pr-row"><div className="pr-k">{t("phone")}</div><div className="pr-v">{patient.phone || "—"}</div></div>
        <div className="pr-row"><div className="pr-k">{t("address")}</div><div className="pr-v">{patient.address || "—"}</div></div>
      </div>

      {allergies.length > 0 && (
        <div className="pr-allergy">
          ⚠ {t("known_allergies")}: {allergies.join("; ")}
        </div>
      )}

      <div className="pr-section-title">{t("history_of_visits")}</div>
      {records.length === 0 ? (
        <div style={{ fontStyle: "italic", color: "#555" }}>{t("no_visits_recorded")}</div>
      ) : (
        records.map((r: any, idx: number) => (
          <div key={r.id} className="pr-rec">
            <div className="pr-rec-head">
              <div className="pr-date">
                {t("visit")} #{records.length - idx} · {formatVisit(r.visit_date)}
              </div>
              <div className="pr-doc">
                {t("attending")}: {r.doctor?.full_name ?? r.doctor?.email ?? "—"}
                {r.hospital?.name ? ` · ${r.hospital.name}` : ""}
              </div>
            </div>
            <div className="pr-rec-field">
              <div className="pr-label">{t("diagnosis")}</div>
              <div className="pr-text">{r.diagnosis || "—"}</div>
            </div>
            {r.symptoms && (
              <div className="pr-rec-field">
                <div className="pr-label">{t("symptoms")}</div>
                <div className="pr-text">{r.symptoms}</div>
              </div>
            )}
            {r.treatment && (
              <div className="pr-rec-field">
                <div className="pr-label">{t("treatment")}</div>
                <div className="pr-text">{r.treatment}</div>
              </div>
            )}
            {r.allergies && (
              <div className="pr-rec-field">
                <div className="pr-label">{t("allergies")}</div>
                <div className="pr-text">{r.allergies}</div>
              </div>
            )}
          </div>
        ))
      )}

      {labRecords.length > 0 && (
        <>
          <div className="pr-section-title">{t("laboratory_results")}</div>
          {labRecords.map((r: any) => (
            <div key={`lab-${r.id}`} className="pr-rec">
              <div className="pr-rec-head">
                <div className="pr-date">{formatVisit(r.visit_date)}</div>
                <div className="pr-doc">{r.diagnosis}</div>
              </div>
              {(r.lab_tests as any[]).map((tt) => (
                <div key={tt.test_name + tt.completed_at} className="pr-rec-field">
                  <div className="pr-label">
                    {tt.test_name} — {tt.status}
                    {tt.completed_at ? ` · ${new Date(tt.completed_at).toLocaleDateString()}` : ""}
                  </div>
                  {tt.result_notes && <div className="pr-text">{tt.result_notes}</div>}
                </div>
              ))}
            </div>
          ))}
        </>
      )}

      <div className="pr-sig">
        <div className="pr-sig-block">
          {t("attending_physician")} — {t("signature")}
        </div>
        <div className="pr-sig-block">
          {t("date_signed")}
        </div>
      </div>

      <div className="pr-footer">
        <span>{t("confidential_notice")}</span>
        <span>{hospital?.name ?? ""} · {t("hospital_record")}</span>
      </div>
    </div>
  );
}
