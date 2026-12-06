"use client";

import { fmtDateTime } from "@/lib/api";
import { Resource } from "@/components/resource";
import { Badge } from "@/components/ui";

const TYPES = ["EVENT", "EXAM", "HOLIDAY", "MEETING", "REMINDER"];

export default function CalendarPage() {
  return (
    <Resource
      title="Calendar"
      subtitle="School events, exams, holidays and meetings."
      endpoint="/calendar"
      noun="event"
      write={["calendar.manage"]}
      filters={[{ name: "type", label: "Types", options: TYPES }]}
      columns={[
        { key: "startsAt", label: "Starts", sortable: true, render: (r) => <span className="whitespace-nowrap font-semibold">{fmtDateTime(r.startsAt)}</span> },
        { key: "title", label: "Event", sortable: true },
        { key: "type", label: "Type", render: (r) => <Badge value={r.type} tone="blue" /> },
        { key: "location", label: "Location", render: (r) => r.location || "—" },
        { key: "endsAt", label: "Ends", render: (r) => fmtDateTime(r.endsAt) },
      ]}
      fields={[
        { name: "title", label: "Title", required: true, wide: true },
        { name: "type", label: "Type", type: "select", options: TYPES, required: true },
        { name: "location", label: "Location" },
        { name: "startsAt", label: "Starts", type: "datetime-local", required: true },
        { name: "endsAt", label: "Ends", type: "datetime-local" },
        { name: "description", label: "Description", type: "textarea" },
      ]}
      toBody={(v) => ({ ...v, endsAt: v.endsAt || null })}
    />
  );
}
