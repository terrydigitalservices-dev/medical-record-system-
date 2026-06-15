import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useT } from "@/i18n/LanguageProvider";
import { useAuth } from "@/auth/AuthProvider";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createConsultation } from "@/lib/clinical.functions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { X, Plus } from "lucide-react";

export const Route = createFileRoute("/app/consultations/new")({
  component: NewConsultationPage,
});

const PRESETS = ["Malaria Test", "Blood Sugar", "Full Blood Count", "Urinalysis", "Typhoid Test"];

function NewConsultationPage() {
  const { t } = useT();
  const { profile, hasRole } = useAuth();
  const nav = useNavigate();
  const fn = useServerFn(createConsultation);

  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [search, setSearch] = useState("");
  const [patientId, setPatientId] = useState<string | null>(null);
  const [newPatient, setNewPatient] = useState({
    full_name: "",
    phone: "",
    date_of_birth: "",
    gender: "",
    address: "",
  });
  const [symptoms, setSymptoms] = useState("");
  const [provisional, setProvisional] = useState("");
  const [notes, setNotes] = useState("");
  const [tests, setTests] = useState<string[]>([]);
  const [testInput, setTestInput] = useState("");

  const patientsQ = useQuery({
    queryKey: ["consult-patient-search", search, profile?.hospital_id],
    queryFn: async () => {
      if (!profile?.hospital_id) return [];
      let q = supabase
        .from("patients")
        .select("id, full_name, phone")
        .eq("is_deleted", false)
        .eq("hospital_id", profile.hospital_id)
        .limit(10);
      const s = search.trim();
      if (s) q = q.or(`full_name.ilike.%${s}%,phone.ilike.%${s}%`);
      const { data } = await q;
      return data ?? [];
    },
    enabled: mode === "existing",
  });

  const addTest = (n: string) => {
    const v = n.trim();
    if (!v) return;
    if (!tests.includes(v)) setTests([...tests, v]);
    setTestInput("");
  };

  const submitMut = useMutation({
    mutationFn: async () => {
      if (mode === "existing" && !patientId) throw new Error(t("required_field"));
      if (tests.length === 0) throw new Error(t("required_field"));
      const r = await fn({
        data: {
          patient_id: mode === "existing" ? patientId : null,
          new_patient:
            mode === "new"
              ? {
                  full_name: newPatient.full_name,
                  phone: newPatient.phone,
                  date_of_birth: newPatient.date_of_birth || null,
                  gender: (newPatient.gender || null) as any,
                  address: newPatient.address || null,
                }
              : null,
          symptoms: symptoms || null,
          provisional_diagnosis: provisional || null,
          consultation_notes: notes || null,
          tests,
        },
      });
      if (!r.ok) throw new Error(r.error);
      return r.consultation_id;
    },
    onSuccess: (id) => {
      toast.success(t("consultation_created"));
      nav({ to: "/app/consultations/$id", params: { id: id! } });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!hasRole("doctor")) return <p>{t("account_inactive")}</p>;

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-3xl font-bold">{t("new_consultation")}</h1>

      <Card>
        <CardHeader>
          <CardTitle>{t("patient_information")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Button
              type="button"
              variant={mode === "existing" ? "default" : "outline"}
              onClick={() => setMode("existing")}
            >
              {t("select_existing_patient")}
            </Button>
            <Button
              type="button"
              variant={mode === "new" ? "default" : "outline"}
              onClick={() => setMode("new")}
            >
              {t("register_new_patient")}
            </Button>
          </div>

          {mode === "existing" ? (
            <>
              <Input
                placeholder={t("search_patient_or_phone")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div className="space-y-1 max-h-64 overflow-auto">
                {(patientsQ.data ?? []).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPatientId(p.id)}
                    className={`w-full text-left rounded-md border px-3 py-2 hover:bg-muted ${
                      patientId === p.id ? "border-primary bg-primary/10" : ""
                    }`}
                  >
                    <div className="font-medium">{p.full_name}</div>
                    <div className="text-xs text-muted-foreground">{p.phone}</div>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>{t("full_name")}</Label>
                <Input
                  value={newPatient.full_name}
                  onChange={(e) => setNewPatient({ ...newPatient, full_name: e.target.value })}
                />
              </div>
              <div>
                <Label>{t("phone")}</Label>
                <Input
                  value={newPatient.phone}
                  onChange={(e) => setNewPatient({ ...newPatient, phone: e.target.value })}
                />
              </div>
              <div>
                <Label>{t("date_of_birth")}</Label>
                <Input
                  type="date"
                  value={newPatient.date_of_birth}
                  onChange={(e) => setNewPatient({ ...newPatient, date_of_birth: e.target.value })}
                />
              </div>
              <div>
                <Label>{t("address")}</Label>
                <Input
                  value={newPatient.address}
                  onChange={(e) => setNewPatient({ ...newPatient, address: e.target.value })}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("consultation")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label>{t("symptoms")}</Label>
            <Textarea value={symptoms} onChange={(e) => setSymptoms(e.target.value)} />
          </div>
          <div>
            <Label>{t("provisional_diagnosis")}</Label>
            <Textarea value={provisional} onChange={(e) => setProvisional(e.target.value)} />
          </div>
          <div>
            <Label>{t("consultation_notes")}</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("requested_tests")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <Button
                key={p}
                type="button"
                size="sm"
                variant="outline"
                onClick={() => addTest(p)}
              >
                <Plus className="h-3 w-3 mr-1" />
                {p}
              </Button>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              placeholder={t("test_name")}
              value={testInput}
              onChange={(e) => setTestInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addTest(testInput);
                }
              }}
            />
            <Button type="button" onClick={() => addTest(testInput)}>
              {t("add_test")}
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {tests.map((tn) => (
              <Badge key={tn} variant="outline" className="rounded-full px-3 py-1">
                {tn}
                <button
                  type="button"
                  className="ml-2"
                  onClick={() => setTests(tests.filter((x) => x !== tn))}
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          size="lg"
          disabled={submitMut.isPending}
          onClick={() => submitMut.mutate()}
        >
          {submitMut.isPending ? t("loading") : t("submit_consultation")}
        </Button>
      </div>
    </div>
  );
}
