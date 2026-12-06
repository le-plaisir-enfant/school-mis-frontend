"use client";

import { fmtDateTime, label } from "@/lib/api";
import { Resource } from "@/components/resource";
import { Badge } from "@/components/ui";

const MODULES = ["auth", "users", "roles", "settings", "students", "applications", "marks", "report-cards", "attendance", "teacher-attendance", "finance", "expenses", "budgets", "documents", "messages", "cms", "tasks"];
const pretty = (m: string) => label(m.replace(/-/g, "_"));

export default function AuditLogsPage() {
  return (
    <Resource
      title="Audit Logs"
      subtitle="Every sign-in and every change made in the system, with who did it and from where."
      endpoint="/audit-logs"
      noun="log entry"
      filters={[
        { name: "module", label: "Modules", options: MODULES.map((m) => ({ value: m, label: pretty(m) })) },
        { name: "from", label: "From", type: "date" },
        { name: "to", label: "To", type: "date" },
      ]}
      columns={[
        { key: "createdAt", label: "Date/Time", sortable: true, render: (r) => <span className="whitespace-nowrap">{fmtDateTime(r.createdAt)}</span> },
        { key: "userName", label: "User", sortable: true, render: (r) => r.userName || "—" },
        { key: "module", label: "Module", sortable: true, render: (r) => pretty(r.module) },
        {
          key: "action",
          label: "Action",
          render: (r) => <Badge value={r.action} tone={/FAILED|DELETED|REJECT|VOID/.test(r.action) ? "red" : /CREATED|LOGIN$|APPROVED|ACTIVATED/.test(r.action) ? "green" : "blue"} />,
        },
        {
          key: "details",
          label: "Details",
          render: (r) => (
            <span className="block max-w-md truncate text-xs text-muted" title={r.details}>
              {r.details || "—"}
            </span>
          ),
        },
        { key: "ip", label: "IP Address", render: (r) => r.ip || "—" },
      ]}
    />
  );
}
