import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useT } from "@/i18n/LanguageProvider";
import { useAuth } from "@/auth/AuthProvider";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { updateLabTest } from "@/lib/clinical.functions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export const Route = createFileRoute("/app/lab/$consultationId")({
  component: LabConsultationPage,
});

function LabConsultationPage() {
  const { consultationId } = Route.useParams();
  const { t } = useT();
  const { profile } = useAuth();
  const update = useServerFn(updateLabTest);
  const qc = useQueryClient();

  const q = useQuery({
    queryKey: ["lab-consultation", consultationId],
    queryFn: async () => {
      const { data: c } = await supabase
        .from("consultations")
        .select(
          "id, symptoms, provisional_diagnosis, consultation_notes, status, doctor_id, patient:patients(full_name, phone, date_of_birth, gender)",
        )
        .eq("id", consultationId)
        .single();
      const { data: doc } = c?.doctor_id
        ? await supabase.from("profiles").select("full_name, email").eq("id", c.doctor_id).single()
        : { data: null as any };
      const { data: tests } = await supabase
        .from("lab_tests")
        .select("*")
        .eq("consultation_id", consultationId)
        .order("requested_at");
      return { c, doctor: doc, tests: tests ?? [] };
    },
  });

  if (q.isLoading) return <p>{t("loading")}</p>;
  const { c, doctor, tests } = q.data ?? ({} as any);
  if (!c) return <p>{t("no_records_yet")}</p>;

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-3xl font-bold">{c.patient?.full_name ?? "—"}</h1>

      <Card>
        <CardHeader>
          <CardTitle>{t("patient_information")}</CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-1">
          <p><b>{t("phone")}:</b> {c.patient?.phone ?? "—"}</p>
          <p><b>{t("doctor_name")}:</b> {doctor?.full_name ?? doctor?.email ?? "—"}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("consultation_summary")}</CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-1">
          <p><b>{t("symptoms")}:</b> {c.symptoms || "—"}</p>
          <p><b>{t("provisional_diagnosis")}:</b> {c.provisional_diagnosis || "—"}</p>
          <p><b>{t("consultation_notes")}:</b> {c.consultation_notes || "—"}</p>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h2 className="text-xl font-semibold">{t("requested_tests")}</h2>
        {(tests as any[]).map((tt) => (
          <LabTestCard
            key={tt.id}
            test={tt}
            hospitalId={profile?.hospital_id ?? null}
            consultationId={consultationId}
            onUpdated={() => qc.invalidateQueries({ queryKey: ["lab-consultation", consultationId] })}
            update={update}
            t={t}
          />
        ))}
      </div>
    </div>
  );
}

function LabTestCard({
  test,
  hospitalId,
  consultationId,
  onUpdated,
  update,
  t,
}: {
  test: any;
  hospitalId: string | null;
  consultationId: string;
  onUpdated: () => void;
  update: any;
  t: (k: any) => string;
}) {
  const [notes, setNotes] = useState(test.result_notes ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"pending" | "in_progress" | "completed">(test.status);

  const mut = useMutation({
    mutationFn: async () => {
      let result_file_url = test.result_file_url ?? null;
      if (file && hospitalId) {
        const path = `${hospitalId}/${consultationId}/${test.id}-${Date.now()}-${file.name}`;
        const { error: upErr } = await supabase.storage.from("lab-results").upload(path, file);
        if (upErr) throw new Error(upErr.message);
        // Store the storage path; signed URL is generated on demand at read time.
        result_file_url = path;
      }
      const r = await update({
        data: { id: test.id, status, result_notes: notes || null, result_file_url },
      });
      if (!r.ok) throw new Error(r.error);
    },
    onSuccess: () => {
      toast.success(t("result_saved"));
      setFile(null);
      onUpdated();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openResult = async () => {
    if (!test.result_file_url) return;
    if (test.result_file_url.startsWith("http")) {
      window.open(test.result_file_url, "_blank");
      return;
    }
    const { data: signed } = await supabase.storage
      .from("lab-results")
      .createSignedUrl(test.result_file_url, 3600);
    if (signed?.signedUrl) window.open(signed.signedUrl, "_blank");
  };

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-semibold">{test.test_name}</span>
          <Badge variant="outline">{t(test.status)}</Badge>
        </div>
        <div>
          <Label>{t("result_notes")}</Label>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        <div>
          <Label>{t("upload_result")}</Label>
          <Input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          {test.result_file_url && (
            <button
              type="button"
              onClick={openResult}
              className="mt-1 text-xs text-primary underline"
            >
              {t("open_result_file")}
            </button>
          )}
        </div>
        <div className="flex gap-2 items-center">
          <select
            className="rounded-md border bg-background px-2 py-1 text-sm"
            value={status}
            onChange={(e) => setStatus(e.target.value as any)}
          >
            <option value="pending">{t("pending")}</option>
            <option value="in_progress">{t("mark_in_progress")}</option>
            <option value="completed">{t("mark_completed")}</option>
          </select>
          <Button onClick={() => mut.mutate()} disabled={mut.isPending}>
            {mut.isPending ? t("loading") : t("save")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
