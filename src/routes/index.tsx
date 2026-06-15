import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useT } from "@/i18n/LanguageProvider";
import { ThemeToggle, LanguageToggle } from "@/components/Toggles";
import {
  HeartPulse,
  ShieldCheck,
  Building2,
  Users,
  Stethoscope,
  FlaskConical,
  FileText,
  ClipboardList,
  Activity,
  Lock,
  Eye,
  Layers,
  ArrowRight,
  CheckCircle2,
  Hospital,
  UserCog,
  Sparkles,
  Mail,
  Phone,
  MapPin,
  TrendingUp,
  Zap,
  Globe,
  FileCheck,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Health Nexus EHR — Modern Multi-Hospital Electronic Health Records" },
      {
        name: "description",
        content:
          "Enterprise EHR platform for multi-hospital networks. Manage patients, consultations, laboratory workflows, and medical records from one secure platform.",
      },
      { property: "og:title", content: "Health Nexus EHR — Multi-Hospital Healthcare Platform" },
      {
        property: "og:description",
        content:
          "Secure, modern EHR built for multi-hospital networks. Patients, consultations, labs, and records — unified.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <Hero />
      <Stats />
      <Features />
      <Workflow />
      <Roles />
      <DashboardShowcase />
      <Security />
      <WhyChoose />
      <FAQ />
      <CTA />
      <Footer />
    </div>
  );
}

/* ---------------- NAV ---------------- */
function NavBar() {
  const { t } = useT();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const linkCls =
    "text-sm font-medium text-muted-foreground hover:text-foreground transition-colors";
  return (
    <header
      className={`sticky top-0 z-40 w-full border-b transition-all ${
        scrolled ? "bg-background/85 backdrop-blur-md shadow-sm" : "bg-background/60 backdrop-blur"
      }`}
    >
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 font-bold">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-primary/70 text-primary-foreground shadow-sm">
            <HeartPulse className="h-5 w-5" />
          </div>
          <span className="text-base">{t("app_name")}</span>
        </Link>
        <nav className="hidden lg:flex items-center gap-7">
          <a href="#features" className={linkCls}>Features</a>
          <a href="#workflow" className={linkCls}>Workflow</a>
          <a href="#security" className={linkCls}>Security</a>
          <a href="#faq" className={linkCls}>FAQ</a>
          <a href="#contact" className={linkCls}>Contact</a>
        </nav>
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1">
            <LanguageToggle />
            <ThemeToggle />
          </div>
          <Link to="/login">
            <Button variant="ghost" size="sm">{t("login")}</Button>
          </Link>
          <Link to="/register-hospital" className="hidden sm:block">
            <Button size="sm" className="shadow-sm">
              {t("register_hospital")}
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}

/* ---------------- HERO ---------------- */
function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-32 -left-32 h-[28rem] w-[28rem] rounded-full bg-primary/15 blur-3xl" />
        <div className="absolute -top-20 right-0 h-[24rem] w-[24rem] rounded-full bg-primary/10 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.03] dark:opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
      </div>
      <div className="container mx-auto grid items-center gap-12 px-4 py-20 lg:grid-cols-2 lg:py-28">
        <div className="animate-fade-in">
          <div className="inline-flex items-center gap-2 rounded-full border bg-card/60 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Digital Health Solutions
          </div>
          <h1 className="mt-5 text-4xl font-bold tracking-tight md:text-6xl">
            Modern Electronic Health Records for{" "}
            <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              Multi-Hospital
            </span>{" "}
            Healthcare Networks
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            Manage patients, consultations, laboratory workflows, medical records and healthcare
            operations from one secure platform.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register-hospital">
              <Button size="lg" className="shadow-md">
                Register Hospital <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href="#contact">
              <Button size="lg" variant="outline">
                Request Demo
              </Button>
            </a>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-success" /> Role-based security
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-success" /> Hospital data isolation
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-success" /> Multi-language
            </div>
          </div>
        </div>

        <HeroMockup />
      </div>
    </section>
  );
}

