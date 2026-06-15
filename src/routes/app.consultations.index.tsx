import { createFileRoute, Link } from "@tanstack/react-router";
import { useT } from "@/i18n/LanguageProvider";
import { useAuth } from "@/auth/AuthProvider";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { listConsultations } from "@/lib/clinical.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, ClipboardList } from "lucide-react";

export const Route = createFileRoute("/app/consultations/")({
  component: ConsultationsPage,
});

function statusBadge(status: string, t: (k: any) => string) {
  const cls =
    status === "pending_lab"
      ? "bg-orange-500/15 text-orange-600 border-orange-500/30"
      : status === "lab_completed"
        ? "bg-blue-500/15 text-blue-600 border-blue-500/30"
        : "bg-success/15 text-success border-success/30";
  return (
    <Badge variant="outline" className={`rounded-full ${cls}`}>
      {t(status)}
    </Badge>
  );
}

function ConsultationsPage() {
  const { t } = useT();
  const { hasRole } = useAuth();
  const fn = useServerFn(listConsultations);
  const isDoctor = hasRole("doctor");

  const { data, isLoading } = useQuery({
    queryKey: ["consultations", isDoctor ? "doctor" : "all"],
    queryFn: async () => {
      const r = await fn({ data: { scope: isDoctor ? "doctor" : "all" } });
      return r.ok ? r.consultations : [];
    },
  });

  const rows = data ?? [];
  const ready = rows.filter((r: any) => r.status === "lab_completed");
  const pending = rows.filter((r: any) => r.status === "pending_lab");
  const finalized = rows.filter((r: any) => r.status === "finalized");

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">{t("consultations")}</h1>
          <p className="text-muted-foreground">{t("records_browse_subtitle")}</p>
        </div>
        {isDoctor && (
          <Button asChild size="lg" className="rounded-full">
            <Link to="/app/consultations/new">
              <Plus className="h-4 w-4 mr-1" /> {t("create_consultation")}
            </Link>
          </Button>
        )}
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">{t("loading")}</p>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground">
          {t("no_consultations")}
        </div>
      ) : (
        <>
          <Section title={t("lab_results_ready")} rows={ready} t={t} highlight />
          <Section title={t("awaiting_lab")} rows={pending} t={t} />
          <Section title={t("finalized")} rows={finalized} t={t} />
        </>
      )}
    </div>
  );
}

function Section({
  title,
  rows,
  t,
  highlight,
}: {
  title: string;
  rows: any[];
  t: (k: any) => string;
  highlight?: boolean;
}) {
  if (rows.length === 0) return null;
  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <div
        className={`flex items-center gap-2 px-6 py-3 border-b ${highlight ? "bg-primary/10" : "bg-muted/40"}`}
      >
        <ClipboardList className="h-4 w-4 text-primary" />
        <span className="font-semibold">{title}</span>
        <span className="text-xs text-muted-foreground">({rows.length})</span>
      </div>
      {rows.map((r) => (
        <Link
          key={r.id}
          to="/app/consultations/$id"
          params={{ id: r.id }}
          className="grid grid-cols-[2fr_2fr_1fr_1fr] gap-4 px-6 py-4 border-b last:border-b-0 hover:bg-muted/30 items-center"
        >
          <div className="font-semibold truncate">{r.patient?.full_name ?? "—"}</div>
          <div className="text-sm text-muted-foreground truncate">
            {r.provisional_diagnosis ?? "—"}
          </div>
          <div className="text-sm">{new Date(r.created_at).toLocaleDateString()}</div>
          <div className="flex justify-end">{statusBadge(r.status, t)}</div>
        </Link>
      ))}
    </div>
  );
}
