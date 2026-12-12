"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { type ApiError, api, fmtDateTime, qs } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { type Row } from "@/components/resource";
import { Badge, Button, Card, DataTable, ErrorBox, Field, Modal, PageHeader, SOURCES, Select, Spinner, Tabs, useFeedback, useFetch } from "@/components/ui";

const STATUSES = ["DRAFT", "SUBMITTED", "REJECTED", "VERIFIED"];
const ASSESSMENTS: Record<string, string> = { MIDTERM: "Mid-term test", EXAM: "Exam" };
const assessmentName = (a: string) => ASSESSMENTS[a] ?? a;

function Sheets({ mine }: { mine: boolean }) {
  const [termId, setTermId] = useState("");
  const [status, setStatus] = useState(mine ? "" : "SUBMITTED");
  const [classId, setClassId] = useState("");
  const { can } = useMe();
  const { toast, confirm } = useFeedback();
  const [busy, setBusy] = useState("");
  const { data, error, reload } = useFetch<Row[]>(`/marks/sheets${qs({ mine: mine || undefined, termId, classId, status })}`);
  // One line per class, subject and term, with the mid-term test and the exam side by side.
  const groups: Row[] = [];
  for (const s of data ?? []) {
    const id = `${s.schoolClass.id}|${s.subject.id}|${s.term.id}`;
    let g = groups.find((x) => x.id === id);
    if (!g) groups.push((g = { id, schoolClass: s.schoolClass, subject: s.subject, term: s.term, teacher: s.teacher, kind: s.kind, updatedAt: s.updatedAt, sheets: {} }));
    g.sheets[s.assessment] = s;
    if (s.updatedAt > g.updatedAt) g.updatedAt = s.updatedAt;
  }
  const cell = (g: Row, assessment: string) => {
    const s = g.sheets[assessment] ?? (assessment === "EXAM" ? Object.entries(g.sheets).find(([k]) => k !== "MIDTERM")?.[1] : undefined);
    if (!s) return g.kind && g.kind !== "MT_EXAM" && assessment === "MIDTERM" ? <span className="text-xs text-muted">Not marked at mid-term</span> : <span className="text-muted">—</span>;
    return (
      <Link href={`/marks/${s.id}`} className="inline-flex items-center gap-2 font-semibold text-brand hover:underline">
        <Badge value={s.status} />
        <span className="text-xs">{s.kind === "APPRECIATION" ? "Appreciation" : `Out of ${s.maxScore}`}</span>
      </Link>
    );
  };
  /** Verifies the submitted marks of one line (mid-term, exam or both) without opening them. */
  async function verify(g: Row) {
    const waiting = (Object.values(g.sheets) as Row[]).filter((s) => s.status === "SUBMITTED");
    const what = waiting.map((s) => (s.kind && s.kind !== "MT_EXAM" ? "end of term" : assessmentName(s.assessment).toLowerCase())).join(" and ");
    const ok = await confirm({
      title: `Verify ${g.subject.name}, ${g.schoolClass.name}?`,
      text: `The ${what} marks of ${g.term.name} entered by ${g.teacher.fullName} will be verified. Use “View marks” first if you want to check them.`,
      action: "Verify marks",
    });
    if (!ok) return;
    setBusy(g.id);
    try {
      for (const s of waiting) await api(`/marks/sheets/${s.id}/review`, { method: "POST", body: { decision: "VERIFY" } });
      toast("Marks verified");
    } catch (e) {
      toast((e as ApiError).message, true);
    } finally {
      setBusy("");
      reload();
    }
  }
  const actions = (g: Row) => {
    const all = Object.values(g.sheets) as Row[];
    const first = all.find((s) => s.status === "SUBMITTED") ?? all[0];
    return (
      <div className="flex items-center justify-end gap-2 whitespace-nowrap">
        <Link href={`/marks/${first.id}`} className="text-sm font-semibold text-brand hover:underline">
          View marks
        </Link>
        {can("marks.review") && all.some((s) => s.status === "SUBMITTED") && (
          <Button small loading={busy === g.id} onClick={() => verify(g)}>
            Verify
          </Button>
        )}
      </div>
    );
  };
  return (
    <Card>
      <div className="mb-3 flex flex-wrap gap-2">
        <Select aria-label="Class" className="w-44" value={classId} onChange={setClassId} source={SOURCES.classes} placeholder="All classes" />
        <Select aria-label="Term" className="w-56" value={termId} onChange={setTermId} source={SOURCES.terms} placeholder="All terms" />
        <Select aria-label="Status" className="w-44" value={status} onChange={setStatus} options={mine ? STATUSES : STATUSES.slice(1)} placeholder="All statuses" />
      </div>
      {error ? (
        <ErrorBox error={error} retry={reload} />
      ) : !data ? (
        <Spinner />
      ) : (
        <DataTable
          rows={groups}
          empty={mine ? "You have no mark sheets yet" : "No mark sheets match this filter"}
          emptyHint={mine ? "Use “New mark sheet” to start entering marks for one of your classes." : undefined}
          columns={[
            { key: "subject", label: "Subject", render: (g) => <span className="font-semibold">{g.subject.name}</span> },
            { key: "schoolClass", label: "Class", render: (g) => g.schoolClass.name },
            { key: "term", label: "Term", render: (g) => g.term.name },
            ...(mine ? [] : [{ key: "teacher", label: "Teacher", render: (g: Row) => g.teacher.fullName }]),
            { key: "MIDTERM", label: "Mid-term Test", render: (g) => cell(g, "MIDTERM") },
            { key: "EXAM", label: "Exam", render: (g) => cell(g, "EXAM") },
            { key: "updatedAt", label: "Updated", render: (g) => <span className="whitespace-nowrap">{fmtDateTime(g.updatedAt)}</span> },
            ...(mine ? [] : [{ key: "actions", label: "", render: actions }]),
          ]}
        />
      )}
    </Card>
  );
}

