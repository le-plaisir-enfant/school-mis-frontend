"use client";

import {
  Banknote,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FileBarChart,
  FileText,
  FolderOpen,
  Globe,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  LogOut,
  type LucideIcon,
  Megaphone,
  Menu,
  MessageSquare,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Table2,
  UserCheck,
  UserPlus,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, Suspense, useEffect, useState } from "react";
import { api, fmtDateTime } from "@/lib/api";
import { AuthContext, type Me } from "@/lib/auth";
import { ErrorBox, FeedbackProvider, Spinner, cx } from "./ui";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  perms?: string[];
}

const NAV: { heading?: string; items: NavItem[] }[] = [
  { items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }] },
  {
    heading: "Administration",
    items: [
      { href: "/users", label: "User Management", icon: Users, perms: ["users.view"] },
      { href: "/roles", label: "Roles & Permissions", icon: ShieldCheck, perms: ["roles.view"] },
      { href: "/settings", label: "System Settings", icon: Settings },
      { href: "/audit-logs", label: "Audit Logs", icon: ScrollText, perms: ["audit.view"] },
      { href: "/cms", label: "Website/CMS", icon: Globe, perms: ["cms.manage"] },
      { href: "/reports", label: "Reports", icon: FileBarChart, perms: ["performance.view", "students.view", "finance.view", "audit.view"] },
    ],
  },
  {
    heading: "Students",
    items: [
      { href: "/students", label: "Students", icon: GraduationCap, perms: ["students.view"] },
      { href: "/admissions", label: "Admissions", icon: UserPlus, perms: ["admissions.view"] },
      { href: "/attendance", label: "Attendance", icon: ClipboardCheck, perms: ["attendance.record", "attendance.view"] },
    ],
  },
  {
    heading: "Academics",
    items: [
      { href: "/academics", label: "Academics", icon: BookOpen, perms: ["academics.view"] },
      { href: "/timetable", label: "Timetable", icon: Table2, perms: ["timetable.view"] },
      { href: "/marks", label: "Marks", icon: ClipboardList, perms: ["marks.enter", "marks.review", "reportcards.approve"] },
      { href: "/report-cards", label: "Report Cards", icon: FileText, perms: ["reportcards.view", "reportcards.generate", "reportcards.approve"] },
      { href: "/performance", label: "Performance", icon: BarChart3, perms: ["performance.view"] },
    ],
  },
  {
    heading: "Staff & Finance",
    items: [
      { href: "/staff", label: "Staff Profiles", icon: UsersRound, perms: ["staff.view"] },
      { href: "/teacher-attendance", label: "Teacher Attendance", icon: UserCheck, perms: ["teacher_attendance.view", "teacher_attendance.manage"] },
      { href: "/finance", label: "Finance", icon: Banknote, perms: ["finance.view"] },
      { href: "/documents", label: "Documents", icon: FolderOpen, perms: ["documents.view"] },
    ],
  },
  {
    heading: "Communication",
    items: [
      { href: "/messages", label: "Parent Messages", icon: MessageSquare, perms: ["messages.view", "messages.send"] },
      { href: "/notices", label: "Notice Board", icon: Megaphone, perms: ["notices.view"] },
      { href: "/tasks", label: "Tasks", icon: ListChecks, perms: ["tasks.view"] },
      { href: "/calendar", label: "Calendar", icon: CalendarDays, perms: ["calendar.view"] },
    ],
  },
  { items: [{ href: "/assistant", label: "AI Assistant", icon: Bot }] },
];

const SEARCH_HINT: Record<string, string> = {
  "/users": "Search users by name, email, phone or username…",
  "/students": "Search students by name or registration number…",
  "/reports": "Search reports…",
};

const EMPTY_ME: Me = {
  id: "",
  fullName: "",
  username: "",
  email: "",
  role: { key: "", name: "", scope: null },
  permissions: [],
};

