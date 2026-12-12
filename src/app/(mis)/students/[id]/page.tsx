"use client";

import { ArrowLeft, Download, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { type ApiError, api, download, fmtDate, fmtDateTime, fmtMoney, label } from "@/lib/api";
import { PAYMENT_METHODS, SCHOOL_ACCOUNTS } from "@/lib/school";
import { useMe } from "@/lib/auth";
import { AutoForm, type FormField, type Row } from "@/components/resource";
import { Badge, Button, Card, DataTable, Empty, ErrorBox, Modal, PageHeader, Spinner, Stat, Tabs, useFeedback, useFetch } from "@/components/ui";

const GUARDIAN_FIELDS: FormField[] = [
  { name: "fullName", label: "Full Name", required: true },
  { name: "relationship", label: "Relationship", placeholder: "Mother, Father, Guardian…" },
  { name: "nationalId", label: "ID No." },
  { name: "phone", label: "Phone" },
  { name: "email", label: "Email", type: "email" },
  { name: "address", label: "Address", wide: true },
  { name: "isPrimary", label: "Primary contact", type: "checkbox" },
];
const DOC_CATEGORIES = ["BIRTH_CERTIFICATE", "PREVIOUS_REPORT", "MEDICAL", "ID_PHOTO", "OTHER"];

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5 font-medium">{value || "—"}</dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 border-b border-line pb-1 text-xs font-bold uppercase tracking-wide text-brand">{title}</h3>
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</dl>
    </section>
  );
}

function Guardians({ student, reload }: { student: Row; reload: () => void }) {
  const { can } = useMe();
  const { toast, confirm } = useFeedback();
  const [form, setForm] = useState<{ row: Row | null } | null>(null);
  const editable = can("students.manage");
  if (!can("guardians.view")) return <Empty title="You do not have access to guardian contact details" />;

  async function remove(g: Row) {
    if (!(await confirm({ title: `Remove ${g.fullName}?`, action: "Remove", danger: true }))) return;
    await api(`/students/guardians/${g.id}`, { method: "DELETE" }).then(reload, (e: ApiError) => toast(e.message, true));
  }

  return (
    <>
      {editable && (
        <div className="mb-3 flex justify-end">
          <Button small onClick={() => setForm({ row: null })}>
            <Plus className="size-3.5" /> Add guardian
          </Button>
        </div>
      )}
      <DataTable
        empty="No parent or guardian on record"
        rows={student.guardians}
        columns={[
          { key: "fullName", label: "Name", render: (g) => <span className="font-semibold">{g.fullName} {g.isPrimary && <Badge value="PRIMARY" tone="blue" />}</span> },
          { key: "relationship", label: "Relationship", render: (g) => g.relationship || "—" },
          { key: "nationalId", label: "ID No.", render: (g) => g.nationalId || "—" },
          { key: "phone", label: "Phone", render: (g) => g.phone || "—" },
          { key: "email", label: "Email", render: (g) => g.email || "—" },
          ...(editable
            ? [
                {
                  key: "_a",
                  label: "",
                  right: true,
                  render: (g: Row) => (
                    <span className="flex justify-end gap-1">
                      <Button small variant="ghost" onClick={() => setForm({ row: g })}>
                        Edit
                      </Button>
                      <Button small variant="ghost" className="text-danger" aria-label="Remove guardian" onClick={() => remove(g)}>
                        <Trash2 className="size-3.5" />
                      </Button>
                    </span>
                  ),
                },
              ]
            : []),
        ]}
      />
      {form && (
        <Modal title={form.row ? "Edit guardian" : "Add guardian"} onClose={() => setForm(null)}>
          <AutoForm
            fields={GUARDIAN_FIELDS}
            initial={form.row ?? undefined}
            onCancel={() => setForm(null)}
            onSubmit={async (v) => {
              await api(form.row ? `/students/guardians/${form.row.id}` : `/students/${student.id}/guardians`, { method: form.row ? "PATCH" : "POST", body: v });
              setForm(null);
              reload();
            }}
          />
        </Modal>
      )}
    </>
  );
}