function HeroMockup() {
  return (
    <div className="relative mx-auto w-full max-w-xl animate-fade-in">
      {/* Main dashboard card */}
      <Card className="relative overflow-hidden border shadow-2xl">
        <div className="border-b bg-muted/40 px-4 py-2.5 flex items-center gap-2">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </div>
          <div className="ml-3 text-xs text-muted-foreground">Doctor Dashboard</div>
        </div>
        <CardContent className="p-5">
          <div className="rounded-xl bg-gradient-to-br from-primary to-primary/70 p-4 text-primary-foreground">
            <div className="text-xs opacity-80">Good afternoon</div>
            <div className="text-lg font-bold">Dr. Adams</div>
            <div className="mt-1 text-xs opacity-90">3 consultations awaiting lab results</div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <MiniStat label="Today" value="12" Icon={Activity} />
            <MiniStat label="Lab" value="4" Icon={FlaskConical} />
            <MiniStat label="Ready" value="2" Icon={CheckCircle2} />
          </div>
          <div className="mt-4 space-y-2">
            {[
              { name: "Sarah Johnson", note: "Hypertension follow-up", status: "Ready" },
              { name: "Michael Chen", note: "Lab in progress", status: "Pending" },
              { name: "Amina Diallo", note: "Routine check", status: "Active" },
            ].map((r) => (
              <div key={r.name} className="flex items-center gap-3 rounded-lg border p-2.5">
                <div className="h-7 w-7 rounded-full bg-primary/15 text-primary grid place-items-center text-[10px] font-bold">
                  {r.name.split(" ").map((s) => s[0]).join("")}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium truncate">{r.name}</div>
                  <div className="text-[10px] text-muted-foreground truncate">{r.note}</div>
                </div>
                <span className="text-[10px] rounded-full bg-muted px-2 py-0.5">{r.status}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Floating lab card */}
      <Card className="absolute -bottom-6 -left-6 hidden w-56 shadow-xl md:block animate-scale-in">
        <CardContent className="p-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-emerald-500/15 text-emerald-600 grid place-items-center">
              <FlaskConical className="h-4 w-4" />
            </div>
            <div>
              <div className="text-[10px] text-muted-foreground">Lab Result</div>
              <div className="text-sm font-semibold">Completed</div>
            </div>
          </div>
          <div className="mt-3 text-[10px] text-muted-foreground">CBC · Glucose · Lipid Panel</div>
        </CardContent>
      </Card>

      {/* Floating record card */}
      <Card className="absolute -top-6 -right-4 hidden w-52 shadow-xl md:block animate-scale-in">
        <CardContent className="p-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary/15 text-primary grid place-items-center">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <div className="text-[10px] text-muted-foreground">PDF Record</div>
              <div className="text-sm font-semibold">Generated</div>
            </div>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-muted">
            <div className="h-1.5 w-full rounded-full bg-primary" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function MiniStat({ label, value, Icon }: { label: string; value: string; Icon: any }) {
  return (
    <div className="rounded-lg border bg-card p-2.5">
      <div className="flex items-center justify-between">
        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-[10px] text-muted-foreground">{label}</span>
      </div>
      <div className="mt-1 text-lg font-bold">{value}</div>
    </div>
  );
}

/* ---------------- STATS ---------------- */
function useCounter(target: number, durationMs = 1400) {
  const [val, setVal] = useState(0);
  const ref = useRef<HTMLDivElement | null>(null);
  const started = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting && !started.current) {
            started.current = true;
            const start = performance.now();
            const tick = (now: number) => {
              const p = Math.min(1, (now - start) / durationMs);
              setVal(Math.floor(target * (0.2 + 0.8 * (1 - Math.pow(1 - p, 3)))));
              if (p < 1) requestAnimationFrame(tick);
              else setVal(target);
            };
            requestAnimationFrame(tick);
          }
        });
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [target, durationMs]);
  return { val, ref };
}

