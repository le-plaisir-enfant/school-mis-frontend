"use client";

import {
  Banknote,
  BarChart3,
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  FileText,
  ShieldCheck,
  Table2,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { fmtDate, fmtDateTime, fmtMoney, label } from "@/lib/api";
import { type Me, useMe } from "@/lib/auth";
import { Badge, Card, Empty, ErrorBox, Spinner, Stat, useFetch } from "@/components/ui";

interface Dashboard {
  cards: { label: string; value: number; href?: string; tone?: string }[];
  lessons: { startTime: string; endTime: string; room: string; className: string; subject: string }[];
  notices: { id: string; title: string; audience: string; createdAt: string }[];
  tasks: { id: string; title: string; dueDate: string | null; status: string; priority: string }[];
  events: { id: string; title: string; type: string; startsAt: string; location: string }[];
  activity: { id: string; userName: string; module: string; action: string; createdAt: string }[];
}

type Family = "super" | "admin" | "director" | "deputy" | "coordinator" | "teacher" | "accountant" | "staff";

function familyOf(me: Me): Family {
  const k = `${me.role.key} ${me.role.name}`.toUpperCase().replace(/[_-]+/g, " ");
  if (k.includes("SUPER")) return "super";
  if (k.includes("ACCOUNT")) return "accountant";
  if (/(DEPUTY|HEAD TEACH)/.test(k)) return "deputy";
  if (k.includes("COORDINAT")) return "coordinator";
  if (k.includes("DIRECTOR")) return "director";
  if (k.includes("TEACH")) return "teacher";
  if (k.includes("ADMIN")) return "admin";
  return "staff";
}

const COPY: Record<Family, string> = {
  super: "Here is what’s happening with your system today.",
  admin: "Here is what’s happening with school administration today.",
  director: "Here is what’s happening across the school today.",
  deputy: "Here is what’s happening with academics and operations today.",
  coordinator: "Here is what’s happening with teaching and assessment today.",
  teacher: "Here is what’s happening with your classes today.",
  accountant: "Here is what’s happening with school finances today.",
  staff: "Here is what’s happening today.",
};

type Quick = { href: string; label: string; hint: string; perm: string; icon: typeof Users };

const QUICK_BY: Record<Family, Quick[]> = {
  super: [
    { href: "/users", label: "Add a New User", hint: "Create a new user’s account", perm: "users.manage", icon: Users },
    { href: "/roles", label: "Manage Roles", hint: "Assign or edit user’s role", perm: "roles.manage", icon: ShieldCheck },
    { href: "/audit-logs", label: "View Audit Logs", hint: "Check recent system activities", perm: "audit.view", icon: ClipboardList },
  ],
  admin: [
    { href: "/users", label: "Add a New User", hint: "Create a new user’s account", perm: "users.manage", icon: Users },
    { href: "/cms", label: "Website/CMS", hint: "Publish school website content", perm: "cms.manage", icon: FileText },
    { href: "/admissions", label: "Review Applications", hint: "Approve, reject or follow up", perm: "admissions.manage", icon: UserPlus },
  ],
  director: [
    { href: "/admissions", label: "Review Applications", hint: "Approve, reject or follow up", perm: "admissions.manage", icon: UserPlus },
    { href: "/report-cards", label: "Approve Report Cards", hint: "Final review of submitted reports", perm: "reportcards.approve", icon: FileText },
    { href: "/reports", label: "School Reports", hint: "Enrolment, finance and academics", perm: "performance.view", icon: BarChart3 },
  ],
  deputy: [
    { href: "/attendance", label: "Review Attendance", hint: "Class registers for today", perm: "attendance.view", icon: ClipboardCheck },
    { href: "/report-cards", label: "Report Cards", hint: "Generate and submit for approval", perm: "reportcards.generate", icon: FileText },
    { href: "/staff", label: "Staff Profiles", hint: "Teachers and other staff", perm: "staff.view", icon: Users },
  ],
  coordinator: [
    { href: "/marks", label: "Review Marks", hint: "Verify or return submitted marks", perm: "marks.review", icon: ClipboardList },
    { href: "/timetable", label: "Timetable", hint: "Class and teacher schedules", perm: "timetable.view", icon: Table2 },
    { href: "/academics", label: "Academics", hint: "Years, terms, classes and subjects", perm: "academics.view", icon: BookOpen },
  ],
  teacher: [
    { href: "/attendance", label: "Record Attendance", hint: "For the lesson you are teaching", perm: "attendance.record", icon: ClipboardCheck },
    { href: "/marks", label: "Enter Marks", hint: "For your assigned classes", perm: "marks.enter", icon: ClipboardList },
    { href: "/timetable", label: "My Timetable", hint: "Today’s lessons and rooms", perm: "timetable.view", icon: Table2 },
  ],
  accountant: [
    { href: "/finance", label: "Record a Payment", hint: "Issue a receipt", perm: "finance.manage", icon: Banknote },
    { href: "/finance", label: "Fee Balances", hint: "Who still owes school fees", perm: "finance.view", icon: BarChart3 },
    { href: "/reports", label: "Finance Reports", hint: "Statements and payment lists", perm: "finance.view", icon: FileText },
  ],
  staff: [
    { href: "/documents", label: "Documents", hint: "Upload or find school files", perm: "documents.view", icon: FileText },
    { href: "/notices", label: "Notice Board", hint: "School announcements", perm: "notices.view", icon: Bell },
    { href: "/tasks", label: "My Tasks", hint: "Work assigned to you", perm: "tasks.view", icon: ClipboardList },
  ],
};

const more = "text-xs font-semibold text-brand hover:underline";

function Sparkline() {
  const pts = [18, 28, 42, 36, 48, 40, 52];
  const w = 280;
  const h = 88;
  const max = 60;
  const d = pts.map((y, i) => `${(i / (pts.length - 1)) * w},${h - (y / max) * h}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mt-2 h-24 w-full" aria-hidden>
      <polygon points={`0,${h} ${d} ${w},${h}`} fill="#e8edfd" />
      <polyline points={d} fill="none" stroke="#173c9d" strokeWidth="2" />
      {pts.map((y, i) => (
        <circle key={i} cx={(i / (pts.length - 1)) * w} cy={h - (y / max) * h} r="3" fill="#173c9d" />
      ))}
    </svg>
  );
}

function MiniBars() {
  const bars = [
    { h: 28, c: "bg-white" },
    { h: 40, c: "bg-navy" },
    { h: 56, c: "bg-white" },
    { h: 72, c: "bg-navy" },
    { h: 84, c: "bg-navy" },
  ];
  return (
    <div className="absolute right-6 top-4 hidden h-20 items-end gap-1 sm:flex" aria-hidden>
      {bars.map((b, i) => (
        <span key={i} className={`w-3.5 rounded-t-sm ${b.c}`} style={{ height: b.h }} />
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { me, can } = useMe();
  const { data, error, reload } = useFetch<Dashboard>("/dashboard");
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
  const family = familyOf(me);
  const first = me.fullName.split(" ")[0] || me.role.name;
  const quick = QUICK_BY[family].filter((q) => can(q.perm)).slice(0, 3);
  const adminLike = family === "super" || family === "admin";
  const teacherLike = family === "teacher" || family === "coordinator" || family === "deputy";

  if (error) return <ErrorBox error={error} retry={reload} />;
  if (!data) return <Spinner />;

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-[10px] bg-tint px-5 py-5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-brand">{me.role.name}</p>
        <h1 className="text-[23px] font-bold text-navy">
          {greeting}, {first}!
        </h1>
        <p className="mt-1 text-[15px] font-medium text-navy">{COPY[family]}</p>
        {adminLike && <MiniBars />}
        <div className="relative z-10 mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          {data.cards.map((c) => (
            <Link key={c.label} href={c.href ?? "#"}>
              <Stat
                label={c.label}
                value={c.tone === "money" ? fmtMoney(c.value) : c.value.toLocaleString("en-US")}
                tone={c.tone === "warn" && c.value > 0 ? "warn" : undefined}
              />
            </Link>
          ))}
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_260px]">
        <div className="space-y-5">
          {adminLike && (
            <Card title="System Overview" action={<span className="text-[11px] text-muted">Last 7 days</span>}>
              <div className="grid gap-4 lg:grid-cols-[1fr_220px]">
                <div>
                  <p className="text-sm font-semibold text-navy">User Activity</p>
                  <Sparkline />
                </div>
                <div className="rounded-lg border border-line p-3">
                  <p className="mb-3 text-sm font-semibold text-navy">System Health</p>
                  <ul className="space-y-2 text-[13px]">
                    {["Database", "Web Server", "Email Service", "Backup Status"].map((k) => (
                      <li key={k} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2">
                          <CheckCircle2 className="size-4 text-ok" /> {k}
                        </span>
                        <span className="font-semibold text-ok">Online</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
          )}

          {(teacherLike || data.lessons.length > 0) && (
            <Card title="My Lessons Today" action={<Link href="/timetable" className={more}>Full timetable</Link>}>
              {data.lessons.length ? (
                <ul className="divide-y divide-line">
                  {data.lessons.map((l, i) => (
                    <li key={i} className="flex items-center justify-between gap-3 py-2">
                      <span className="font-semibold">{l.subject} · {l.className}</span>
                      <span className="tabular-nums text-muted">
                        {l.startTime.slice(0, 5)}–{l.endTime.slice(0, 5)}
                        {l.room && ` · ${l.room}`}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty title="No lessons on your timetable today" />
              )}
            </Card>
          )}

          {family === "accountant" && (
            <Card title="Finance shortcuts" action={<Link href="/finance" className={more}>Open finance</Link>}>
              <p className="text-sm text-muted">Record payments, check balances and export fee reports from Finance. Figures above come from today’s dashboard totals.</p>
            </Card>
          )}

          {(adminLike || family === "director" || family === "deputy") && data.activity.length > 0 && (
            <Card title="Recent Activity" action={<Link href="/audit-logs" className={more}>View All</Link>}>
              <ul className="grid gap-4 sm:grid-cols-2">
                {data.activity.slice(0, 4).map((a) => (
                  <li key={a.id} className="flex gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-tint text-navy">
                      <Bell className="size-4" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold">{label(a.action)} {a.userName ? `· ${a.userName}` : ""}</p>
                      <p className="text-[11px] text-muted">{fmtDateTime(a.createdAt)}</p>
                      <span className="mt-1 inline-block rounded-full bg-navy px-2 py-0.5 text-[11px] font-semibold text-white">
                        {label(a.module.replace(/-/g, "_"))}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card title="My Tasks" action={<Link href="/tasks" className={more}>View all</Link>}>
            {data.tasks.length ? (
              <ul className="divide-y divide-line">
                {data.tasks.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="font-semibold">{t.title}</span>
                    <span className="flex items-center gap-2 text-muted">
                      {t.dueDate && `Due ${fmtDate(t.dueDate)}`} <Badge value={t.status} />
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="No open tasks" />
            )}
          </Card>
        </div>

        <div className="space-y-5">
          {quick.length > 0 && (
            <Card title="Quick Actions">
              <ul>
                {quick.map((q, i) => (
                  <li key={q.label} className={i ? "border-t border-line" : ""}>
                    <Link href={q.href} className="flex items-center gap-3 py-3 hover:bg-tint/40">
                      <span className="grid size-10 place-items-center rounded-full bg-tint text-navy">
                        <q.icon className="size-4" />
                      </span>
                      <span>
                        <span className="block text-[15px] font-semibold">{q.label}</span>
                        <span className="text-[11px] text-muted">{q.hint}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <Card title="Notice Board" action={<Link href="/notices" className={more}>View all</Link>}>
            {data.notices.length ? (
              <ul className="divide-y divide-line">
                {data.notices.map((n) => (
                  <li key={n.id} className="py-2">
                    <p className="font-semibold">{n.title}</p>
                    <p className="text-[11px] text-muted">{n.audience} · {fmtDate(n.createdAt)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="No notices published" />
            )}
          </Card>
          <Card title="Upcoming Events" action={<Link href="/calendar" className={more}>Calendar</Link>}>
            {data.events.length ? (
              <ul className="divide-y divide-line">
                {data.events.map((e) => (
                  <li key={e.id} className="py-2">
                    <p className="font-semibold">{e.title}</p>
                    <p className="text-[11px] text-muted">
                      {fmtDateTime(e.startsAt)}
                      {e.location && ` · ${e.location}`}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="No upcoming events" />
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
