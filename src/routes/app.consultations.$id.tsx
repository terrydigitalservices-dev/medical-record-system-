import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useT } from "@/i18n/LanguageProvider";
import { useAuth } from "@/auth/AuthProvider";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { finalizeConsultation } from "@/lib/clinical.functions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export const Route = createFileRoute("/app/consultations/$id")({
  component: ConsultationDetailPage,
});

function ConsultationDetailPage() {
  const { id } = Route.useParams();
  const { t } = useT();
  const { hasRole } = useAuth();
  const isDoctor = hasRole("doctor");
  const finalize = useServerFn(finalizeConsultation);
  const qc = useQueryClient();
  const nav = useNavigate();

  const consQ = useQuery({
    queryKey: ["consultation", id],
    queryFn: async () => {
      const { data: c } = await supabase
        .from("consultations")
        .select(
          "id, status, symptoms, provisional_diagnosis, consultation_notes, doctor_id, patient_id, created_at, patient:patients(full_name, phone, date_of_birth, gender)",
        )
        .eq("id", id)
        .single();
      const { data: tests } = await supabase
        .from("lab_tests")
        .select("*")
        .eq("consultation_id", id)
        .order("requested_at");
      return { c, tests: tests ?? [] };
    },
  });

  const c = consQ.data?.c as any;
  const tests = (consQ.data?.tests ?? []) as any[];
  const allCompleted = tests.length > 0 && tests.every((t) => t.status === "completed");
  const canFinalize = isDoctor && c?.status === "lab_completed";

  const [form, setForm] = useState({
    visit_date: new Date().toISOString().slice(0, 10),
    diagnosis: "",
    treatment: "",
    prescription: "",
    allergies: "",
    final_notes: "",
  });
  useEffect(() => {
    if (c?.provisional_diagnosis && !form.diagnosis)
      setForm((f) => ({ ...f, diagnosis: c.provisional_diagnosis }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c?.provisional_diagnosis]);

  const finalizeMut = useMutation({
    mutationFn: async () => {
      const r = await finalize({ data: { consultation_id: id, ...form } });
      if (!r.ok) throw new Error(r.error);
      return r.record_id;
    },
    onSuccess: () => {
      toast.success(t("record_finalized"));
      qc.invalidateQueries({ queryKey: ["consultation", id] });
      qc.invalidateQueries({ queryKey: ["consultations"] });
      qc.invalidateQueries({ queryKey: ["all-records"] });
      nav({ to: "/app/records" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (consQ.isLoading) return <p>{t("loading")}</p>;
  if (!c) return <p>{t("no_records_yet")}</p>;

  const statusCls =
    c.status === "pending_lab"
      ? "bg-orange-500/15 text-orange-600 border-orange-500/30"
      : c.status === "lab_completed"
        ? "bg-blue-500/15 text-blue-600 border-blue-500/30"
        : "bg-success/15 text-success border-success/30";

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">{c.patient?.full_name ?? "—"}</h1>
        <Badge variant="outline" className={`rounded-full ${statusCls}`}>
          {t(c.status)}
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("consultation_summary")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p><b>{t("symptoms")}:</b> {c.symptoms || "—"}</p>
          <p><b>{t("provisional_diagnosis")}:</b> {c.provisional_diagnosis || "—"}</p>
          <p><b>{t("consultation_notes")}:</b> {c.consultation_notes || "—"}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("requested_tests")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {tests.map((tt) => (
            <div key={tt.id} className="rounded-lg border p-3 space-y-1">
              <div className="flex justify-between items-center">
                <span className="font-medium">{tt.test_name}</span>
                <Badge variant="outline">{t(tt.status)}</Badge>
              </div>
              {tt.result_notes && <p className="text-sm whitespace-pre-wrap">{tt.result_notes}</p>}
              {tt.result_file_url && (
                <button
                  type="button"
                  onClick={async () => {
                    if (tt.result_file_url.startsWith("http")) {
                      window.open(tt.result_file_url, "_blank");
                      return;
                    }
                    const { data: signed } = await supabase.storage
                      .from("lab-results")
                      .createSignedUrl(tt.result_file_url, 3600);
                    if (signed?.signedUrl) window.open(signed.signedUrl, "_blank");
                  }}
                  className="text-xs text-primary underline"
                >
                  {t("open_result_file")}
                </button>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {canFinalize && (
        <Card>
          <CardHeader>
            <CardTitle>{t("review_and_finalize")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label>{t("visit_date")}</Label>
              <Input
                type="date"
                value={form.visit_date}
                onChange={(e) => setForm({ ...form, visit_date: e.target.value })}
              />
            </div>
            <div>
              <Label>{t("final_diagnosis")}</Label>
              <Textarea
                value={form.diagnosis}
                onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
              />
            </div>
            <div>
              <Label>{t("treatment")}</Label>
              <Textarea
                value={form.treatment}
                onChange={(e) => setForm({ ...form, treatment: e.target.value })}
              />
            </div>
            <div>
              <Label>{t("prescription")}</Label>
              <Textarea
                value={form.prescription}
                onChange={(e) => setForm({ ...form, prescription: e.target.value })}
              />
            </div>
            <div>
              <Label>{t("allergies")}</Label>
              <Input
                value={form.allergies}
                onChange={(e) => setForm({ ...form, allergies: e.target.value })}
              />
            </div>
            <div>
              <Label>{t("final_notes")}</Label>
              <Textarea
                value={form.final_notes}
                onChange={(e) => setForm({ ...form, final_notes: e.target.value })}
              />
            </div>
            <Button
              size="lg"
              disabled={finalizeMut.isPending || !form.diagnosis.trim()}
              onClick={() => finalizeMut.mutate()}
            >
              {finalizeMut.isPending ? t("loading") : t("finalize_medical_record")}
            </Button>
            {!allCompleted && (
              <p className="text-xs text-muted-foreground">{t("awaiting_lab")}</p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
