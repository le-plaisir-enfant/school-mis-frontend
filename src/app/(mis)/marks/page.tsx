"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, fmtDateTime, qs } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { AutoForm, type Row } from "@/components/resource";
import { Badge, Button, Card, DataTable, ErrorBox, Modal, PageHeader, SOURCES, Select, Spinner, Tabs, useFetch } from "@/components/ui";

const STATUSES = ["DRAFT", "SUBMITTED", "REJECTED", "VERIFIED"];

function Sheets({ mine }: { mine: boolean }) {
  const [termId, setTermId] = useState("");
  const [status, setStatus] = useState(mine ? "" : "SUBMITTED");
  const { data, error, reload } = useFetch<Row[]>(`/marks/sheets${qs({ mine: mine || undefined, termId, status })}`);
  return (
    <Card>
      <div className="mb-3 flex flex-wrap gap-2">
        <Select aria-label="Term" className="w-56" value={termId} onChange={setTermId} source={SOURCES.terms} placeholder="All terms" />
        <Select aria-label="Status" className="w-44" value={status} onChange={setStatus} options={mine ? STATUSES : STATUSES.slice(1)} placeholder="All statuses" />
      </div>
      {error ? (
        <ErrorBox error={error} retry={reload} />
      ) : !data ? (
        <Spinner />
      ) : (
        <DataTable
          rows={data}
          empty={mine ? "You have no mark sheets yet" : "No mark sheets match this filter"}
          emptyHint={mine ? "Use “New mark sheet” to start entering marks for one of your classes." : undefined}
          columns={[
            {
              key: "assessment",
              label: "Assessment",
              render: (s) => (
                <Link href={`/marks/${s.id}`} className="font-semibold text-brand hover:underline">
                  {s.assessment}
                </Link>
              ),
            },
            { key: "schoolClass", label: "Class", render: (s) => s.schoolClass.name },
            { key: "subject", label: "Subject", render: (s) => s.subject.name },
            { key: "term", label: "Term", render: (s) => s.term.name },
            ...(mine ? [] : [{ key: "teacher", label: "Teacher", render: (s: Row) => s.teacher.fullName }]),
            { key: "maxScore", label: "Out Of", right: true },
            { key: "status", label: "Status", render: (s) => <Badge value={s.status} /> },
            { key: "updatedAt", label: "Updated", render: (s) => <span className="whitespace-nowrap">{fmtDateTime(s.updatedAt)}</span> },
          ]}
        />
      )}
    </Card>
  );
}

function NewSheet({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const mine = useFetch<Row[]>("/marks/my-assignments");
  if (mine.error) return <Modal title="New mark sheet" onClose={onClose}><ErrorBox error={mine.error} /></Modal>;
  const options = (mine.data ?? []).map((a) => ({ value: `${a.schoolClass.id}|${a.subject.id}`, label: `${a.schoolClass.name} · ${a.subject.name}` }));
  return (
    <Modal title="New mark sheet" onClose={onClose}>
      {!mine.data ? (
        <Spinner />
      ) : !options.length ? (
        <p>You have no class and subject assigned for the current academic year. Ask the Academic Administrator to assign you.</p>
      ) : (
        <AutoForm
          fields={[
            { name: "target", label: "Class and Subject", type: "select", options, required: true, wide: true },
            { name: "termId", label: "Term", type: "select", source: SOURCES.terms, required: true, wide: true },
            { name: "assessment", label: "Assessment Name", required: true, placeholder: "Mid-term test" },
            { name: "maxScore", label: "Marks Out Of", type: "number", required: true },
          ]}
          submitLabel="Create and enter marks"
          onCancel={onClose}
          onSubmit={async ({ target, ...v }) => {
            const [classId, subjectId] = String(target).split("|");
            const r = await api("/marks/sheets", { method: "POST", body: { ...v, classId, subjectId } });
            onClose();
            router.push(`/marks/${r.id}`);
          }}
        />
      )}
    </Modal>
  );
}

export default function MarksPage() {
  const { can } = useMe();
  const enter = can("marks.enter");
  const review = can("marks.review", "reportcards.approve");
  const [tab, setTab] = useState<"mine" | "review">(enter ? "mine" : "review");
  const [adding, setAdding] = useState(false);
  return (
    <>
      <PageHeader
        title="Marks"
        subtitle={
          enter && !review
            ? "Enter marks for your assigned classes, then submit them for review. Submitted marks can only be changed if they are returned to you."
            : "Marks submitted by teachers are verified here, or returned for correction."
        }
      >
        {enter && (
          <Button onClick={() => setAdding(true)}>
            <Plus className="size-4" /> New mark sheet
          </Button>
        )}
      </PageHeader>
      {enter && review && (
        <Tabs
          tabs={[
            { id: "mine", label: "My Mark Sheets" },
            { id: "review", label: "Review Queue" },
          ]}
          value={tab}
          onChange={setTab}
        />
      )}
      <Sheets key={tab} mine={tab === "mine"} />
      {adding && <NewSheet onClose={() => setAdding(false)} />}
    </>
  );
}