function Counter({ value, suffix = "" }: { value: number; suffix?: string }) {
  const { val, ref } = useCounter(value);
  return (
    <div ref={ref} className="text-4xl font-bold tracking-tight md:text-5xl">
      {val.toLocaleString()}
      {suffix}
    </div>
  );
}

function Stats() {
  const items = [
    { label: "Hospitals Registered", value: 120, suffix: "+", Icon: Hospital },
    { label: "Patients Managed", value: 48000, suffix: "+", Icon: Users },
    { label: "Medical Records Created", value: 156000, suffix: "+", Icon: FileText },
    { label: "Lab Tests Processed", value: 92000, suffix: "+", Icon: FlaskConical },
  ];
  return (
    <section className="border-y bg-muted/30 py-16">
      <div className="container mx-auto px-4">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {items.map((s) => (
            <Card key={s.label} className="border-0 bg-card shadow-sm">
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-primary/15 text-primary grid place-items-center">
                    <s.Icon className="h-5 w-5" />
                  </div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground">
                    {s.label}
                  </div>
                </div>
                <div className="mt-3">
                  <Counter value={s.value} suffix={s.suffix} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- FEATURES ---------------- */
function Features() {
  const items = [
    { Icon: Users, title: "Patient Management", desc: "Register and manage patient information securely across hospitals." },
    { Icon: ClipboardList, title: "Consultation Workflow", desc: "Create and manage digital consultations end-to-end." },
    { Icon: FlaskConical, title: "Laboratory Integration", desc: "Request tests and receive laboratory results digitally." },
    { Icon: FileText, title: "Medical Records", desc: "Centralized patient medical history management." },
    { Icon: FileCheck, title: "PDF Reports", desc: "Generate professional patient reports instantly." },
    { Icon: Building2, title: "Multi-Hospital Management", desc: "Manage multiple hospitals within one platform." },
  ];
  return (
    <section id="features" className="py-24">
      <div className="container mx-auto px-4">
        <SectionHeader
          eyebrow="Platform"
          title="Everything your hospital needs"
          subtitle="Purpose-built modules covering the full clinical lifecycle — from registration to final report."
        />
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((f) => (
            <Card
              key={f.title}
              className="group relative overflow-hidden border transition-all hover:-translate-y-1 hover:shadow-lg"
            >
              <CardContent className="p-6">
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <f.Icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- WORKFLOW ---------------- */
function Workflow() {
  const steps = [
    { Icon: Users, title: "Patient Registration", desc: "Capture demographics and history." },
    { Icon: ClipboardList, title: "Consultation Creation", desc: "Doctor records provisional diagnosis." },
    { Icon: FlaskConical, title: "Lab Test Request", desc: "Tests are routed to the laboratory." },
    { Icon: Activity, title: "Lab Result Upload", desc: "Technicians submit findings digitally." },
    { Icon: FileText, title: "Record Finalization", desc: "Doctor finalizes the medical record." },
    { Icon: FileCheck, title: "PDF Report", desc: "Professional patient report generated." },
  ];
  return (
    <section id="workflow" className="border-y bg-muted/30 py-24">
      <div className="container mx-auto px-4">
        <SectionHeader
          eyebrow="Workflow"
          title="Complete Digital Healthcare Workflow"
          subtitle="A connected clinical journey from patient intake to signed medical report."
        />
        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {steps.map((s, i) => (
            <div key={s.title} className="relative">
              <Card className="h-full transition-all hover:-translate-y-1 hover:shadow-lg">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="grid h-10 w-10 place-items-center rounded-full bg-primary text-primary-foreground text-sm font-bold shadow">
                      {i + 1}
                    </div>
                    <s.Icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.desc}</p>
                </CardContent>
              </Card>
              {i < steps.length - 1 && (
                <ArrowRight className="absolute right-[-22px] top-1/2 hidden h-5 w-5 -translate-y-1/2 text-muted-foreground/50 lg:block" />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- ROLES ---------------- */
function Roles() {
  const roles = [
    { Icon: ShieldCheck, title: "Super Admin", desc: "Platform administration and hospital approvals.", tone: "from-indigo-500/20 to-indigo-500/5" },
    { Icon: Building2, title: "Hospital Admin", desc: "Manage hospital staff, users, and operations.", tone: "from-emerald-500/20 to-emerald-500/5" },
    { Icon: Stethoscope, title: "Doctor", desc: "Manage consultations, diagnoses, and patient records.", tone: "from-primary/25 to-primary/5" },
    { Icon: FlaskConical, title: "Lab Technician", desc: "Process laboratory requests and upload results.", tone: "from-rose-500/20 to-rose-500/5" },
  ];
  return (
    <section className="py-24">
      <div className="container mx-auto px-4">
        <SectionHeader eyebrow="Roles" title="Built for every healthcare professional" subtitle="Each user gets a tailored workspace and permissions." />
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {roles.map((r) => (
            <Card key={r.title} className={`relative overflow-hidden border transition-all hover:-translate-y-1 hover:shadow-lg bg-gradient-to-br ${r.tone}`}>
              <CardContent className="p-6">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-background/80 text-primary shadow-sm">
                  <r.Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">{r.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{r.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- DASHBOARD SHOWCASE ---------------- */
function DashboardShowcase() {
  const tabs = [
    {
      key: "super",
      label: "Super Admin",
      Icon: ShieldCheck,
      desc: "Platform-wide oversight, hospital approvals, and audit visibility.",
    },
    {
      key: "hospital",
      label: "Hospital Admin",
      Icon: Building2,
      desc: "Staff management, patient activity, and clinical performance.",
    },
    {
      key: "doctor",
      label: "Doctor",
      Icon: Stethoscope,
      desc: "Active consultations, lab status, and ready-to-finalize records.",
    },
    {
      key: "lab",
      label: "Laboratory",
      Icon: FlaskConical,
      desc: "Pending tests, in-progress work, and completed result uploads.",
    },
  ];
  const [active, setActive] = useState("doctor");
  const current = tabs.find((t) => t.key === active)!;
  return (
    <section className="border-y bg-muted/30 py-24">
      <div className="container mx-auto px-4">
        <SectionHeader eyebrow="Product" title="One platform. Four powerful workspaces." subtitle="Every role gets a focused, modern dashboard." />
        <div className="mt-10 flex flex-wrap justify-center gap-2">
          {tabs.map((t) => {
            const isActive = active === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setActive(t.key)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all ${
                  isActive
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-background hover:bg-muted"
                }`}
              >
                <t.Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-5 items-center">
          <div className="lg:col-span-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <current.Icon className="h-3.5 w-3.5" />
              {current.label}
            </div>
            <h3 className="mt-4 text-2xl font-bold md:text-3xl">{current.label} Dashboard</h3>
            <p className="mt-3 text-muted-foreground">{current.desc}</p>
            <ul className="mt-5 space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-success" /> Real-time KPIs and activity feed
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-success" /> Quick actions and shortcuts
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-success" /> Role-based data isolation
              </li>
            </ul>
          </div>
          <div className="lg:col-span-3">
            <DashboardPreview which={active} />
          </div>
        </div>
      </div>
    </section>
  );
}

function DashboardPreview({ which }: { which: string }) {
  return (
    <Card className="overflow-hidden border shadow-xl">
      <div className="border-b bg-muted/40 px-4 py-2.5 flex items-center gap-2">
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
        </div>
        <div className="ml-3 text-xs text-muted-foreground capitalize">{which} Dashboard</div>
      </div>
      <CardContent className="p-5">
        {which === "super" && <SuperPreview />}
        {which === "hospital" && <HospitalPreview />}
        {which === "doctor" && <DoctorPreview />}
        {which === "lab" && <LabPreview />}
      </CardContent>
    </Card>
  );
}

function PreviewHero({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="rounded-xl bg-gradient-to-br from-primary to-primary/70 p-4 text-primary-foreground">
      <div className="text-xs opacity-80">Welcome</div>
      <div className="text-lg font-bold">{title}</div>
      <div className="mt-1 text-xs opacity-90">{sub}</div>
    </div>
  );
}

function PreviewStat({ label, value, Icon }: { label: string; value: string; Icon: any }) {
  return (
    <div className="rounded-lg border bg-card p-3">
      <div className="flex items-center justify-between text-muted-foreground">
        <span className="text-[10px] uppercase tracking-wider">{label}</span>
        <Icon className="h-3.5 w-3.5" />
      </div>
      <div className="mt-1 text-xl font-bold">{value}</div>
    </div>
  );
}

function SuperPreview() {
  return (
    <>
      <PreviewHero title="Platform Overview" sub="Multi-hospital oversight" />
      <div className="mt-4 grid grid-cols-4 gap-2">
        <PreviewStat label="Hospitals" value="120" Icon={Hospital} />
        <PreviewStat label="Users" value="3.2k" Icon={UserCog} />
        <PreviewStat label="Patients" value="48k" Icon={Users} />
        <PreviewStat label="Records" value="156k" Icon={FileText} />
      </div>
      <div className="mt-4 rounded-lg border p-3">
        <div className="mb-2 text-xs font-semibold">Recent Hospitals</div>
        {["St. Mary's Hospital", "City Medical Center", "Riverside Clinic"].map((h) => (
          <div key={h} className="flex items-center justify-between py-1.5 text-xs">
            <span>{h}</span>
            <span className="rounded-full bg-success/15 px-2 text-[10px] text-success">Approved</span>
          </div>
        ))}
      </div>
    </>
  );
}

function HospitalPreview() {
  return (
    <>
      <PreviewHero title="St. Mary's Hospital" sub="Manage staff and clinical activity" />
      <div className="mt-4 grid grid-cols-3 gap-2">
        <PreviewStat label="Doctors" value="42" Icon={Stethoscope} />
        <PreviewStat label="Patients" value="1.8k" Icon={Users} />
        <PreviewStat label="Records" value="6.4k" Icon={FileText} />
      </div>
      <div className="mt-4 rounded-lg border p-3">
        <div className="mb-2 text-xs font-semibold">Today's Activity</div>
        {["12 new consultations", "8 lab tests completed", "5 records finalized"].map((h) => (
          <div key={h} className="flex items-center gap-2 py-1 text-xs">
            <CheckCircle2 className="h-3 w-3 text-success" /> {h}
          </div>
        ))}
      </div>
    </>
  );
}

function DoctorPreview() {
  return (
    <>
      <PreviewHero title="Dr. Adams" sub="3 consultations awaiting lab results" />
      <div className="mt-4 grid grid-cols-4 gap-2">
        <PreviewStat label="Today" value="12" Icon={Activity} />
        <PreviewStat label="Lab" value="4" Icon={FlaskConical} />
        <PreviewStat label="Ready" value="2" Icon={CheckCircle2} />
        <PreviewStat label="Seen" value="318" Icon={Users} />
      </div>
      <div className="mt-4 space-y-2">
        {[
          { name: "Sarah Johnson", note: "Hypertension follow-up", status: "Ready" },
          { name: "Michael Chen", note: "Lab in progress", status: "Pending" },
        ].map((r) => (
          <div key={r.name} className="flex items-center gap-3 rounded-lg border p-2.5">
            <div className="h-7 w-7 rounded-full bg-primary/15 text-primary grid place-items-center text-[10px] font-bold">
              {r.name.split(" ").map((s) => s[0]).join("")}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium truncate">{r.name}</div>
              <div className="text-[10px] text-muted-foreground truncate">{r.note}</div>
            </div>
            <span className="text-[10px] rounded-full bg-muted px-2 py-0.5">{r.status}</span>
          </div>
        ))}
      </div>
    </>
  );
}

function LabPreview() {
  return (
    <>
      <PreviewHero title="Laboratory" sub="Manage incoming test requests" />
      <div className="mt-4 grid grid-cols-3 gap-2">
        <PreviewStat label="Pending" value="9" Icon={ClipboardList} />
        <PreviewStat label="In Progress" value="4" Icon={Activity} />
        <PreviewStat label="Done Today" value="17" Icon={CheckCircle2} />
      </div>
      <div className="mt-4 rounded-lg border p-3">
        <div className="mb-2 text-xs font-semibold">Recent Requests</div>
        {[
          { t: "CBC + Glucose", s: "Completed" },
          { t: "Lipid Panel", s: "In Progress" },
          { t: "Urinalysis", s: "Pending" },
        ].map((r) => (
          <div key={r.t} className="flex items-center justify-between py-1.5 text-xs">
            <span>{r.t}</span>
            <span className="rounded-full bg-muted px-2 text-[10px]">{r.s}</span>
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------------- SECURITY ---------------- */
function Security() {
  const items = [
    { Icon: UserCog, title: "Role-Based Access Control", desc: "Only authorized users can access data, scoped by role." },
    { Icon: Layers, title: "Hospital Data Isolation", desc: "Hospitals cannot access each other's records." },
    { Icon: Lock, title: "Secure Authentication", desc: "Protected login, password and session management." },
    { Icon: Eye, title: "Audit Tracking", desc: "Track healthcare activities and system events." },
  ];
  return (
    <section id="security" className="py-24">
      <div className="container mx-auto px-4">
        <SectionHeader eyebrow="Security" title="Built on healthcare-grade security" subtitle="Sensitive medical data protected at every layer." />
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {items.map((s) => (
            <Card key={s.title} className="relative overflow-hidden border transition-all hover:-translate-y-1 hover:shadow-lg">
              <CardContent className="p-6">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-success/10 text-success">
                  <s.Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{s.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- WHY CHOOSE ---------------- */
function WhyChoose() {
  const items = [
    { Icon: FileText, title: "Reduce Paper-Based Records" },
    { Icon: Zap, title: "Improve Clinical Efficiency" },
    { Icon: Layers, title: "Centralize Healthcare Information" },
    { Icon: FlaskConical, title: "Enhance Laboratory Collaboration" },
    { Icon: FileCheck, title: "Generate Reports Instantly" },
    { Icon: Building2, title: "Secure Multi-Hospital Architecture" },
  ];
  return (
    <section className="border-y bg-muted/30 py-24">
      <div className="container mx-auto px-4">
        <SectionHeader eyebrow="Why Health Nexus" title="The advantages your hospital network deserves" subtitle="Designed with real clinical workflows in mind." />
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((i) => (
            <div key={i.title} className="flex items-start gap-4 rounded-xl border bg-card p-5 transition-all hover:shadow-md">
              <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <i.Icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold">{i.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Delivered through a modern, intuitive user experience.
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- FAQ ---------------- */
function FAQ() {
  const items = [
    { q: "How does hospital registration work?", a: "Submit your hospital details and license document. A Super Admin reviews and approves the registration before staff accounts are activated." },
    { q: "Can multiple hospitals use the platform?", a: "Yes. Health Nexus is built as a multi-hospital platform with full data isolation between organizations." },
    { q: "Is patient data secure?", a: "All data is protected with role-based access control, hospital isolation, secure authentication, and audit tracking." },
    { q: "Can medical reports be exported?", a: "Yes. Doctors can generate professional PDF medical records on demand from any finalized consultation." },
    { q: "Does the system support laboratory workflows?", a: "Yes. Lab technicians receive test requests digitally, can mark progress, and upload results that flow back to the doctor." },
    { q: "Who can access patient records?", a: "Access is strictly scoped: only authorized staff at the patient's hospital, plus Super Admins for oversight." },
  ];
  return (
    <section id="faq" className="py-24">
      <div className="container mx-auto max-w-3xl px-4">
        <SectionHeader eyebrow="FAQ" title="Frequently asked questions" subtitle="Everything you need to know about Health Nexus EHR." />
        <Accordion type="single" collapsible className="mt-10 rounded-xl border bg-card px-4">
          {items.map((it, i) => (
            <AccordionItem key={i} value={`item-${i}`} className="border-b last:border-0">
              <AccordionTrigger className="text-left text-base font-medium">{it.q}</AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">{it.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}

/* ---------------- CTA ---------------- */
function CTA() {
  return (
    <section id="contact" className="py-24">
      <div className="container mx-auto px-4">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary to-primary/70 p-10 text-primary-foreground shadow-xl md:p-16">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-10 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
          <div className="relative max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight md:text-5xl">
              Ready to Digitize Your Hospital Operations?
            </h2>
            <p className="mt-4 text-base opacity-90 md:text-lg">
              Join the next generation of healthcare management with Health Nexus EHR.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register-hospital">
                <Button size="lg" variant="secondary" className="shadow-md">
                  Register Hospital <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="mailto:contact@healthnexus.app">
                <Button
                  size="lg"
                  variant="outline"
                  className="bg-white/10 border-white/30 text-primary-foreground hover:bg-white/20 hover:text-primary-foreground"
                >
                  Request Demo
                </Button>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- FOOTER ---------------- */
function Footer() {
  return (
    <footer className="border-t bg-muted/30">
      <div className="container mx-auto grid gap-10 px-4 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2 font-bold">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-primary/70 text-primary-foreground">
              <HeartPulse className="h-5 w-5" />
            </div>
            Health Nexus EHR
          </div>
          <p className="mt-3 max-w-xs text-sm text-muted-foreground">
            Multi-Hospital Electronic Health Record Platform.
          </p>
          <div className="mt-4 flex items-center gap-3 text-muted-foreground">
            <Globe className="h-4 w-4" />
            <TrendingUp className="h-4 w-4" />
            <ShieldCheck className="h-4 w-4" />
          </div>
        </div>
        <FooterCol
          title="Product"
          items={[
            { label: "Features", href: "#features" },
            { label: "Workflow", href: "#workflow" },
            { label: "Security", href: "#security" },
          ]}
        />
        <FooterCol
          title="Company"
          items={[
            { label: "About", href: "#" },
            { label: "Contact", href: "#contact" },
            { label: "Support", href: "mailto:support@healthnexus.app" },
          ]}
        />
        <div>
          <div className="text-sm font-semibold">Contact</div>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2"><Mail className="h-4 w-4" /> contact@healthnexus.app</li>
            <li className="flex items-center gap-2"><Phone className="h-4 w-4" /> +1 (555) 010-2024</li>
            <li className="flex items-center gap-2"><MapPin className="h-4 w-4" /> Global Coverage</li>
          </ul>
          <div className="mt-4 flex gap-4 text-xs text-muted-foreground">
            <a href="#" className="hover:text-foreground">Privacy Policy</a>
            <a href="#" className="hover:text-foreground">Terms of Service</a>
          </div>
        </div>
      </div>
      <div className="border-t">
        <div className="container mx-auto flex flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-muted-foreground md:flex-row">
          <span>© {new Date().getFullYear()} Health Nexus EHR. All Rights Reserved.</span>
          <span>Multi-Hospital Electronic Health Record Platform</span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, items }: { title: string; items: { label: string; href: string }[] }) {
  return (
    <div>
      <div className="text-sm font-semibold">{title}</div>
      <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
        {items.map((i) => (
          <li key={i.label}>
            <a href={i.href} className="hover:text-foreground transition-colors">
              {i.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------------- SHARED ---------------- */
function SectionHeader({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <div className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
        <Sparkles className="h-3.5 w-3.5 text-primary" />
        {eyebrow}
      </div>
      <h2 className="mt-4 text-3xl font-bold tracking-tight md:text-4xl">{title}</h2>
      <p className="mt-3 text-muted-foreground">{subtitle}</p>
    </div>
  );
}
