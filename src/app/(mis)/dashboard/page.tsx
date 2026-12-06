"use client";

import Link from "next/link";
import { fmtDate, fmtDateTime, fmtMoney, label } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { Badge, Card, Empty, ErrorBox, Spinner, useFetch } from "@/components/ui";

interface Dashboard {
  cards: { label: string; value: number; href?: string; tone?: string }[];
  lessons: { startTime: string; endTime: string; room: string; className: string; subject: string }[];
  notices: { id: string; title: string; audience: string; createdAt: string }[];
  tasks: { id: string; title: string; dueDate: string | null; status: string; priority: string }[];
  events: { id: string; title: string; type: string; startsAt: string; location: string }[];
  activity: { id: string; userName: string; module: string; action: string; createdAt: string }[];
}

const QUICK: { href: string; label: string; hint: string; perm: string }[] = [
  { href: "/users", label: "Add a New User", hint: "Create a new user’s account", perm: "users.manage" },
  { href: "/roles", label: "Manage Roles", hint: "Assign or edit user’s role", perm: "roles.manage" },
  { href: "/audit-logs", label: "View Audit Logs", hint: "Check recent system activities", perm: "audit.view" },
  { href: "/students", label: "Register a Student", hint: "Add a new student record", perm: "students.manage" },
  { href: "/admissions", label: "Review Applications", hint: "Approve, reject or follow up", perm: "admissions.manage" },
  { href: "/marks", label: "Enter Marks", hint: "For your assigned classes", perm: "marks.enter" },
  { href: "/attendance", label: "Record Attendance", hint: "For the lesson you are teaching", perm: "attendance.record" },
  { href: "/marks", label: "Review Marks", hint: "Verify or return submitted marks", perm: "marks.review" },
  { href: "/report-cards", label: "Report Cards", hint: "Generate and submit for approval", perm: "reportcards.generate" },
  { href: "/report-cards", label: "Approve Report Cards", hint: "Final review of submitted reports", perm: "reportcards.approve" },
  { href: "/finance", label: "Record a Payment", hint: "Issue a receipt", perm: "finance.manage" },
];

const more = "text-xs font-semibold text-brand hover:underline";

export default function DashboardPage() {
  const { me, can } = useMe();
  const { data, error, reload } = useFetch<Dashboard>("/dashboard");
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
  const quick = QUICK.filter((q) => can(q.perm)).slice(0, 4);

  if (error) return <ErrorBox error={error} retry={reload} />;
  if (!data) return <Spinner />;

  return (
    <div className="space-y-5">
      <div className="rounded-lg bg-tint px-5 py-4">
        <h1 className="text-[23px] font-bold text-navy">
          {greeting}, {me.fullName.split(" ")[0]}!
        </h1>
        <p className="mt-1 text-[15px] font-medium text-navy">Here is what’s happening today · {me.role.name}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {data.cards.map((c) => (
          <Link key={c.label} href={c.href ?? "#"} className="rounded-[10px] bg-tint px-4 py-3 transition-colors hover:bg-[#dbe3fb]">
            <p className="text-sm font-semibold text-navy">{c.label}</p>
            <p className={`mt-1.5 text-[25px] font-bold ${c.tone === "warn" && c.value > 0 ? "text-warn" : "text-black"}`}>
              {c.tone === "money" ? fmtMoney(c.value) : c.value.toLocaleString("en-US")}
            </p>
          </Link>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          {data.lessons.length > 0 && (
            <Card title="My Lessons Today" action={<Link href="/timetable" className={more}>Full timetable</Link>}>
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
          {data.activity.length > 0 && (
            <Card title="Recent Activity" action={<Link href="/audit-logs" className={more}>View all</Link>}>
              <ul className="divide-y divide-line">
                {data.activity.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3 py-2">
                    <span>
                      <span className="font-semibold">{a.userName || "System"}</span> · {label(a.action)} in {label(a.module.replace(/-/g, "_"))}
                    </span>
                    <span className="whitespace-nowrap text-xs text-muted">{fmtDateTime(a.createdAt)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
        <div className="space-y-5">
          {quick.length > 0 && (
            <Card title="Quick Actions">
              <ul className="divide-y divide-line">
                {quick.map((q) => (
                  <li key={q.label}>
                    <Link href={q.href} className="block rounded py-2.5 hover:bg-tint/50">
                      <span className="block text-[15px] font-semibold">{q.label}</span>
                      <span className="text-[11px] text-muted">{q.hint}</span>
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