function Attendance({ id }: { id: string }) {
  const { data, error } = useFetch(`/attendance/history?studentId=${id}`);
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Spinner />;
  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Present" value={data.totals.PRESENT} />
        <Stat label="Absent" value={data.totals.ABSENT} tone={data.totals.ABSENT ? "warn" : undefined} />
        <Stat label="Late" value={data.totals.LATE} />
        <Stat label="Excused" value={data.totals.EXCUSED} />
      </div>
      <DataTable
        empty="No attendance recorded yet"
        rows={data.records}
        columns={[
          { key: "date", label: "Date", render: (r) => fmtDate(r.date) },
          { key: "lesson", label: "Lesson" },
          { key: "subject", label: "Subject" },
          { key: "className", label: "Class" },
          { key: "teacher", label: "Teacher" },
          { key: "status", label: "Status", render: (r) => <Badge value={r.status} /> },
          { key: "note", label: "Note", render: (r) => r.note || "—" },
        ]}
      />
    </>
  );
}

function Finance({ id }: { id: string }) {
  const { can } = useMe();
  const { toast, confirm } = useFeedback();
  const { data, error, reload } = useFetch(`/finance/students/${id}/ledger`);
  const [form, setForm] = useState<"charge" | "payment" | null>(null);
  const manage = can("finance.manage");
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Spinner />;

  async function voidPayment(p: Row) {
    const reason = window.prompt(`Reason for voiding receipt ${p.receiptNo}?`);
    if (!reason?.trim()) return;
    await api(`/finance/payments/${p.id}/void`, { method: "POST", body: { reason } }).then(reload, (e: ApiError) => toast(e.message, true));
  }
  async function removeCharge(c: Row) {
    if (!(await confirm({ title: `Remove charge “${c.description}”?`, text: "The removal is recorded in the audit log.", action: "Remove", danger: true }))) return;
    await api(`/finance/charges/${c.id}`, { method: "DELETE" }).then(reload, (e: ApiError) => toast(e.message, true));
  }

  return (
    <>
      <div className="mb-4 grid grid-cols-3 gap-3">
        <Stat label="Total Charged" value={fmtMoney(data.charged)} />
        <Stat label="Total Paid" value={fmtMoney(data.paid)} tone="ok" />
        <Stat label="Balance" value={fmtMoney(data.balance)} tone={data.balance > 0 ? "warn" : undefined} />
      </div>
      {manage && (
        <div className="mb-3 flex justify-end gap-2">
          <Button small variant="outline" onClick={() => setForm("charge")}>
            Add charge
          </Button>
          <Button small onClick={() => setForm("payment")}>
            Record payment
          </Button>
        </div>
      )}
      <h3 className="mb-2 font-semibold text-navy">Payments</h3>
      <DataTable
        empty="No payments recorded"
        rows={data.payments}
        columns={[
          { key: "receiptNo", label: "Receipt", render: (p) => <span className="font-semibold">{p.receiptNo}</span> },
          { key: "paidOn", label: "Date", render: (p) => fmtDate(p.paidOn) },
          { key: "method", label: "Method" },
          { key: "account", label: "Account", render: (p) => p.account || "—" },
          { key: "reference", label: "Reference", render: (p) => p.reference || "—" },
          { key: "receivedByName", label: "Received By" },
          { key: "amount", label: "Amount", right: true, render: (p) => <span className={p.voided ? "text-muted line-through" : ""}>{fmtMoney(p.amount)}</span> },
          {
            key: "_a",
            label: "",
            right: true,
            render: (p) =>
              p.voided ? (
                <span title={p.voidReason}>
                  <Badge value="VOIDED" />
                </span>
              ) : manage ? (
                <Button small variant="ghost" className="text-danger" onClick={() => voidPayment(p)}>
                  Void
                </Button>
              ) : null,
          },
        ]}
      />
      <h3 className="mb-2 mt-5 font-semibold text-navy">Charges</h3>
      <DataTable
        empty="No fees charged"
        rows={data.charges}
        columns={[
          { key: "description", label: "Description", render: (c) => <span className="font-semibold">{c.description}</span> },
          { key: "term", label: "Term", render: (c) => c.term?.name ?? "—" },
          { key: "dueDate", label: "Due", render: (c) => fmtDate(c.dueDate) },
          { key: "createdAt", label: "Charged On", render: (c) => fmtDate(c.createdAt) },
          { key: "amount", label: "Amount", right: true, render: (c) => fmtMoney(c.amount) },
          ...(manage
            ? [
                {
                  key: "_a",
                  label: "",
                  right: true,
                  render: (c: Row) => (
                    <Button small variant="ghost" className="text-danger" aria-label="Remove charge" onClick={() => removeCharge(c)}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  ),
                },
              ]
            : []),
        ]}
      />
      {form && (
        <Modal title={form === "charge" ? "Add charge" : "Record payment"} onClose={() => setForm(null)}>
          <AutoForm
            fields={
              form === "charge"
                ? [
                    { name: "description", label: "Description", required: true, wide: true, placeholder: "Tuition – Term 1" },
                    { name: "amount", label: "Amount (RF)", type: "number", required: true },
                    { name: "dueDate", label: "Due Date", type: "date" },
                  ]
                : [
                    { name: "amount", label: "Amount (RF)", type: "number", required: true },
                    { name: "paidOn", label: "Payment Date", type: "date" },
                    { name: "method", label: "Method", type: "select", options: PAYMENT_METHODS, required: true },
                    { name: "account", label: "Paid Into (bank account)", type: "select", options: SCHOOL_ACCOUNTS, hint: "For bank payments" },
                    { name: "reference", label: "Reference / Slip No." },
                    { name: "note", label: "Note", wide: true },
                  ]
            }
            submitLabel={form === "charge" ? "Add charge" : "Record payment"}
            onCancel={() => setForm(null)}
            onSubmit={async (v) => {
              const r = await api(form === "charge" ? "/finance/charges" : "/finance/payments", { method: "POST", body: { ...v, studentId: id } });
              toast(form === "charge" ? "Charge added" : `Payment recorded · receipt ${r.receiptNo}`);
              setForm(null);
              reload();
            }}
          />
        </Modal>
      )}
    </>
  );
}

