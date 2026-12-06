"use client";

import { fmtDate } from "@/lib/api";
import { Resource } from "@/components/resource";
import { Badge } from "@/components/ui";

const TYPES = ["NEWS", "ANNOUNCEMENT", "EVENT", "PROGRAM", "LEADERSHIP"];
const LANGS = [
  { value: "en", label: "English" },
  { value: "fr", label: "French" },
  { value: "rw", label: "Kinyarwanda" },
];

export default function CmsPage() {
  return (
    <Resource
      title="Website/CMS"
      subtitle="News, announcements, programs and leadership for the public website. Only published items will appear publicly."
      endpoint="/cms"
      noun="content item"
      write={["cms.manage"]}
      filters={[
        { name: "type", label: "Types", options: TYPES },
        { name: "status", label: "Statuses", options: ["DRAFT", "PUBLISHED"] },
        { name: "language", label: "Languages", options: LANGS },
      ]}
      columns={[
        { key: "title", label: "Title", sortable: true, render: (r) => <span className="font-semibold">{r.title}</span> },
        { key: "type", label: "Type", render: (r) => <Badge value={r.type} tone="blue" /> },
        { key: "language", label: "Language", render: (r) => LANGS.find((l) => l.value === r.language)?.label ?? r.language },
        { key: "status", label: "Status", render: (r) => <Badge value={r.status} /> },
        { key: "updatedAt", label: "Updated", sortable: true, render: (r) => fmtDate(r.updatedAt) },
      ]}
      fields={[
        { name: "type", label: "Type", type: "select", options: TYPES, required: true },
        { name: "language", label: "Language", type: "select", options: LANGS, required: true },
        { name: "title", label: "Title", required: true, wide: true },
        { name: "summary", label: "Summary / Position", wide: true, hint: "Short text for lists; for leadership, the person’s position" },
        { name: "body", label: "Content", type: "textarea" },
        { name: "imageUrl", label: "Image URL" },
        { name: "sortOrder", label: "Display Order", type: "number" },
        { name: "status", label: "Status", type: "select", options: ["DRAFT", "PUBLISHED"], required: true },
      ]}
      toBody={(v, editing) => ({
        ...v,
        sortOrder: v.sortOrder === "" ? 0 : v.sortOrder,
        publishedAt: v.status === "PUBLISHED" ? (editing?.publishedAt ?? new Date().toISOString()) : null,
      })}
    />
  );
}
