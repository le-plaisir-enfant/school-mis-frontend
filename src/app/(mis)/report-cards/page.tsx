"use client";

import { FilePlus2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { type ApiError, api, fmtDateTime, qs } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { type Row } from "@/components/resource";
import { Badge, Button, Card, DataTable, ErrorBox, Field, Modal, PageHeader, SOURCES, Select, Spinner, useFeedback, useFetch } from "@/components/ui";

/** Pick a term, see which classes have all their marks verified, and generate their report cards. */
function Generate({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { toast } = useFeedback();
  const [termId, setTermId] = useState("");
  const [busy, setBusy] = useState("");
  const { data, error } = useFetch<Row[]>(termId ? `/report-cards/readiness?termId=${termId}` : null);

  async function generate(classId: string) {
    setBusy(classId);
    try {
      const r = await api("/report-cards/generate", { method: "POST", body: { classId, termId } });
      onClose();
      router.push(`/report-cards/${r.id}`);
    } catch (e) {
      toast((e as ApiError).message, true);
      setBusy("");
    }
  }

  return (
    <Modal wide title="Generate report cards" onClose={onClose}>
      <p className="mb-4 text-muted">A class is ready when every mark sheet of the term (mid-term tests and exams) has been verified. Generating again replaces a draft or rejected set with fresh results.</p>
      <div className="max-w-xs">
        <Field label="Term" required>
          <Select value={termId} onChange={setTermId} source={SOURCES.terms} />
        </Field>
      </div>
      {error && <div className="mt-3"><ErrorBox error={error} /></div>}
      {termId && !data && !error && <Spinner />}
      {data && (
        <table className="mt-4 w-full text-left">
          <thead>
            <tr className="bg-tint text-xs text-navy">
              <th scope="col" className="rounded-l-md px-3 py-2 font-semibold">Class</th>
              <th scope="col" className="px-3 py-2 font-semibold">Mark Sheets Verified</th>
              <th scope="col" className="px-3 py-2 font-semibold">Report Cards</th>
              <th scope="col" className="rounded-r-md px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {data.map((c) => {
              const ready = c.sheets > 0 && c.verified === c.sheets;
              const locked = c.batchStatus === "SUBMITTED" || c.batchStatus === "APPROVED";
              return (
                <tr key={c.classId} className="border-b border-line last:border-0">
                  <td className="px-3 py-2 font-semibold">{c.className}</td>
                  <td className={`px-3 py-2 tabular-nums ${ready ? "font-semibold text-ok" : "text-muted"}`}>{c.sheets ? `${c.verified} of ${c.sheets}` : "No marks yet"}</td>
                  <td className="px-3 py-2">{c.batchStatus ? <Badge value={c.batchStatus} tone={c.batchStatus === "APPROVED" ? "green" : undefined} /> : "—"}</td>
                  <td className="px-3 py-2 text-right">
                    {locked ? (
                      <Link href={`/report-cards/${c.batchId}`} className="text-xs font-semibold text-brand hover:underline">
                        Open
                      </Link>
                    ) : (
                      <Button small disabled={!ready || !!busy} loading={busy === c.classId} onClick={() => generate(c.classId)}>
                        {c.batchStatus ? "Generate again" : "Generate"}
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Modal>
  );
}

export default function ReportCardsPage() {
  const { can } = useMe();
  const [termId, setTermId] = useState("");
  const [generating, setGenerating] = useState(false);
  const { data, error, reload } = useFetch<Row[]>(`/report-cards${qs({ termId })}`);

  return (
    <>
      <PageHeader
        title="Report Cards"
        subtitle={
          can("reportcards.approve")
            ? "Report cards submitted by the Academic Administrator wait here for your final decision."
            : can("reportcards.generate")
              ? "Generate report cards once all marks of a class are verified, submit them to the Head Teacher, then send the approved cards to the parents."
              : "Finalized report cards."
        }
      >
        {can("reportcards.generate") && (
          <Button onClick={() => setGenerating(true)}>
            <FilePlus2 className="size-4" /> Generate report cards
          </Button>
        )}
      </PageHeader>
      <Card>
        <div className="mb-3">
          <Select aria-label="Term" className="w-56" value={termId} onChange={setTermId} source={SOURCES.terms} placeholder="All terms" />
        </div>
        {error ? (
          <ErrorBox error={error} retry={reload} />
        ) : !data ? (
          <Spinner />
        ) : (
          <DataTable
            rows={data}
            empty="No report cards yet"
            columns={[
              {
                key: "schoolClass",
                label: "Class",
                render: (b) => (
                  <Link href={`/report-cards/${b.id}`} className="font-semibold text-brand hover:underline">
                    {b.schoolClass.name}
                  </Link>
                ),
              },
              { key: "term", label: "Term", render: (b) => b.term.name },
              { key: "students", label: "Students", right: true },
              { key: "generatedByName", label: "Generated By" },
              { key: "status", label: "Status", render: (b) => <Badge value={b.status} tone={b.status === "APPROVED" ? "green" : undefined} /> },
              { key: "sentAt", label: "Sent To Parents", render: (b) => (b.sentAt ? <span className="whitespace-nowrap">{fmtDateTime(b.sentAt)}</span> : "—") },
              { key: "updatedAt", label: "Updated", render: (b) => <span className="whitespace-nowrap">{fmtDateTime(b.updatedAt)}</span> },
            ]}
          />
        )}
      </Card>
      {generating && <Generate onClose={() => setGenerating(false)} />}
    </>
  );
}
