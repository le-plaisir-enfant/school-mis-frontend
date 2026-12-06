"use client";

import { fmtDate } from "@/lib/api";
import { Resource } from "@/components/resource";
import { Badge, SOURCES } from "@/components/ui";

const STATUSES = ["ACTIVE", "ON_LEAVE", "LEFT"];

export default function StaffPage() {
  return (
    <Resource
      title="Staff Profiles"
      subtitle="Employment records for teaching and non-teaching staff."
      endpoint="/staff"
      noun="staff member"
      write={["staff.manage"]}
      filters={[{ name: "status", label: "Statuses", options: STATUSES }]}
      columns={[
        { key: "staffNo", label: "Staff No.", sortable: true },
        { key: "fullName", label: "Full Name", sortable: true, render: (r) => <span className="font-semibold">{r.fullName}</span> },
        { key: "position", label: "Position", sortable: true, render: (r) => r.position || "—" },
        { key: "department", label: "Department", sortable: true, render: (r) => r.department || "—" },
        { key: "phone", label: "Phone", render: (r) => r.phone || "—" },
        { key: "hireDate", label: "Hired", render: (r) => fmtDate(r.hireDate) },
        { key: "status", label: "Status", render: (r) => <Badge value={r.status} tone={r.status === "ACTIVE" ? "green" : "grey"} /> },
      ]}
      fields={[
        { name: "staffNo", label: "Staff Number", required: true, placeholder: "STF-001" },
        { name: "fullName", label: "Full Name", required: true },
        { name: "position", label: "Position" },
        { name: "department", label: "Department" },
        { name: "phone", label: "Phone" },
        { name: "email", label: "Email", type: "email" },
        { name: "hireDate", label: "Hire Date", type: "date" },
        { name: "contractType", label: "Contract", type: "select", options: ["PERMANENT", "FIXED_TERM", "PART_TIME", "VOLUNTEER"] },
        { name: "status", label: "Status", type: "select", options: STATUSES, required: true },
        { name: "userId", label: "Linked MIS Account", type: "select", source: SOURCES.staffUsers, from: (r) => r.user?.id },
        { name: "bio", label: "Public Profile Text", type: "textarea" },
        { name: "showOnWebsite", label: "Show on the public website", type: "checkbox" },
      ]}
    />
  );
}