function Documents({ id }: { id: string }) {
  const { can } = useMe();
  const { toast, confirm } = useFeedback();
  const { data, error, reload } = useFetch(`/documents?ownerType=STUDENT&ownerId=${id}&limit=100`);
  const [busy, setBusy] = useState(false);
  const [category, setCategory] = useState(DOC_CATEGORIES[0]);
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Spinner />;

  async function upload(file: File) {
    const form = new FormData();
    form.append("file", file);
    form.append("ownerType", "STUDENT");
    form.append("ownerId", id);
    form.append("category", category);
    setBusy(true);
    await api("/documents", { method: "POST", form }).then(
      () => (toast("Document uploaded"), reload()),
      (e: ApiError) => toast(e.message, true),
    );
    setBusy(false);
  }

  return (
    <>
      {can("documents.manage") && (
        <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
          <select aria-label="Document category" className="h-8 rounded-md border border-black/15 px-2 text-xs" value={category} onChange={(e) => setCategory(e.target.value)}>
            {DOC_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c.replace(/_/g, " ").toLowerCase()}
              </option>
            ))}
          </select>
          <label className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-navy px-3 text-xs font-semibold text-white hover:bg-brand ${busy ? "pointer-events-none opacity-50" : ""}`}>
            <Plus className="size-3.5" /> {busy ? "Uploading…" : "Upload document"}
            <input type="file" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          </label>
        </div>
      )}
      <DataTable
        empty="No documents uploaded"
        emptyHint="Birth certificate, previous reports and other registration documents go here."
        rows={data.items}
        columns={[
          { key: "title", label: "Document", render: (d) => <span className="font-semibold">{d.title}</span> },
          { key: "category", label: "Category", render: (d) => <Badge value={d.category} tone="blue" /> },
          { key: "uploadedByName", label: "Uploaded By" },
          { key: "createdAt", label: "Date", render: (d) => fmtDate(d.createdAt) },
          {
            key: "_a",
            label: "",
            right: true,
            render: (d) => (
              <span className="flex justify-end gap-1">
                <Button small variant="ghost" aria-label="Download" onClick={() => download(`/documents/${d.id}/download`, d.fileName).catch((e) => toast(e.message, true))}>
                  <Download className="size-3.5" />
                </Button>
                {can("documents.manage") && (
                  <Button
                    small
                    variant="ghost"
                    className="text-danger"
                    aria-label="Delete document"
                    onClick={async () => (await confirm({ title: `Delete ${d.title}?`, action: "Delete", danger: true })) && api(`/documents/${d.id}`, { method: "DELETE" }).then(reload)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                )}
              </span>
            ),
          },
        ]}
      />
    </>
  );
}

function Messages({ id }: { id: string }) {
  const { data, error } = useFetch(`/messages?studentId=${id}&limit=100`);
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Spinner />;
  return (
    <DataTable
      empty="No messages sent to this student’s guardians"
      rows={data.items}
      columns={[
        { key: "createdAt", label: "Sent", render: (m) => <span className="whitespace-nowrap">{fmtDateTime(m.createdAt)}</span> },
        { key: "subject", label: "Message", render: (m) => <><span className="font-semibold">{m.subject}</span><span className="block max-w-md truncate text-xs text-muted">{m.body}</span></> },
        { key: "recipient", label: "To" },
        { key: "sentByName", label: "From" },
        { key: "topic", label: "Topic", render: (m) => <Badge value={m.topic} tone="blue" /> },
      ]}
    />
  );
}

export default function StudentPage() {
  const { id } = useParams<{ id: string }>();
  const { can } = useMe();
  const { data: s, error, reload } = useFetch<Row>(`/students/${id}`);
  const [tab, setTab] = useState("personal");
  if (error) return <ErrorBox error={error} retry={reload} />;
  if (!s) return <Spinner />;

  const tabs = [
    { id: "personal", label: "Personal Details" },
    { id: "guardians", label: "Parents" },
    { id: "history", label: "Academic History" },
    ...(can("attendance.view") ? [{ id: "attendance", label: "Attendance" }] : []),
    ...(can("finance.view") ? [{ id: "finance", label: "Finance" }] : []),
    ...(can("documents.view") ? [{ id: "documents", label: "Documents" }] : []),
    ...(can("messages.view") ? [{ id: "messages", label: "Messages" }] : []),
  ];

  return (
    <>
      <Link href="/students" className="no-print mb-3 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
        <ArrowLeft className="size-3.5" /> All students
      </Link>
      <PageHeader title={`${s.lastName} ${s.firstName}`} subtitle={`${s.regNo} · ${s.currentClass?.name ?? "No class"}`}>
        <Badge value={s.status} />
      </PageHeader>
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      <Card>
        {tab === "personal" && (
          <div className="space-y-6">
            <Section title="Student Information">
              <Info label="Registration Number" value={s.regNo} />
              <Info label="Gender" value={s.gender === "F" ? "Girl" : s.gender === "M" ? "Boy" : ""} />
              <Info label="Date of Birth" value={s.dateOfBirth && fmtDate(s.dateOfBirth)} />
              <Info label="Nationality" value={s.nationality} />
              <Info label="Class" value={s.currentClass ? `${s.currentClass.name} (${s.currentClass.level?.name})` : ""} />
              <Info label="Disability" value={s.disability} />
            </Section>
            <Section title="Place of Residence">
              <Info label="Province" value={s.province} />
              <Info label="District" value={s.district} />
              <Info label="Sector" value={s.sector} />
              <Info label="Cell" value={s.cell} />
              <Info label="Village" value={s.village} />
              {s.address && <Info label="Address (older records)" value={s.address} />}
            </Section>
            <Section title="Previous School">
              <Info label="School Name" value={s.previousSchool} />
              <Info label="SDMS Code" value={s.previousSchoolSdmsCode} />
              <Info label="Location" value={[s.previousSchoolSector, s.previousSchoolDistrict, s.previousSchoolProvince].filter(Boolean).join(", ")} />
            </Section>
            <Section title="Health & Personality">
              <Info label="Child’s Personality" value={s.personality} />
              <Info label="Chronic Illness" value={s.chronicIllness} />
              <Info label="Medical or Religious Diet" value={s.diet} />
              <Info label="Health Insurance" value={s.insurance} />
            </Section>
            <Section title="Declaration & Office Use">
              <Info label="Legal Representative" value={[s.legalRepresentative && label(s.legalRepresentative), s.legalRepresentativeName].filter(Boolean).join(" · ")} />
              <Info label="Date on the Form" value={s.registrationDate && fmtDate(s.registrationDate)} />
              <Info label="Information Prepared By" value={s.preparedBy} />
              <Info label="Registered in the MIS By" value={s.enteredBy?.fullName} />
              <Info label="Entered On" value={fmtDateTime(s.createdAt)} />
              <div className="sm:col-span-2 lg:col-span-3">
                <Info label="Notes" value={s.notes} />
              </div>
            </Section>
          </div>
        )}
        {tab === "guardians" && <Guardians student={s} reload={reload} />}
        {tab === "history" && (
          <DataTable
            empty="No enrollment history yet"
            rows={[...s.enrollments].sort((a: Row, b: Row) => b.academicYear.name.localeCompare(a.academicYear.name))}
            columns={[
              { key: "academicYear", label: "Academic Year", render: (e) => <span className="font-semibold">{e.academicYear.name}</span> },
              { key: "schoolClass", label: "Class", render: (e) => e.schoolClass.name },
              { key: "status", label: "Status", render: (e) => <Badge value={e.status} /> },
            ]}
          />
        )}
        {tab === "attendance" && <Attendance id={id} />}
        {tab === "finance" && <Finance id={id} />}
        {tab === "documents" && <Documents id={id} />}
        {tab === "messages" && <Messages id={id} />}
      </Card>
    </>
  );
}