function NewSheet({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const mine = useFetch<Row[]>("/marks/my-assignments");
  const [target, setTarget] = useState("");
  const [termId, setTermId] = useState("");
  const [assessment, setAssessment] = useState("MIDTERM");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (mine.error) return <Modal title="New mark sheet" onClose={onClose}><ErrorBox error={mine.error} /></Modal>;
  // Only the subjects that are on the class's report booklet can be marked.
  const markable = (mine.data ?? []).filter((a) => a.assessments?.length);
  const options = markable.map((a) => ({ value: `${a.schoolClass.id}|${a.subject.id}`, label: `${a.schoolClass.name} · ${a.subject.name}` }));
  const chosen = markable.find((a) => `${a.schoolClass.id}|${a.subject.id}` === target);
  const max = chosen?.assessments.find((x: Row) => x.assessment === assessment)?.maxScore;
  return (
    <Modal title="New mark sheet" onClose={onClose}>
      {!mine.data ? (
        <Spinner />
      ) : !options.length ? (
        <p>You have no class and subject assigned for the current academic year. Ask the Admin to assign you.</p>
      ) : (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              const [classId, subjectId] = target.split("|");
              const r = await api("/marks/sheets", { method: "POST", body: { classId, subjectId, termId, assessment } });
              onClose();
              router.push(`/marks/${r.id}`);
            } catch (err) {
              const e2 = err as ApiError;
              setError(e2.status === 409 ? `These marks were already started. Open them from “My Mark Sheets”.` : e2.message);
              setBusy(false);
            }
          }}
        >
          <Field label="Class and Subject" required>
            <Select
              value={target}
              onChange={(v) => {
                setTarget(v);
                const a = markable.find((x) => `${x.schoolClass.id}|${x.subject.id}` === v);
                if (a && !a.assessments.some((x: Row) => x.assessment === assessment)) setAssessment(a.assessments[0].assessment);
              }}
              options={options}
              required
            />
          </Field>
          <Field label="Term" required>
            <Select value={termId} onChange={setTermId} source={SOURCES.terms} required />
          </Field>
          <Field label="Marks For" required hint={chosen ? (chosen.kind === "APPRECIATION" ? "This subject gets an appreciation (Excellent, Very good…), once a term." : chosen.kind === "POINTS" ? `Marked once a term, out of ${max}.` : `Out of ${max ?? "—"}, as on the report booklet.`) : "The school marks a mid-term test and an exam each term."}>
            <Select value={assessment} onChange={setAssessment} options={(chosen?.assessments ?? [{ assessment: "MIDTERM" }, { assessment: "EXAM" }]).map((x: Row) => ({ value: x.assessment, label: chosen && chosen.kind !== "MT_EXAM" ? "End of term" : assessmentName(x.assessment) }))} placeholder={null} required />
          </Field>
          {error && <ErrorBox error={error} />}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={busy} disabled={!target || !termId}>
              Create and enter marks
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

export default function MarksPage() {
  const { can } = useMe();
  const enter = can("marks.enter");
  const review = can("marks.review", "reportcards.approve");
  // The permissions arrive a moment after the page: until the user picks a tab, it follows them.
  const [picked, setTab] = useState<"mine" | "review" | null>(null);
  const tab = picked ?? (enter ? "mine" : "review");
  const [adding, setAdding] = useState(false);
  return (
    <>
      <PageHeader
        title="Marks"
        subtitle={
          enter && !review
            ? "Enter the mid-term test and the exam for your assigned classes, then submit them for review. Submitted marks can only be changed if they are returned to you."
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
