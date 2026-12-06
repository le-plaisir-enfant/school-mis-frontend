"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { type ApiError, api } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { History } from "@/components/history";
import { Badge, Button, Card, ErrorBox, Field, Modal, PageHeader, Spinner, inputClass, useFeedback, useFetch, useSynced } from "@/components/ui";

interface MarkRow {
  studentId: string;
  regNo: string;
  name: string;
  score: number | null | "";
  remark: string;
}

export default function MarkSheetPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { can } = useMe();
  const { toast, confirm } = useFeedback();
  const { data: sheet, error, loading, reload } = useFetch(`/marks/sheets/${id}`);
  const [rows, setRows] = useSynced(sheet, (s) => s.rows as MarkRow[], [] as MarkRow[]);
  const [dirty, setDirty] = useSynced(sheet, () => false, false);
  const [busy, setBusy] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");

  if (error) return <ErrorBox error={error} retry={reload} />;
  if (!sheet) return <Spinner />;

  const editable: boolean = sheet.editable;
  const canReview = can("marks.review") && (sheet.status === "SUBMITTED" || sheet.status === "VERIFIED");
  const invalid = rows.some((r) => r.score !== "" && r.score !== null && (Number(r.score) < 0 || Number(r.score) > sheet.maxScore));
  const filled = rows.filter((r) => r.score !== "" && r.score !== null).length;
  const update = (i: number, patch: Partial<MarkRow>) => {
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
    setDirty(true);
  };

  async function run(key: string, work: () => Promise<unknown>, done: string) {
    setBusy(key);
    try {
      await work();
      toast(done);
      reload();
    } catch (e) {
      toast((e as ApiError).message, true);
    } finally {
      setBusy("");
    }
  }

  const save = () =>
    api(`/marks/sheets/${id}/marks`, { method: "PUT", body: { marks: rows.map((r) => ({ studentId: r.studentId, score: r.score === "" ? null : r.score, remark: r.remark })) } });

  async function submit() {
    const missing = rows.length - filled;
    const ok = await confirm({
      title: "Submit these marks for review?",
      text: `${missing ? `${missing} student(s) have no mark. ` : ""}After submitting you cannot change or withdraw the marks unless the Academic Administrator returns them to you.`,
      action: "Submit marks",
    });
    if (ok) await run("submit", async () => { await save(); await api(`/marks/sheets/${id}/submit`, { method: "POST" }); }, "Marks submitted for review");
  }

  async function remove() {
    if (!(await confirm({ title: "Delete this draft mark sheet?", action: "Delete", danger: true }))) return;
    await api(`/marks/sheets/${id}`, { method: "DELETE" }).then(
      () => router.push("/marks"),
      (e: ApiError) => toast(e.message, true),
    );
  }

  return (
    <>
      <Link href="/marks" className="no-print mb-3 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
        <ArrowLeft className="size-3.5" /> All mark sheets
      </Link>
      <PageHeader title={`${sheet.subject.name} · ${sheet.assessment}`} subtitle={`${sheet.schoolClass.name} · ${sheet.term.name} · Teacher: ${sheet.teacher.fullName} · Out of ${sheet.maxScore}`}>
        <Badge value={sheet.status} />
        {editable && sheet.status === "DRAFT" && (
          <Button variant="ghost" className="text-danger" onClick={remove}>
            Delete draft
          </Button>
        )}
        {editable && (
          <>
            <Button variant="outline" disabled={!dirty || invalid} loading={busy === "save"} onClick={() => run("save", save, "Marks saved")}>
              Save draft
            </Button>
            <Button disabled={invalid || !filled} loading={busy === "submit"} onClick={submit}>
              {sheet.status === "REJECTED" ? "Resubmit" : "Submit for review"}
            </Button>
          </>
        )}
        {canReview && (
          <>
            <Button variant="outline" className="border-danger/40 text-danger" onClick={() => setRejecting(true)}>
              Return to teacher
            </Button>
            {sheet.status === "SUBMITTED" && (
              <Button loading={busy === "verify"} onClick={() => run("verify", () => api(`/marks/sheets/${id}/review`, { method: "POST", body: { decision: "VERIFY" } }), "Marks verified")}>
                Verify marks
              </Button>
            )}
          </>
        )}
      </PageHeader>

      {sheet.status === "REJECTED" && sheet.reviewNote && <div className="mb-4"><ErrorBox error={`Returned for correction: ${sheet.reviewNote}`} /></div>}

      <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
        <Card title={`Students (${filled}/${rows.length} marked)`}>
          {!rows.length ? (
            <p className="text-muted">This class has no active students.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left">
                <thead>
                  <tr className="bg-tint text-xs text-navy">
                    <th scope="col" className="rounded-l-md px-3 py-2 font-semibold">#</th>
                    <th scope="col" className="px-3 py-2 font-semibold">Student</th>
                    <th scope="col" className="w-28 px-3 py-2 font-semibold">Score / {sheet.maxScore}</th>
                    <th scope="col" className="w-20 px-3 py-2 text-right font-semibold">%</th>
                    <th scope="col" className="rounded-r-md px-3 py-2 font-semibold">Remark</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => {
                    const has = r.score !== "" && r.score !== null;
                    const bad = has && (Number(r.score) < 0 || Number(r.score) > sheet.maxScore);
                    return (
                      <tr key={r.studentId} className="border-b border-line last:border-0">
                        <td className="px-3 py-1.5 text-muted">{i + 1}</td>
                        <td className="px-3 py-1.5">
                          <span className="font-semibold">{r.name}</span> <span className="text-xs text-muted">{r.regNo}</span>
                        </td>
                        <td className="px-3 py-1.5">
                          {editable ? (
                            <input
                              aria-label={`Score for ${r.name}`}
                              type="number"
                              min={0}
                              max={sheet.maxScore}
                              step="any"
                              className={`${inputClass} h-8 ${bad ? "border-danger ring-2 ring-danger/20" : ""}`}
                              value={r.score ?? ""}
                              onChange={(e) => update(i, { score: e.target.value === "" ? "" : Number(e.target.value) })}
                            />
                          ) : (
                            <span className="font-semibold tabular-nums">{r.score ?? "—"}</span>
                          )}
                        </td>
                        <td className="px-3 py-1.5 text-right tabular-nums text-muted">{has && !bad ? `${Math.round((Number(r.score) / sheet.maxScore) * 100)}%` : "—"}</td>
                        <td className="px-3 py-1.5">
                          {editable ? (
                            <input aria-label={`Remark for ${r.name}`} className={`${inputClass} h-8`} maxLength={200} value={r.remark} onChange={(e) => update(i, { remark: e.target.value })} />
                          ) : (
                            r.remark || "—"
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {invalid && <p className="mt-2 text-xs font-semibold text-danger">Scores must be between 0 and {sheet.maxScore}.</p>}
        </Card>
        <Card title="History">
          <History events={sheet.history} />
        </Card>
      </div>

      {rejecting && (
        <Modal title="Return marks to the teacher" onClose={() => setRejecting(false)}>
          <Field label="What needs to be corrected?" required>
            <textarea className={`${inputClass} h-24 py-2`} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejecting(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={!note.trim()}
              loading={busy === "reject"}
              onClick={() =>
                run("reject", () => api(`/marks/sheets/${id}/review`, { method: "POST", body: { decision: "REJECT", note } }), "Marks returned to the teacher").then(() => {
                  setRejecting(false);
                  setNote("");
                })
              }
            >
              Return marks
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
