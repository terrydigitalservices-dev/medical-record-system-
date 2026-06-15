import { createFileRoute, Outlet, Link, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { useAuth, type AppRole } from "@/auth/AuthProvider";
import { useT } from "@/i18n/LanguageProvider";
import { ThemeToggle, LanguageToggle } from "@/components/Toggles";
import { Button } from "@/components/ui/button";
import {
  HeartPulse,
  LayoutDashboard,
  Building2,
  Users,
  UserCircle2,
  FileText,
  LogOut,
  Cloud,
  ClipboardList,
  FlaskConical,
  Settings as SettingsIcon,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/app")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/login" });
  },
  component: AppLayout,
});

function pageTitle(pathname: string, t: (k: any) => string): string {
  if (pathname === "/app") return t("dashboard");
  if (pathname.startsWith("/app/patients")) return t("patients");
  if (pathname.startsWith("/app/records")) return t("medical_records");
  if (pathname.startsWith("/app/hospitals")) return t("hospitals");
  if (pathname.startsWith("/app/users")) return t("users");
  if (pathname.startsWith("/app/consultations")) return t("consultations");
  if (pathname.startsWith("/app/lab")) return t("laboratory");
  return t("app_name");
}

function initials(name?: string | null, email?: string | null) {
  const src = (name && name.trim()) || (email && email.split("@")[0]) || "?";
  return src
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");
}

function AppLayout() {
  const { profile, primaryRole, loading, signOut } = useAuth();
  const { t } = useT();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">{t("loading")}</p>
      </div>
    );
  }

  if (!profile || !primaryRole) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>{t("account_inactive")}</p>
      </div>
    );
  }

  const handleLogout = async () => {
    await signOut();
    navigate({ to: "/login" });
  };

  const displayName = profile.full_name || profile.email || "";

  return (
    <div className="flex min-h-screen w-full bg-background">
      <Sidebar role={primaryRole} onLogout={handleLogout} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background/95 px-4 md:px-6 backdrop-blur">
          <h2 className="text-lg font-semibold">{pageTitle(pathname, t)}</h2>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              <Cloud className="h-3 w-3" />
              {t("online")}
            </span>
            <LanguageToggle />
            <ThemeToggle />
            <div className="flex items-center gap-2 pl-2 border-l">
              <div className="hidden sm:block text-right leading-tight">
                <div className="text-sm font-semibold">{displayName}</div>
                <div className="text-xs text-muted-foreground">{t(primaryRole)}</div>
              </div>
              <div className="h-9 w-9 shrink-0 rounded-full bg-primary text-primary-foreground grid place-items-center text-xs font-bold">
                {initials(profile.full_name, profile.email)}
              </div>
            </div>
          </div>
        </header>
        <main className="flex-1 px-4 py-6 md:px-8 md:py-8 print-area">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

interface NavItem {
  to: string;
  label: keyof typeof import("@/i18n/dictionary").dict;
  icon: React.ComponentType<{ className?: string }>;
  roles: AppRole[];
}

const NAV: NavItem[] = [
  { to: "/app", label: "dashboard", icon: LayoutDashboard, roles: ["super_admin", "hospital_admin", "doctor", "lab_technician"] },
  { to: "/app/hospitals", label: "hospitals", icon: Building2, roles: ["super_admin"] },
  { to: "/app/patients", label: "patients", icon: UserCircle2, roles: ["hospital_admin", "doctor"] },
  { to: "/app/consultations", label: "consultations", icon: ClipboardList, roles: ["doctor", "hospital_admin"] },
  { to: "/app/lab", label: "lab_requests", icon: FlaskConical, roles: ["lab_technician", "hospital_admin"] },
  { to: "/app/records", label: "medical_records", icon: FileText, roles: ["hospital_admin", "doctor", "super_admin"] },
  { to: "/app/users", label: "users", icon: Users, roles: ["super_admin", "hospital_admin"] },
  { to: "/app/settings", label: "settings", icon: SettingsIcon, roles: ["hospital_admin", "doctor", "lab_technician"] },
];


function Sidebar({ role, onLogout }: { role: AppRole; onLogout: () => void }) {
  const { t } = useT();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const items = NAV.filter((n) => n.roles.includes(role));

  return (
    <aside className="no-print hidden md:flex w-64 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center gap-3 border-b px-4">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/15 text-primary">
          <HeartPulse className="h-5 w-5" />
        </div>
        <div className="leading-tight">
          <div className="font-bold">Health Nexus</div>
          <div className="text-xs text-muted-foreground">EHR System</div>
        </div>

      </div>
      <nav className="flex-1 p-3">
        <div className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {t("navigation")}
        </div>
        <div className="space-y-1">
          {items.map((it) => {
            const Icon = it.icon;
            const isActive =
              it.to === "/app" ? pathname === "/app" : pathname.startsWith(it.to);
            return (
              <Link
                key={it.to}
                to={it.to}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                {t(it.label)}
              </Link>
            );
          })}
        </div>
      </nav>
      <div className="border-t p-3">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={onLogout}
        >
          <LogOut className="h-4 w-4" />
          {t("logout")}
        </Button>
      </div>
    </aside>
  );
}
