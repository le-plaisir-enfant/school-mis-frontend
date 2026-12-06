"use client";

import {
  Banknote,
  BarChart3,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FileText,
  FolderOpen,
  Globe,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  LogOut,
  type LucideIcon,
  Megaphone,
  Menu,
  MessageSquare,
  ScrollText,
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
import { type ReactNode, Suspense, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { AuthContext, type Me } from "@/lib/auth";
import { ErrorBox, FeedbackProvider, Spinner, cx } from "./ui";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shown when the user has any of these permissions. Empty = everyone. */
  perms?: string[];
}

const NAV: { heading?: string; items: NavItem[] }[] = [
  { items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }] },
  {
    heading: "Administration",
    items: [
      { href: "/users", label: "User Management", icon: Users, perms: ["users.view"] },
      { href: "/roles", label: "Roles & Permissions", icon: ShieldCheck, perms: ["roles.view"] },
      { href: "/audit-logs", label: "Audit Logs", icon: ScrollText, perms: ["audit.view"] },
      { href: "/cms", label: "Website/CMS", icon: Globe, perms: ["cms.manage"] },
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
  { heading: "Account", items: [{ href: "/settings", label: "Settings", icon: Settings }] },
];

export function Shell({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    api<Me>("/auth/me")
      .then(setMe)
      .catch((e) => (e.status === 401 ? router.replace("/login") : setError(e.message)));
  }, [router]);

  if (error) return <div className="mx-auto max-w-md p-10"><ErrorBox error={error} retry={() => window.location.reload()} /></div>;
  if (!me) return <div className="grid min-h-screen place-items-center"><Spinner text="Opening the MIS…" /></div>;

  const can = (item: NavItem) => !item.perms || item.perms.some((p) => me.permissions.includes(p));
  const current = NAV.flatMap((g) => g.items).find((i) => pathname === i.href || pathname.startsWith(`${i.href}/`));

  async function logout() {
    await api("/auth/logout", { method: "POST" }).catch(() => undefined);
    window.location.href = "/login";
  }

  return (
    <AuthContext.Provider value={me}>
      <FeedbackProvider>
        <div className="min-h-screen lg:pl-64">
          {open && <div className="fixed inset-0 z-30 bg-navy/50 lg:hidden" onClick={() => setOpen(false)} />}
          <aside className={cx("no-print fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy text-white transition-transform lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
            <div className="flex flex-col items-center px-5 pb-4 pt-6 text-center">
              <div className="grid size-14 place-items-center rounded-full bg-white text-lg font-bold text-navy">LP</div>
              <p className="mt-2 text-[15px] font-bold leading-tight">École Le Plaisir D’enfant</p>
              <button className="absolute right-3 top-3 rounded p-1 hover:bg-white/10 lg:hidden" aria-label="Close menu" onClick={() => setOpen(false)}>
                <X className="size-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto border-y border-white/25 px-3 py-3" aria-label="Main">
              {NAV.map((group, gi) => {
                const items = group.items.filter(can);
                if (!items.length) return null;
                return (
                  <div key={gi} className="mb-3">
                    {group.heading && <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-white/50">{group.heading}</p>}
                    {items.map((item) => {
                      const active = current?.href === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setOpen(false)}
                          className={cx("flex items-center gap-3 rounded-md px-3 py-2 text-sm font-semibold", active ? "bg-white text-navy" : "text-white/90 hover:bg-white/10")}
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
            <button onClick={logout} className="m-3 flex items-center gap-3 rounded-md px-3 py-2 text-sm font-semibold text-white/90 hover:bg-white/10">
              <LogOut className="size-[18px]" /> Logout
            </button>
          </aside>

          <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white px-4 sm:px-6">
            <button className="rounded p-1.5 text-navy hover:bg-tint lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>
              <Menu className="size-5" />
            </button>
            <p className="flex-1 truncate text-[15px] font-bold text-navy">{current?.label ?? "MIS"}</p>
            <Link href="/settings" className="flex items-center gap-2 rounded-md px-2 py-1 hover:bg-tint" title="Account settings">
              <span className="grid size-9 place-items-center rounded-full bg-tint text-navy">
                <KeyRound className="size-4" />
              </span>
              <span className="hidden text-right leading-tight sm:block">
                <span className="block text-[15px] font-bold">{me.fullName}</span>
                <span className="block text-xs font-semibold text-muted">{me.role.name}</span>
              </span>
            </Link>
          </header>

          <main className="min-h-[calc(100vh-7rem)] p-4 sm:p-6">
            <Suspense fallback={<Spinner />}>{children}</Suspense>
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
