"use client";

import { useState } from "react";
import { type ApiError, api, fmtDate, fmtDateTime, label } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { Resource, type Row } from "@/components/resource";
import { Badge, Button, ErrorBox, Field, Modal, SOURCES, Select, inputClass, useFeedback, useFetch } from "@/components/ui";

const STATUSES = ["NEW", "FOLLOW_UP", "APPROVED", "REJECTED"];

function Review({ app, onClose }: { app: Row; onClose: (changed: boolean) => void }) {
  const { can } = useMe();
  const { toast } = useFeedback();
  const history = useFetch<Row[]>(`/applications/${app.id}/history`);
  const [note, setNote] = useState(app.staffNotes ?? "");
  const [classId, setClassId] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const open = app.status !== "APPROVED" && can("admissions.manage");

  async function decide(status: string) {
    setBusy(status);
    setError("");
    try {
      await api(`/applications/${app.id}/decision`, { method: "POST", body: { status, note, classId: classId || undefined } });
      toast(status === "APPROVED" ? "Application approved and student registered" : `Application marked ${label(status).toLowerCase()}`);
      onClose(true);
    } catch (e) {
      setError((e as ApiError).message);
      setBusy("");
    }
  }

  const rows: [string, string][] = [
    ["Child", `${app.childFirstName} ${app.childLastName}`],
    ["Date of Birth", fmtDate(app.dateOfBirth)],
    ["Gender", app.gender || "—"],
    ["Level Applied", app.levelApplied || "—"],
    ["Parent/Guardian", `${app.guardianName}${app.relationship ? ` (${app.relationship})` : ""}`],
    ["Phone", app.guardianPhone],
    ["Email", app.guardianEmail || "—"],
    ["Address", app.address || "—"],
  ];

  // The rest of the registration form, when the parent filled it in online.
  const f: Row = app.form ?? {};
  const join = (...v: (string | undefined)[]) => v.filter(Boolean).join(" · ");
  const more = (
    [
      ["Nationality", app.nationality],
      ["Disability", f.disability],
      ["Father", join(f.fatherName, f.fatherPhone, f.fatherEmail, f.fatherId && `ID ${f.fatherId}`)],
      ["Mother", join(f.motherName, f.motherPhone, f.motherEmail, f.motherId && `ID ${f.motherId}`)],
      ["Guardian", f.guardianName],
      ["Residence", join(f.province, f.district, f.sector, f.cell, f.village)],
      ["Previous School", join(f.previousSchool, f.previousSchoolSdmsCode && `SDMS ${f.previousSchoolSdmsCode}`, f.previousSchoolProvince, f.previousSchoolDistrict, f.previousSchoolSector)],
      ["Personality", f.personality],
      ["Chronic Illness", f.chronicIllness],
      ["Diet", f.diet],
      ["Health Insurance", f.insurance],
      ["Legal Representative", join(label(f.legalRepresentative || "") === "—" ? "" : label(f.legalRepresentative), f.legalRepresentativeName)],
    ] as [string, string | undefined][]
  ).filter(([, v]) => v);
  rows.push(...(more as [string, string][]));

  return (
    <Modal wide title="Application" onClose={() => onClose(false)}>
      <dl className="grid gap-3 sm:grid-cols-2">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      {app.message && <p className="mt-3 rounded-md bg-tint/60 p-3 text-black/80">{app.message}</p>}

      {(history.data?.length ?? 0) > 0 && (
        <ul className="mt-4 space-y-1 border-l-2 border-tint pl-3 text-xs">
          {history.data!.map((h) => (
            <li key={h.id}>
              <span className="font-semibold">{label(h.toStatus)}</span> by {h.actorName} · {fmtDateTime(h.createdAt)}
              {h.note && <span className="text-muted"> — {h.note}</span>}
            </li>
          ))}
        </ul>
      )}

      {open ? (
        <div className="mt-5 space-y-3 border-t border-line pt-4">
          <Field label="Staff Notes" hint="Shown to other staff reviewing this application">
            <textarea className={`${inputClass} h-20 py-2`} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <Field label="Class to enrol in (when approving)">
            <Select value={classId} onChange={setClassId} source={SOURCES.classes} placeholder="Decide later" />
          </Field>
          {error && <ErrorBox error={error} />}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" className="border-danger/40 text-danger" loading={busy === "REJECTED"} disabled={!!busy} onClick={() => decide("REJECTED")}>
              Reject
            </Button>
            <Button variant="secondary" loading={busy === "FOLLOW_UP"} disabled={!!busy} onClick={() => decide("FOLLOW_UP")}>
              Needs follow-up
            </Button>
            <Button loading={busy === "APPROVED"} disabled={!!busy} onClick={() => decide("APPROVED")}>
              Approve & register student
            </Button>
          </div>
        </div>
      ) : (
        app.staffNotes && <p className="mt-4 text-muted">Staff notes: {app.staffNotes}</p>
      )}
    </Modal>
  );
}

export default function AdmissionsPage() {
  const [review, setReview] = useState<Row | null>(null);
  const [version, setVersion] = useState(0);
  return (
    <>
      <Resource
        title="Admissions"
        subtitle="Registration forms sent from the public website. Approving one registers the student with everything the parent filled in."
        endpoint="/applications"
        noun="application"
        reloadKey={version}
        filters={[{ name: "status", label: "Statuses", options: STATUSES }]}
        columns={[
          { key: "createdAt", label: "Received", sortable: true, render: (r) => fmtDate(r.createdAt) },
          { key: "childLastName", label: "Child", sortable: true, render: (r) => <span className="font-semibold">{r.childLastName} {r.childFirstName}</span> },
          { key: "levelApplied", label: "Level", render: (r) => r.levelApplied || "—" },
          { key: "guardianName", label: "Parent/Guardian", sortable: true },
          { key: "guardianPhone", label: "Phone" },
          { key: "status", label: "Status", render: (r) => <Badge value={r.status} /> },
        ]}
        rowActions={(row) => (
          <Button small variant="outline" onClick={() => setReview(row)}>
            {row.status === "APPROVED" ? "View" : "Review"}
          </Button>
        )}
      />
      {review && (
        <Review
          app={review}
          onClose={(changed) => {
            setReview(null);
            if (changed) setVersion((v) => v + 1);
          }}
        />
      )}
    </>
  );
}
