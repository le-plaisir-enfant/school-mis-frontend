"use client";

import {
  Bell,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Download,
  FileBarChart,
  FileText,
  FolderOpen,
  GraduationCap,
  type LucideIcon,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { download } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { Button, Card, PageHeader, Pagination, Stat, useFeedback } from "@/components/ui";

const REPORTS: {
  name: string;
  module: string;
  type: "PDF" | "Excel";
  details: string;
  href: string;
  export?: string;
  file?: string;
  perm: string;
  icon: LucideIcon;
  tone: string;
}[] = [
  { name: "Student List Report", module: "Student Records", type: "PDF", details: "List of all registered students with their details", href: "/students", export: "/students/export", file: "students.csv", perm: "students.view", icon: GraduationCap, tone: "text-brand" },
  { name: "Attendance Report", module: "Attendance", type: "Excel", details: "Student’s attendance summary by class and date range", href: "/attendance", perm: "attendance.view", icon: ClipboardCheck, tone: "text-warn" },
  { name: "Academic Performance", module: "Assessment & Marks", type: "PDF", details: "Marks and performance analysis by class and term", href: "/performance", perm: "performance.view", icon: BookOpen, tone: "text-[#7c3aed]" },
  { name: "Fees Statement", module: "Fees & Billing", type: "PDF", details: "Student fee balance and payment history", href: "/finance", perm: "finance.view", icon: Wallet, tone: "text-ok" },
  { name: "Payment Report", module: "Payment & Receipt", type: "Excel", details: "All payments and receipts within selected period", href: "/finance", export: "/finance/balances/export", file: "student-balances.csv", perm: "finance.view", icon: FileText, tone: "text-danger" },
  { name: "Financial Summary", module: "Financial Report", type: "PDF", details: "Income, expenses and financial overview", href: "/finance", perm: "finance.view", icon: Wallet, tone: "text-navy" },
  { name: "Class Schedule", module: "Timetable", type: "PDF", details: "Class timetable for all classes and teachers", href: "/timetable", perm: "timetable.view", icon: CalendarDays, tone: "text-brand" },
  { name: "Notice Board Report", module: "Notice Board", type: "PDF", details: "List of published notices and announcements", href: "/notices", perm: "notices.view", icon: Bell, tone: "text-danger" },
  { name: "Document Inventory", module: "Documents", type: "Excel", details: "List of uploaded documents and their status", href: "/documents", perm: "documents.view", icon: FolderOpen, tone: "text-muted" },
];

export default function ReportsPage() {
  const { can } = useMe();
  const { toast } = useFeedback();
  const [q, setQ] = useState("");
  const [module, setModule] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const limit = 9;

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return REPORTS.filter((r) => can(r.perm))
      .filter((r) => !needle || `${r.name} ${r.module} ${r.details}`.toLowerCase().includes(needle))
      .filter((r) => !module || r.module === module)
      .filter((r) => !type || r.type === type);
  }, [can, module, q, type]);

  const slice = visible.slice((page - 1) * limit, page * limit);
  const modules = [...new Set(REPORTS.filter((r) => can(r.perm)).map((r) => r.module))];

  async function generate(r: (typeof REPORTS)[number]) {
    if (r.export && r.file) {
      try {
        await download(r.export, r.file);
        toast(`${r.name} downloaded`);
      } catch (e) {
        toast((e as Error).message, true);
      }
      return;
    }
    toast("Open the module to view or export this report");
  }

  return (
    <>
      <PageHeader title="Reports" subtitle="Generate and view various system reports for better decision making" />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat icon={<FileBarChart className="size-4" />} label="Total Reports" value={visible.length} />
        <Stat icon={<FileText className="size-4" />} label="Modules" value={modules.length} />
        <Stat icon={<Download className="size-4" />} label="Exportable" value={REPORTS.filter((r) => r.export && can(r.perm)).length} />
        <Stat icon={<CalendarDays className="size-4" />} label="On this page" value={slice.length} />
      </div>
      <Card>
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <label className="text-xs font-semibold text-navy">
            Search
            <input className="mt-1 h-9 w-56 rounded-md bg-tint px-3 text-[13px] focus:outline-none focus:ring-2 focus:ring-brand/25" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search reports…" />
          </label>
          <label className="text-xs font-semibold text-navy">
            Module
            <select className="mt-1 block h-9 rounded-md bg-tint px-3 text-[13px]" value={module} onChange={(e) => { setModule(e.target.value); setPage(1); }}>
              <option value="">All Modules</option>
              {modules.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-navy">
            Report Type
            <select className="mt-1 block h-9 rounded-md bg-tint px-3 text-[13px]" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
              <option value="">All Types</option>
              <option>PDF</option>
              <option>Excel</option>
            </select>
          </label>
          <Button small variant="outline" onClick={() => { setQ(""); setModule(""); setType(""); setPage(1); }}>
            Reset
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="bg-tint text-xs text-navy">
                {["Report Name", "Module", "Type", "Details", "Action"].map((h) => (
                  <th key={h} className="px-3 py-2.5 font-semibold first:rounded-l-md last:rounded-r-md">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {slice.map((r) => (
                <tr key={r.name} className="border-b border-line last:border-0">
                  <td className="px-3 py-3">
                    <span className="flex items-center gap-2 font-semibold">
                      <r.icon className="size-4 text-navy" /> {r.name}
                    </span>
                  </td>
                  <td className={`px-3 py-3 text-xs font-semibold ${r.tone}`}>{r.module}</td>
                  <td className="px-3 py-3">
                    <span className={r.type === "PDF" ? "rounded-full bg-danger/10 px-2 py-0.5 text-[11px] font-semibold text-danger" : "rounded-full bg-ok/10 px-2 py-0.5 text-[11px] font-semibold text-ok"}>
                      {r.type}
                    </span>
                  </td>
                  <td className="max-w-xs px-3 py-3 text-[12px] text-muted">{r.details}</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <Button small variant="outline" onClick={() => generate(r)}>
                        <Download className="size-3.5" /> Generate
                      </Button>
                      <Link href={r.href} className="text-xs font-semibold text-brand hover:underline">Open</Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} limit={limit} total={visible.length} onPage={setPage} />
      </Card>
    </>
  );
}
