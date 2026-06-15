import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/auth/AuthProvider";
import { useT } from "@/i18n/LanguageProvider";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getDashboardStats } from "@/lib/dashboard.functions";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Building2,
  FileText,
  Stethoscope,
  Users,
  UserPlus,
  TrendingUp,
  Activity,
  CalendarDays,
  ClipboardList,
  FlaskConical,
  CheckCircle2,
  ArrowRight,
  ChevronRight,
  Clock,
  HeartPulse,
  ShieldCheck,
  Hospital,
  UserCog,
  BarChart3,
  Sparkles,
} from "lucide-react";

export const Route = createFileRoute("/app/")({
  component: DashboardIndex,
});

function relTime(d?: string | null) {
  if (!d) return "";
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.max(1, Math.floor(diff / 60000));
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  return `${days}d ago`;
}

function greeting(t: (k: any) => string) {
  const h = new Date().getHours();
  if (h < 12) return t("good_morning");
  if (h < 18) return t("good_afternoon");
  return t("good_evening");
}

function DashboardIndex() {
  const { profile, primaryRole } = useAuth();
  const { t } = useT();
  const fn = useServerFn(getDashboardStats);

  const { data, isLoading } = useQuery({
    queryKey: ["dashboard-stats", profile?.id, primaryRole],
    queryFn: () => fn(),
    enabled: !!profile && !!primaryRole,
  });

  if (!primaryRole) return null;

  const role = data?.role;

  if (role === "doctor") {
    return <DoctorDashboard data={data} loading={isLoading} t={t} profile={profile} />;
  }
  if (role === "lab_technician") {
    return <LabTechDashboard data={data} loading={isLoading} t={t} profile={profile} />;
  }

  if (role === "super_admin") {
    return <SuperAdminDashboard data={data} loading={isLoading} t={t} profile={profile} />;
  }
  if (role === "hospital_admin") {
    return <HospitalAdminDashboard data={data} loading={isLoading} t={t} profile={profile} />;
  }
  return null;
}

function AdminHero({
  title,
  subtitle,
  badge,
  actions,
}: {
  title: string;
  subtitle: string;
  badge: string;
  actions: React.ReactNode;
}) {
  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  return (
    <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-primary via-primary to-primary/70 text-primary-foreground shadow-xl">
      <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
      <CardContent className="relative p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              {badge}
            </div>
            <h1 className="mt-3 text-3xl md:text-4xl font-bold tracking-tight">{title}</h1>
            <p className="mt-1 text-sm md:text-base opacity-90">{subtitle}</p>
            <div className="mt-3 inline-flex items-center gap-2 text-xs opacity-80">
              <CalendarDays className="h-3.5 w-3.5" />
              {today}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">{actions}</div>
        </div>
      </CardContent>
    </Card>
  );
}

