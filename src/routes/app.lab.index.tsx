import { createFileRoute, Link } from "@tanstack/react-router";
import { useT } from "@/i18n/LanguageProvider";
import { useAuth } from "@/auth/AuthProvider";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FlaskConical, Clock, CheckCircle2, Eye, Hourglass } from "lucide-react";

export const Route = createFileRoute("/app/lab/")({
  component: LabDashboard,
});

type LabRow = {
  id: string;
  created_at: string;
  status: string;
  doctor_id: string;
  doctor_name: string;
  patient_name: string;
  patient_phone: string;
  total: number;
  pending: number;
  in_progress: number;
  completed: number;
};

function LabDashboard() {
  const { t } = useT();
  const { profile } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["lab-consultations", profile?.hospital_id],
    queryFn: async (): Promise<LabRow[]> => {
      if (!profile?.hospital_id) return [];
      const { data: cons } = await supabase
        .from("consultations")
        .select(
          "id, created_at, status, doctor_id, patient:patients(full_name, phone)",
        )
        .eq("hospital_id", profile.hospital_id)
        .order("created_at", { ascending: false })
        .limit(200);

      const consultations = cons ?? [];
      if (consultations.length === 0) return [];

      const ids = consultations.map((c: any) => c.id);
      const doctorIds = Array.from(
        new Set(consultations.map((c: any) => c.doctor_id).filter(Boolean)),
      );

      const [{ data: tests }, { data: docs }] = await Promise.all([
        supabase
          .from("lab_tests")
          .select("consultation_id, status")
          .in("consultation_id", ids),
        doctorIds.length
          ? supabase
              .from("profiles")
              .select("id, full_name, email")
              .in("id", doctorIds)
          : Promise.resolve({ data: [] as any[] }),
      ]);

      const docMap: Record<string, string> = {};
      (docs ?? []).forEach((d: any) => {
        docMap[d.id] = d.full_name || d.email || "—";
      });

      const grouped: Record<string, { p: number; i: number; c: number; t: number }> = {};
      (tests ?? []).forEach((tt: any) => {
        const g = grouped[tt.consultation_id] ?? { p: 0, i: 0, c: 0, t: 0 };
        g.t += 1;
        if (tt.status === "pending") g.p += 1;
        else if (tt.status === "in_progress") g.i += 1;
        else if (tt.status === "completed") g.c += 1;
        grouped[tt.consultation_id] = g;
      });

      return consultations.map((c: any) => {
        const g = grouped[c.id] ?? { p: 0, i: 0, c: 0, t: 0 };
        return {
          id: c.id,
          created_at: c.created_at,
          status: c.status,
          doctor_id: c.doctor_id,
          doctor_name: docMap[c.doctor_id] ?? "—",
          patient_name: c.patient?.full_name ?? "—",
          patient_phone: c.patient?.phone ?? "",
          total: g.t,
          pending: g.p,
          in_progress: g.i,
          completed: g.c,
        };
      });
    },
  });

  const rows = data ?? [];
  const pendingRows = rows.filter((r) => r.completed < r.total);
  const completedRows = rows.filter((r) => r.total > 0 && r.completed === r.total);
  const inProgressCount = rows.filter((r) => r.in_progress > 0).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">{t("lab_dashboard")}</h1>
        <p className="text-muted-foreground">{t("lab_dashboard_subtitle")}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={t("pending_lab_tests")} value={pendingRows.length} Icon={Hourglass} color="orange" />
        <StatCard label={t("in_progress_tests")} value={inProgressCount} Icon={FlaskConical} color="blue" />
        <StatCard label={t("completed_tests")} value={completedRows.length} Icon={CheckCircle2} color="green" />
      </div>

      <Section title={t("pending_lab_tests")} rows={pendingRows} t={t} />
      <Section title={t("completed_tests")} rows={completedRows} t={t} />

      {!isLoading && rows.length === 0 && (
        <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground">
          {t("no_lab_requests")}
        </div>
      )}
    </div>
  );
}

function statusBadge(r: LabRow, t: (k: any) => string) {
  if (r.total === 0) return { label: t("not_started"), cls: "border-muted-foreground/30 text-muted-foreground" };
  if (r.completed === r.total) return { label: t("all_completed"), cls: "border-success/40 bg-success/10 text-success" };
  if (r.completed > 0 || r.in_progress > 0)
    return { label: t("partially_done"), cls: "border-blue-500/40 bg-blue-500/10 text-blue-600" };
  return { label: t("pending"), cls: "border-orange-500/40 bg-orange-500/10 text-orange-600" };
}

function Section({ title, rows, t }: { title: string; rows: LabRow[]; t: (k: any) => string }) {
  if (rows.length === 0) return null;
  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <div className="px-6 py-3 bg-muted/40 border-b font-semibold">{title}</div>
      <div className="hidden md:grid grid-cols-[1.6fr_1.4fr_0.8fr_1.4fr_1fr_0.7fr] gap-4 px-6 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b">
        <div>{t("name")}</div>
        <div>{t("requested_on")}</div>
        <div>#&nbsp;{t("requested_tests")}</div>
        <div>{t("doctor_name")}</div>
        <div>{t("status")}</div>
        <div className="text-right">{t("actions")}</div>
      </div>
      {rows.map((r) => {
        const sb = statusBadge(r, t);
        const dt = new Date(r.created_at);
        return (
          <div
            key={r.id}
            className="grid grid-cols-1 md:grid-cols-[1.6fr_1.4fr_0.8fr_1.4fr_1fr_0.7fr] gap-2 md:gap-4 px-6 py-3 border-b last:border-b-0 items-center hover:bg-muted/20"
          >
            <div className="min-w-0">
              <div className="font-medium truncate">{r.patient_name}</div>
              {r.patient_phone && (
                <div className="text-xs text-muted-foreground truncate">{r.patient_phone}</div>
              )}
            </div>
            <div className="text-sm">
              <div>{dt.toLocaleDateString()}</div>
              <div className="text-xs text-muted-foreground">
                {dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </div>
            </div>
            <div className="text-sm font-semibold">
              {r.completed}/{r.total}
            </div>
            <div className="text-sm truncate">{r.doctor_name}</div>
            <div>
              <Badge variant="outline" className={`rounded-full ${sb.cls}`}>
                {sb.label}
              </Badge>
            </div>
            <div className="md:text-right">
              <Button asChild size="sm" variant="default">
                <Link to="/app/lab/$consultationId" params={{ consultationId: r.id }}>
                  <Eye className="h-4 w-4" />
                  {t("view_tests")}
                </Link>
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function StatCard({
  label,
  value,
  Icon,
  color,
}: {
  label: string;
  value: number;
  Icon: React.ComponentType<{ className?: string }>;
  color: "orange" | "blue" | "green";
}) {
  const map = {
    orange: "bg-orange-500/15 text-orange-600",
    blue: "bg-blue-500/15 text-blue-600",
    green: "bg-success/15 text-success",
  } as const;
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center gap-4">
          <div className={`h-12 w-12 rounded-xl grid place-items-center ${map[color]}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm text-muted-foreground">{label}</div>
            <div className="text-3xl font-bold">{value}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
