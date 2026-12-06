"use client";

import { useState } from "react";
import { fmtDate } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { Resource } from "@/components/resource";
import { Badge, Card, Empty, ErrorBox, PageHeader, Spinner, Tabs, useFetch } from "@/components/ui";

const AUDIENCES = ["ALL STAFF", "TEACHERS", "ADMINISTRATION", "FINANCE"].map((a) => ({ value: a, label: a }));
const STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"];

interface Notice {
  id: string;
  title: string;
  body: string;
  audience: string;
  createdAt: string;
  createdByName: string;
}

function Board() {
  const { data, error, reload } = useFetch<{ items: Notice[] }>("/notices?limit=50");
  if (error) return <ErrorBox error={error} retry={reload} />;
  if (!data) return <Spinner />;
  if (!data.items.length)
    return (
      <Card>
        <Empty title="No notices published" />
      </Card>
    );
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {data.items.map((n) => (
        <Card key={n.id}>
          <div className="mb-2 flex items-start justify-between gap-2">
            <h2 className="text-[15px] font-bold text-navy">{n.title}</h2>
            <Badge value={n.audience} tone="blue" />
          </div>
          <p className="whitespace-pre-wrap text-black/80">{n.body}</p>
          <p className="mt-3 text-[11px] text-muted">
            {n.createdByName} · {fmtDate(n.createdAt)}
          </p>
        </Card>
      ))}
    </div>
  );
}

export default function NoticesPage() {
  const { can } = useMe();
  const [tab, setTab] = useState<"board" | "manage">("board");
  return (
    <>
      <PageHeader title="Notice Board" subtitle="Announcements for school staff." />
      {can("notices.manage") && (
        <Tabs
          tabs={[
            { id: "board", label: "Board" },
            { id: "manage", label: "Manage Notices" },
          ]}
          value={tab}
          onChange={setTab}
        />
      )}
      {tab === "board" ? (
        <Board />
      ) : (
        <Resource
          embedded
          title=""
          endpoint="/notices-admin"
          noun="notice"
          write={["notices.manage"]}
          filters={[{ name: "status", label: "Statuses", options: STATUSES }]}
          columns={[
            { key: "title", label: "Title", sortable: true, render: (r) => <span className="font-semibold">{r.title}</span> },
            { key: "audience", label: "Audience" },
            { key: "status", label: "Status", render: (r) => <Badge value={r.status} tone={r.status === "ARCHIVED" ? "grey" : undefined} /> },
            { key: "createdByName", label: "Author" },
            { key: "createdAt", label: "Created", sortable: true, render: (r) => fmtDate(r.createdAt) },
          ]}
          fields={[
            { name: "title", label: "Title", required: true, wide: true },
            { name: "audience", label: "Audience", type: "select", options: AUDIENCES, required: true },
            { name: "status", label: "Status", type: "select", options: STATUSES, required: true },
            { name: "body", label: "Message", type: "textarea", required: true },
          ]}
        />
      )}
    </>
  );
}