function SuperAdminDashboard({
  data,
  loading,
  t,
  profile,
}: {
  data: any;
  loading: boolean;
  t: (k: any) => string;
  profile: any;
}) {
  const stats: any = data?.stats ?? {};
  const recent = (data?.recent ?? []) as any[];
  const firstName = (profile?.full_name || profile?.email || "").split(" ")[0];

  return (
    <div className="space-y-6">
      <AdminHero
        badge={t("super_admin")}
        title={`${greeting(t)}, ${firstName}`}
        subtitle={t("super_admin_dashboard_subtitle")}
        actions={
          <>
            <Button asChild size="lg" variant="secondary" className="shadow-md">
              <Link to="/app/hospitals">
                <Building2 className="h-4 w-4" />
                {t("hospitals")}
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="bg-white/10 border-white/30 text-primary-foreground hover:bg-white/20 hover:text-primary-foreground"
            >
              <Link to="/app/users">
                <Users className="h-4 w-4" />
                {t("users")}
              </Link>
            </Button>
          </>
        }
      />

      {loading || !data ? (
        <p className="text-muted-foreground">{t("loading")}</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <ClinicalStat label={t("total_hospitals")} value={stats.hospitals ?? 0} Icon={Hospital} tone="primary" />
            <ClinicalStat label={t("total_users")} value={stats.users ?? 0} Icon={UserCog} tone="emerald" />
            <ClinicalStat label={t("total_patients")} value={stats.patients ?? 0} Icon={Users} tone="rose" />
            <ClinicalStat label={t("total_records")} value={stats.records ?? 0} Icon={FileText} tone="amber" />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold">{t("recent_activity")}</h3>
                    <p className="text-xs text-muted-foreground">
                      {recent.length} {recent.length === 1 ? "entry" : "entries"}
                    </p>
                  </div>
                  <Button asChild variant="ghost" size="sm">
                    <Link to="/app/records">
                      {t("view")} <ChevronRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
                {recent.length === 0 ? (
                  <div className="rounded-lg border border-dashed p-8 text-center">
                    <FileText className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">{t("no_records_yet")}</p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {recent.map((r: any, i: number) => (
                      <div key={r.id ?? i} className="flex items-start gap-3 py-3">
                        <div className="h-9 w-9 rounded-lg bg-primary/15 text-primary grid place-items-center shrink-0">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium truncate">
                            {r.diagnosis ?? "—"} · {r.patient?.full_name ?? "—"}
                          </div>
                          <div className="text-xs text-muted-foreground truncate">
                            {r.hospital?.name ?? "—"}
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground shrink-0">
                          {relTime(r.created_at ?? r.visit_date)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <h3 className="text-lg font-bold mb-4">{t("quick_actions")}</h3>
                <div className="space-y-2">
                  <QuickAction to="/app/hospitals" Icon={Hospital} label={t("hospital_approvals")} tone="primary" />
                  <QuickAction to="/app/users" Icon={Users} label={t("users")} tone="emerald" />
                  <QuickAction to="/app/records" Icon={FileText} label={t("medical_records")} tone="amber" />
                </div>
                <div className="mt-6 rounded-lg border bg-muted/30 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <ShieldCheck className="h-4 w-4 text-success" />
                    Platform Health
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    All systems operational. Multi-hospital data isolation enforced.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function HospitalAdminDashboard({
  data,
  loading,
  t,
  profile,
}: {
  data: any;
  loading: boolean;
  t: (k: any) => string;
  profile: any;
}) {
  const stats: any = data?.stats ?? {};
  const recent = (data?.recent ?? []) as any[];
  const firstName = (profile?.full_name || profile?.email || "").split(" ")[0];

  return (
    <div className="space-y-6">
      <AdminHero
        badge={t("hospital_admin")}
        title={`${greeting(t)}, ${firstName}`}
        subtitle={t("hospital_admin_dashboard_subtitle")}
        actions={
          <>
            <Button asChild size="lg" variant="secondary" className="shadow-md">
              <Link to="/app/users">
                <UserPlus className="h-4 w-4" />
                {t("create_user")}
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="bg-white/10 border-white/30 text-primary-foreground hover:bg-white/20 hover:text-primary-foreground"
            >
              <Link to="/app/patients">
                <Users className="h-4 w-4" />
                {t("patients")}
              </Link>
            </Button>
          </>
        }
      />

      {loading || !data ? (
        <p className="text-muted-foreground">{t("loading")}</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <ClinicalStat label={t("total_doctors")} value={stats.doctors ?? 0} Icon={Stethoscope} tone="primary" />
            <ClinicalStat label={t("total_patients")} value={stats.patients ?? 0} Icon={Users} tone="rose" />
            <ClinicalStat label={t("total_records")} value={stats.records ?? 0} Icon={FileText} tone="emerald" />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold">{t("recent_records")}</h3>
                    <p className="text-xs text-muted-foreground">{t("admin_overview_subtitle")}</p>
                  </div>
                  <Button asChild variant="ghost" size="sm">
                    <Link to="/app/records">
                      {t("view")} <ChevronRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
                {recent.length === 0 ? (
                  <div className="rounded-lg border border-dashed p-8 text-center">
                    <FileText className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">{t("no_records_yet")}</p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {recent.map((r: any, i: number) => (
                      <div key={r.id ?? i} className="flex items-start gap-3 py-3">
                        <div className="h-9 w-9 rounded-lg bg-primary/15 text-primary grid place-items-center shrink-0">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium truncate">{r.patient?.full_name ?? "—"}</div>
                          <div className="text-xs text-muted-foreground truncate">{r.diagnosis}</div>
                        </div>
                        <div className="text-xs text-muted-foreground shrink-0">
                          {relTime(r.created_at ?? r.visit_date)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <h3 className="text-lg font-bold mb-4">{t("quick_actions")}</h3>
                <div className="space-y-2">
                  <QuickAction to="/app/users" Icon={UserPlus} label={t("create_user")} tone="primary" />
                  <QuickAction to="/app/patients" Icon={Users} label={t("patients")} tone="rose" />
                  <QuickAction to="/app/consultations" Icon={ClipboardList} label={t("consultations")} tone="amber" />
                  <QuickAction to="/app/lab" Icon={FlaskConical} label={t("lab_requests")} tone="emerald" />
                </div>
                <div className="mt-6 rounded-lg border bg-muted/30 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <BarChart3 className="h-4 w-4 text-primary" />
                    Hospital Performance
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Monitor staff activity, patient volume, and clinical throughput.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function DoctorDashboard({
  data,
  loading,
  t,
  profile,
}: {
  data: any;
  loading: boolean;
  t: (k: any) => string;
  profile: any;
}) {
  const stats = data?.stats ?? {};
  const recent = (data?.recent ?? []) as any[];
  const pending = (data?.pending_consultations ?? []) as any[];
  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const firstName = (profile?.full_name || profile?.email || "").split(" ")[0];

  return (
    <div className="space-y-6">
      {/* Hero greeting */}
      <Card className="overflow-hidden border-0 bg-gradient-to-br from-primary via-primary to-primary/80 text-primary-foreground shadow-lg">
        <CardContent className="p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-sm opacity-90">
                <CalendarDays className="h-4 w-4" />
                {today}
              </div>
              <h1 className="mt-2 text-3xl md:text-4xl font-bold tracking-tight">
                {greeting(t)}, Dr. {firstName}
              </h1>
              <p className="mt-1 text-sm md:text-base opacity-90">
                {t("doctor_dashboard_subtitle")}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="lg" variant="secondary" className="shadow-md">
                <Link to="/app/consultations/new">
                  <ClipboardList className="h-4 w-4" />
                  {t("new_consultation")}
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="bg-white/10 border-white/30 text-primary-foreground hover:bg-white/20 hover:text-primary-foreground">
                <Link to="/app/patients">
                  <Users className="h-4 w-4" />
                  {t("view_patients")}
                </Link>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {loading || !data ? (
        <p className="text-muted-foreground">{t("loading")}</p>
      ) : (
        <>
          {/* Clinical KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <ClinicalStat
              label={t("today_consultations")}
              value={stats.today_consults ?? 0}
              Icon={Activity}
              tone="primary"
            />
            <ClinicalStat
              label={t("active_pending_lab")}
              value={stats.pending_lab ?? 0}
              Icon={FlaskConical}
              tone="amber"
            />
            <ClinicalStat
              label={t("ready_to_finalize")}
              value={stats.ready_to_finalize ?? 0}
              Icon={CheckCircle2}
              tone="emerald"
              highlight={(stats.ready_to_finalize ?? 0) > 0}
            />
            <ClinicalStat
              label={t("total_patients_seen")}
              value={stats.patients ?? 0}
              Icon={HeartPulse}
              tone="rose"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Active consultations */}
            <Card className="lg:col-span-2">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold">{t("active_consultations")}</h3>
                    <p className="text-xs text-muted-foreground">
                      {pending.length} {pending.length === 1 ? "case" : "cases"}
                    </p>
                  </div>
                  <Button asChild variant="ghost" size="sm">
                    <Link to="/app/consultations">
                      {t("view")} <ChevronRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
                {pending.length === 0 ? (
                  <div className="rounded-lg border border-dashed p-8 text-center">
                    <ClipboardList className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">{t("no_active_consultations")}</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {pending.map((c: any) => {
                      const ready = c.status === "lab_completed";
                      return (
                        <Link
                          key={c.id}
                          to="/app/consultations/$id"
                          params={{ id: c.id }}
                          className="flex items-center gap-3 rounded-lg border p-3 hover:bg-muted/40 transition-colors"
                        >
                          <div
                            className={`h-10 w-10 rounded-lg grid place-items-center shrink-0 ${
                              ready
                                ? "bg-success/15 text-success"
                                : "bg-amber-500/15 text-amber-600"
                            }`}
                          >
                            {ready ? <CheckCircle2 className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-medium truncate">
                              {c.patient?.full_name ?? "—"}
                            </div>
                            <div className="text-xs text-muted-foreground truncate">
                              {c.provisional_diagnosis || t("provisional_diagnosis")}
                            </div>
                          </div>
                          <Badge variant={ready ? "default" : "outline"} className="shrink-0">
                            {t(c.status)}
                          </Badge>
                          <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                        </Link>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick actions */}
            <Card>
              <CardContent className="p-6">
                <h3 className="text-lg font-bold mb-4">{t("quick_actions")}</h3>
                <div className="space-y-2">
                  <QuickAction
                    to="/app/consultations/new"
                    Icon={ClipboardList}
                    label={t("start_new_consultation")}
                    tone="primary"
                  />
                  <QuickAction
                    to="/app/consultations"
                    Icon={FlaskConical}
                    label={t("consultations")}
                    tone="amber"
                  />
                  <QuickAction
                    to="/app/patients"
                    Icon={Users}
                    label={t("view_patients")}
                    tone="rose"
                  />
                  <QuickAction
                    to="/app/records"
                    Icon={FileText}
                    label={t("view_records")}
                    tone="emerald"
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent finalized records */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold">{t("recent_records")}</h3>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/app/records">
                    {t("view")} <ChevronRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
              {recent.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("no_records_yet")}</p>
              ) : (
                <div className="divide-y">
                  {recent.slice(0, 6).map((r: any) => (
                    <div key={r.id} className="flex items-center gap-3 py-3">
                      <div className="h-9 w-9 rounded-full bg-primary/10 text-primary grid place-items-center shrink-0">
                        <UserPlus className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium truncate">
                          {r.patient?.full_name ?? "—"}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {r.diagnosis}
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground shrink-0">
                        {relTime(r.created_at ?? r.visit_date)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function ClinicalStat({
  label,
  value,
  Icon,
  tone,
  highlight,
}: {
  label: string;
  value: number;
  Icon: React.ComponentType<{ className?: string }>;
  tone: "primary" | "amber" | "emerald" | "rose";
  highlight?: boolean;
}) {
  const map = {
    primary: "bg-primary/10 text-primary",
    amber: "bg-amber-500/15 text-amber-600",
    emerald: "bg-success/15 text-success",
    rose: "bg-rose-500/15 text-rose-600",
  } as const;
  return (
    <Card className={highlight ? "border-success/40 ring-1 ring-success/30" : ""}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {label}
            </div>
            <div className="mt-2 text-3xl font-bold">{value.toLocaleString()}</div>
          </div>
          <div className={`h-11 w-11 rounded-xl grid place-items-center ${map[tone]}`}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function QuickAction({
  to,
  Icon,
  label,
  tone,
}: {
  to: string;
  Icon: React.ComponentType<{ className?: string }>;
  label: string;
  tone: "primary" | "amber" | "emerald" | "rose";
}) {
  const map = {
    primary: "bg-primary/10 text-primary group-hover:bg-primary/20",
    amber: "bg-amber-500/15 text-amber-600 group-hover:bg-amber-500/25",
    emerald: "bg-success/15 text-success group-hover:bg-success/25",
    rose: "bg-rose-500/15 text-rose-600 group-hover:bg-rose-500/25",
  } as const;
  return (
    <Link
      to={to}
      className="group flex items-center gap-3 rounded-lg border p-3 hover:bg-muted/40 transition-colors"
    >
      <div className={`h-9 w-9 rounded-lg grid place-items-center shrink-0 transition-colors ${map[tone]}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="text-sm font-medium flex-1">{label}</div>
      <ArrowRight className="h-4 w-4 text-muted-foreground" />
    </Link>
  );
}

function StatCard({
  label,
  value,
  Icon,
  delta,
}: {
  label: string;
  value: number;
  Icon: React.ComponentType<{ className?: string }>;
  delta?: string;
}) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-primary/15 text-primary grid place-items-center shrink-0">
            <Icon className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <div className="text-sm text-muted-foreground">{label}</div>
            <div className="flex items-baseline gap-2">
              <div className="text-3xl font-bold">{value.toLocaleString()}</div>
              {delta && (
                <span className="inline-flex items-center gap-0.5 text-xs font-medium text-success">
                  <TrendingUp className="h-3 w-3" />
                  {delta}
                </span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function LabTechDashboard({
  data,
  loading,
  t,
  profile,
}: {
  data: any;
  loading: boolean;
  t: (k: any) => string;
  profile: any;
}) {
  const stats = data?.stats ?? {};
  const recent = (data?.recent_consultations ?? []) as any[];
  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const firstName = (profile?.full_name || profile?.email || "").split(" ")[0];

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden border-0 bg-gradient-to-br from-blue-600 via-blue-600 to-blue-500 text-primary-foreground shadow-lg">
        <CardContent className="p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-sm opacity-90">
                <CalendarDays className="h-4 w-4" />
                {today}
              </div>
              <h1 className="mt-2 text-3xl md:text-4xl font-bold tracking-tight">
                {greeting(t)}, {firstName}
              </h1>
              <p className="mt-1 text-sm md:text-base opacity-90">
                {t("lab_dashboard_subtitle")}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="lg" variant="secondary" className="shadow-md">
                <Link to="/app/lab">
                  <FlaskConical className="h-4 w-4" />
                  {t("lab_requests")}
                </Link>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {loading || !data ? (
        <p className="text-muted-foreground">{t("loading")}</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <ClinicalStat
              label={t("pending_tests")}
              value={stats.pending ?? 0}
              Icon={Clock}
              tone="amber"
              highlight={(stats.pending ?? 0) > 0}
            />
            <ClinicalStat
              label={t("in_progress_tests")}
              value={stats.in_progress ?? 0}
              Icon={FlaskConical}
              tone="primary"
            />
            <ClinicalStat
              label={t("completed_tests")}
              value={stats.completed_today ?? 0}
              Icon={CheckCircle2}
              tone="emerald"
            />
          </div>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold">{t("recent_lab_requests")}</h3>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/app/lab">
                    {t("view_all")} <ChevronRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
              {recent.length === 0 ? (
                <div className="rounded-lg border border-dashed p-8 text-center">
                  <FlaskConical className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">{t("no_lab_requests")}</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {recent.map((c: any) => {
                    const ready = c.status === "lab_completed";
                    return (
                      <Link
                        key={c.id}
                        to="/app/lab/$consultationId"
                        params={{ consultationId: c.id }}
                        className="flex items-center gap-3 rounded-lg border p-3 hover:bg-muted/40 transition-colors"
                      >
                        <div
                          className={`h-10 w-10 rounded-lg grid place-items-center shrink-0 ${
                            ready
                              ? "bg-success/15 text-success"
                              : "bg-amber-500/15 text-amber-600"
                          }`}
                        >
                          {ready ? <CheckCircle2 className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-medium truncate">{c.patient?.full_name ?? "—"}</div>
                          <div className="text-xs text-muted-foreground truncate">
                            {relTime(c.created_at)}
                          </div>
                        </div>
                        <Badge variant={ready ? "default" : "outline"} className="shrink-0">
                          {t(c.status)}
                        </Badge>
                        <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