export function Shell({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me>(EMPTY_ME);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [notes, setNotes] = useState<{ id: string; title: string; detail: string; at: string }[] | null>(null);
  const [bell, setBell] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    try {
      const cached = sessionStorage.getItem("mis-me");
      if (cached) setMe(JSON.parse(cached) as Me);
    } catch {
      /* ignore */
    }
    api<Me>("/auth/me")
      .then((user) => {
        setMe(user);
        sessionStorage.setItem("mis-me", JSON.stringify(user));
      })
      .catch((e) => {
        sessionStorage.removeItem("mis-me");
        if (e.status === 401) router.replace("/login");
        else setError(e.message);
      });
  }, [router]);

  const can = (item: NavItem) => !item.perms || item.perms.some((p) => me.permissions.includes(p));
  const current = NAV.flatMap((g) => g.items).find((i) => pathname === i.href || pathname.startsWith(`${i.href}/`));

  async function logout() {
    await api("/auth/logout", { method: "POST" }).catch(() => undefined);
    window.location.href = "/login";
  }

  function search(e: FormEvent) {
    e.preventDefault();
    const term = q.trim();
    if (!term) return;
    if (pathname.startsWith("/users")) router.push(`/users?q=${encodeURIComponent(term)}`);
    else if (pathname.startsWith("/reports")) router.push(`/reports?q=${encodeURIComponent(term)}`);
    else router.push(`/students?q=${encodeURIComponent(term)}`);
  }

  async function openBell() {
    setBell((v) => !v);
    if (notes) return;
    try {
      const data = await api<{ items: { id: string; userName: string; module: string; action: string; createdAt: string }[] }>("/audit-logs?limit=8");
      setNotes(
        data.items.map((a) => ({
          id: a.id,
          title: a.module.replace(/-/g, " "),
          detail: `${a.userName || "System"} · ${a.action.toLowerCase()}`,
          at: fmtDateTime(a.createdAt),
        })),
      );
    } catch {
      setNotes([]);
    }
  }

  const initials = me.fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  return (
    <AuthContext.Provider value={me}>
      <FeedbackProvider>
        <div className="min-h-screen bg-white lg:pl-[280px] print:pl-0!">
          {open && <div className="fixed inset-0 z-30 bg-navy/50 lg:hidden" onClick={() => setOpen(false)} />}
          <aside className={cx("no-print fixed inset-y-0 left-0 z-40 flex w-[280px] flex-col bg-navy text-white transition-transform lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
            <div className="flex flex-col items-center px-6 pb-5 pt-7 text-center">
              <img src="/brand/school-logo.png" alt="École Le Plaisir D’enfant" className="size-[80px] rounded-full bg-white object-contain p-1" />
              <p className="mt-3 text-[17px] font-bold leading-tight">Ecolé Le Plaisir D’enfant</p>
              <button className="absolute right-3 top-3 rounded p-1 hover:bg-white/10 lg:hidden" aria-label="Close menu" onClick={() => setOpen(false)}>
                <X className="size-5" />
              </button>
            </div>
            <div className="mx-10 border-t border-white/70" />
            <nav className="flex-1 overflow-y-auto px-5 py-5" aria-label="Main">
              {NAV.map((group, gi) => {
                const items = group.items.filter(can);
                if (!items.length) return null;
                return (
                  <div key={gi} className="mb-4">
                    {items.map((item) => {
                      const active = current?.href === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setOpen(false)}
                          className={cx(
                            "mb-1 flex items-center gap-3 rounded-[6px] px-3 py-2 text-[17px] font-semibold",
                            active ? "bg-white text-navy" : "text-white hover:bg-white/10",
                          )}
                        >
                          <item.icon className="size-[18px] shrink-0" />
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                );
              })}
            </nav>
            <div className="mx-10 border-t border-white/70" />
            <button onClick={logout} className="m-4 flex items-center gap-3 rounded-md px-3 py-2 text-[17px] font-semibold text-white hover:bg-white/10">
              <LogOut className="size-[18px]" /> Logout
            </button>
          </aside>

          <header className="no-print sticky top-0 z-20 flex h-[72px] items-center gap-3 bg-white px-4 sm:px-6">
            <button className="rounded p-1.5 text-navy hover:bg-tint lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>
              <Menu className="size-5" />
            </button>
            <form onSubmit={search} className="relative max-w-md flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <input
                aria-label="Search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={SEARCH_HINT[current?.href ?? ""] ?? "Search users, records, or module…"}
                className="h-10 w-full rounded-md bg-tint px-9 text-[13px] text-navy placeholder:text-muted/80 focus:outline-none focus:ring-2 focus:ring-brand/25"
              />
            </form>
            <div className="relative ml-auto">
              <button type="button" aria-label="Notifications" onClick={openBell} className="relative grid size-10 place-items-center rounded-full hover:bg-tint">
                <Bell className="size-5 text-navy" />
                <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-danger" />
              </button>
              {bell && (
                <div className="absolute right-0 top-12 z-30 w-80 rounded-lg border border-line bg-white p-3 shadow-xl">
                  <p className="mb-2 text-sm font-bold text-navy">Notifications</p>
                  {notes === null ? (
                    <Spinner text="Loading…" />
                  ) : notes.length ? (
                    <ul className="max-h-80 space-y-2 overflow-y-auto text-[12px]">
                      {notes.map((n) => (
                        <li key={n.id} className="rounded-md bg-tint/70 px-2 py-1.5">
                          <p className="font-semibold capitalize text-navy">{n.title}</p>
                          <p className="text-muted">{n.detail}</p>
                          <p className="text-[11px] text-muted">{n.at}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="py-4 text-center text-muted">No notifications</p>
                  )}
                </div>
              )}
            </div>
            <Link href="/settings" className="flex items-center gap-2 rounded-md px-1 py-1 hover:bg-tint" title="Account settings">
              <span className="grid size-10 place-items-center rounded-full bg-navy text-xs font-bold text-white">{initials}</span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-[15px] font-bold text-navy">{me.fullName}</span>
                <span className="block text-xs font-semibold text-muted">{me.role.name}</span>
              </span>
            </Link>
          </header>

          <main className="min-h-[calc(100vh-7.5rem)] px-4 pb-6 sm:px-6">
            {error ? <ErrorBox error={error} retry={() => window.location.reload()} /> : children}
          </main>
          <footer className="no-print flex h-12 items-center justify-center gap-3 border-t border-line text-xs font-semibold text-muted">
            <span>2026 Le Plaisir d’enfant</span>
            <span className="h-3 w-px bg-muted/50" />
            <span>MIS v1.0</span>
          </footer>
        </div>
      </FeedbackProvider>
    </AuthContext.Provider>
  );
}
