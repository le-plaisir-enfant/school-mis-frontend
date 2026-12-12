"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { type ApiError, api, download, fmtDate, fmtMoney, qs, today } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { FEE_CATEGORIES, FEE_FREQUENCIES, PAYMENT_METHODS, SCHOOL_ACCOUNTS } from "@/lib/school";
import { AutoForm, FilterBar, Resource, type Row, useListQuery } from "@/components/resource";
import { Badge, Button, Card, DataTable, ErrorBox, Field, Modal, PageHeader, Pagination, SOURCES, Select, Spinner, Stat, Tabs, inputClass, useFeedback, useFetch } from "@/components/ui";

const EXPENSE_CATEGORIES = ["Salaries", "Utilities", "Supplies", "Maintenance", "Transport", "Food", "Events", "Other"].map((c) => ({ value: c, label: c }));
const students = { url: "/students?limit=500&status=ACTIVE", label: (s: Row) => `${s.lastName} ${s.firstName} · ${s.regNo}` };

function Overview() {
  const [yearId, setYearId] = useState("");
  const { data, error, loading, reload } = useFetch(`/finance/summary${qs({ academicYearId: yearId })}`);
  if (error) return <ErrorBox error={error} retry={reload} />;
  if (!data) return <Spinner />;
  const max = Math.max(1, ...data.monthly.flatMap((m: Row) => [m.income, m.expenses]));
  return (
    <div className="space-y-5">
      <Select aria-label="Academic year" className="w-56" value={yearId || data.academicYear.id} onChange={setYearId} source={SOURCES.years} placeholder={null} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Income (fees collected)" value={fmtMoney(data.income)} tone="ok" />
        <Stat label="Expenses" value={fmtMoney(data.expenses)} />
        <Stat label="Net Balance" value={fmtMoney(data.net)} tone={data.net < 0 ? "warn" : undefined} />
        <Stat label="Outstanding Fees" value={fmtMoney(data.outstanding)} tone={data.outstanding > 0 ? "warn" : undefined} />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Income and Expenses by Month">
          {data.monthly.length ? (
            <>
              <ul className="space-y-3">
                {data.monthly.map((m: Row) => (
                  <li key={m.month}>
                    <p className="mb-1 text-xs font-semibold text-navy">{new Date(`${m.month}-01`).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</p>
                    {[
                      ["Income", m.income, "bg-brand"],
                      ["Expenses", m.expenses, "bg-warn"],
                    ].map(([name, value, colour]) => (
                      <div key={name as string} className="mb-1 flex items-center gap-2">
                        <span className="w-16 text-[11px] text-muted">{name}</span>
                        <div className="h-3 flex-1 overflow-hidden rounded-sm bg-tint">
                          <div className={`h-full ${colour}`} style={{ width: `${((value as number) / max) * 100}%` }} />
                        </div>
                        <span className="w-28 text-right text-xs font-semibold tabular-nums">{fmtMoney(value as number)}</span>
                      </div>
                    ))}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-muted">No payments or expenses recorded in this academic year.</p>
          )}
        </Card>
        <Card title="Budget vs Actual Expenditure">
          <DataTable
            rowKey="category"
            rows={data.budget}
            empty="No budget planned yet"
            emptyHint="Plan amounts per category in the Budgets tab."
            columns={[
              { key: "category", label: "Category", render: (b) => <span className="font-semibold">{b.category}</span> },
              { key: "planned", label: "Planned", right: true, render: (b) => fmtMoney(b.planned) },
              { key: "actual", label: "Actual", right: true, render: (b) => fmtMoney(b.actual) },
              { key: "variance", label: "Remaining", right: true, render: (b) => <span className={b.variance < 0 ? "font-semibold text-danger" : "font-semibold text-ok"}>{fmtMoney(b.variance)}</span> },
            ]}
          />
        </Card>
      </div>
    </div>
  );
}

function Balances() {
  const { toast } = useFeedback();
  const [classId, setClassId] = useState("");
  const [owing, setOwing] = useState(false);
  const query = qs({ classId, owing: owing || undefined });
  const { data, error, loading, reload } = useFetch(`/finance/balances${query}`);
  return (
    <Card>
      <div className="no-print mb-3 flex flex-wrap items-center gap-3">
        <Select aria-label="Class" className="w-48" value={classId} onChange={setClassId} source={SOURCES.classes} placeholder="All classes" />
        <label className="flex items-center gap-2 font-semibold text-navy">
          <input type="checkbox" className="size-4 accent-brand" checked={owing} onChange={(e) => setOwing(e.target.checked)} />
          Only students with a balance
        </label>
        <Button variant="outline" className="ml-auto" onClick={() => download(`/finance/balances/export${query}`, "student-balances.csv").catch((e) => toast(e.message, true))}>
          <Download className="size-4" /> Export CSV
        </Button>
      </div>
      {error ? (
        <ErrorBox error={error} retry={reload} />
      ) : !data ? (
        <Spinner />
      ) : (
        <>
          <div className="mb-4 grid grid-cols-3 gap-3">
            <Stat label="Charged" value={fmtMoney(data.charged)} />
            <Stat label="Paid" value={fmtMoney(data.paid)} tone="ok" />
            <Stat label="Outstanding" value={fmtMoney(data.outstanding)} tone={data.outstanding > 0 ? "warn" : undefined} />
          </div>
          <DataTable
            rows={data.rows}
            empty="No students match"
            columns={[
              { key: "regNo", label: "Reg. No." },
              {
                key: "name",
                label: "Student",
                render: (r) => (
                  <Link href={`/students/${r.id}`} className="font-semibold text-brand hover:underline" title="Open the student’s financial record">
                    {r.name}
                  </Link>
                ),
              },
              { key: "className", label: "Class", render: (r) => r.className ?? "—" },
              { key: "charged", label: "Charged", right: true, render: (r) => fmtMoney(r.charged) },
              { key: "paid", label: "Paid", right: true, render: (r) => fmtMoney(r.paid) },
              { key: "balance", label: "Balance", right: true, render: (r) => <span className={r.balance > 0 ? "font-semibold text-danger" : "font-semibold"}>{fmtMoney(r.balance)}</span> },
            ]}
          />
        </>
      )}
    </Card>
  );
}

function Payments() {
  const { can } = useMe();
  const { toast } = useFeedback();
  const list = useListQuery();
  const { data, error, loading, reload } = useFetch(`/finance/payments${list.query}`);
  const [adding, setAdding] = useState(false);
  return (
    <Card>
      <FilterBar
        list={list}
        filters={[
          { name: "method", label: "Methods", options: PAYMENT_METHODS },
          { name: "from", label: "From", type: "date" },
          { name: "to", label: "To", type: "date" },
        ]}
      >
        {can("finance.manage") && (
          <Button className="ml-auto" onClick={() => setAdding(true)}>
            Record payment
          </Button>
        )}
      </FilterBar>
      {error ? (
        <ErrorBox error={error} retry={reload} />
      ) : loading && !data ? (
        <Spinner />
      ) : (
        <>
          <DataTable
            rows={data?.items ?? []}
            empty="No payments recorded"
            columns={[
              { key: "receiptNo", label: "Receipt", render: (p) => <span className="font-semibold">{p.receiptNo}</span> },
              { key: "paidOn", label: "Date", render: (p) => fmtDate(p.paidOn) },
              {
                key: "student",
                label: "Student",
                render: (p) => (
                  <Link href={`/students/${p.student.id}`} className="text-brand hover:underline">
                    {p.student.lastName} {p.student.firstName}
                  </Link>
                ),
              },
              { key: "class", label: "Class", render: (p) => p.student.currentClass?.name ?? "—" },
              { key: "method", label: "Method", render: (p) => <Badge value={p.method} tone="blue" /> },
              { key: "account", label: "Account", render: (p) => p.account || "—" },
              { key: "reference", label: "Reference", render: (p) => p.reference || "—" },
              { key: "receivedByName", label: "Received By" },
              { key: "amount", label: "Amount", right: true, render: (p) => (p.voided ? <span title={p.voidReason}><span className="text-muted line-through">{fmtMoney(p.amount)}</span> <Badge value="VOIDED" /></span> : fmtMoney(p.amount)) },
            ]}
          />
          <Pagination page={data?.page ?? 1} limit={data?.limit ?? 20} total={data?.total ?? 0} onPage={list.setPage} />
        </>
      )}
      {adding && (
        <Modal title="Record payment" onClose={() => setAdding(false)}>
          <AutoForm
            initial={{ paidOn: today(), method: "CASH" }}
            fields={[
              { name: "studentId", label: "Student", type: "select", source: students, required: true, wide: true },
              { name: "amount", label: "Amount (RF)", type: "number", required: true },
              { name: "paidOn", label: "Payment Date", type: "date", required: true },
              { name: "method", label: "Method", type: "select", options: PAYMENT_METHODS, required: true },
              { name: "account", label: "Paid Into (bank account)", type: "select", options: SCHOOL_ACCOUNTS, hint: "For bank payments" },
              { name: "reference", label: "Reference / Slip No." },
              { name: "note", label: "Note", wide: true },
            ]}
            submitLabel="Record payment"
            onCancel={() => setAdding(false)}
            onSubmit={async (v) => {
              const r = await api("/finance/payments", { method: "POST", body: v });
              toast(`Payment recorded · receipt ${r.receiptNo}`);
              setAdding(false);
              reload();
            }}
          />
        </Modal>
      )}
    </Card>
  );
}

/** True when a fee applies to a class: an empty list of levels means every class. */
const appliesTo = (fee: Row, levelName?: string) => !fee.section || (!!levelName && String(fee.section).split(",").map((s) => s.trim()).includes(levelName));
const frequencyLabel = (f: Row) => FEE_FREQUENCIES.find((x) => x.value === f.frequency)?.label ?? "Once a year";

/** Charge several fees to every active student of a class in one go. */
function ChargeClass({ preselect, onClose }: { preselect?: string; onClose: () => void }) {
  const { toast } = useFeedback();
  const fees = useFetch<{ items: Row[] }>("/fee-structures?limit=200&sort=createdAt&dir=asc");
  const classes = useFetch<{ items: Row[] }>(SOURCES.classes.url);
  const terms = useFetch<{ items: Row[] }>(SOURCES.terms.url);
  const [classId, setClassId] = useState("");
  const [termId, setTermId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [picked, setPicked] = useState<string[]>(preselect ? [preselect] : []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const all = fees.data?.items ?? [];
  const level = classes.data?.items.find((c) => c.id === classId)?.level?.name as string | undefined;
  const term = termId || terms.data?.items.find((t) => t.isCurrent)?.id || "";
  const chosen = all.filter((f) => picked.includes(f.id));
  const total = chosen.reduce((a, f) => a + Number(f.amount), 0);

  function chooseClass(id: string) {
    setClassId(id);
    setError("");
    // Suggest the fees of that level; the accountant can still tick or untick any of them.
    const name = classes.data?.items.find((c) => c.id === id)?.level?.name;
    if (!preselect) setPicked(id ? all.filter((f) => appliesTo(f, name)).map((f) => f.id) : []);
  }

  async function submit() {
    if (!classId || !picked.length) return setError("Choose a class and at least one fee");
    setBusy(true);
    setError("");
    try {
      const r = await api("/finance/charges/bulk", { method: "POST", body: { classId, feeStructureIds: picked, termId: term || undefined, dueDate: dueDate || undefined } });
      toast(r.charged ? `${r.charged} charge(s) added for ${r.students} student(s)${r.skipped ? `, ${r.skipped} already charged` : ""}` : "Nothing added: these students were already charged these fees");
      onClose();
    } catch (e) {
      setError((e as ApiError).message);
      setBusy(false);
    }
  }

  return (
    <Modal wide title="Charge fees to a class" onClose={onClose}>
      <p className="mb-4 text-muted">Adds the ticked fees to the account of every active student in the class. A student already charged a fee for the same term or year is skipped, so it is safe to run again.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Class" required>
          <Select value={classId} onChange={chooseClass} source={SOURCES.classes} />
        </Field>
        <Field label="Term" hint="Used for fees paid every term">
          <Select value={term} onChange={setTermId} source={SOURCES.terms} />
        </Field>
        <Field label="Due Date">
          <input type="date" className={inputClass} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </Field>
      </div>
      {!fees.data ? (
        <Spinner />
      ) : (
        <ul className="mt-4 max-h-72 divide-y divide-line overflow-y-auto rounded-md border border-line">
          {all.map((f) => {
            const fits = !classId || appliesTo(f, level);
            return (
              <li key={f.id}>
                <label className={`flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-tint/50 ${fits ? "" : "opacity-50"}`}>
                  <input
                    type="checkbox"
                    className="size-4 accent-brand"
                    checked={picked.includes(f.id)}
                    onChange={(e) => setPicked((p) => (e.target.checked ? [...p, f.id] : p.filter((x) => x !== f.id)))}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="font-semibold">{f.name}</span>
                    <span className="block text-[11px] text-muted">
                      {frequencyLabel(f)} · {f.section ? String(f.section).replace(/,/g, ", ") : "All classes"}
                    </span>
                  </span>
                  <span className="font-semibold tabular-nums">{fmtMoney(f.amount)}</span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-3 flex justify-between font-bold text-navy">
        <span>Total per student ({chosen.length} fee{chosen.length === 1 ? "" : "s"})</span>
        <span className="tabular-nums">{fmtMoney(total)}</span>
      </p>
      {error && (
        <div className="mt-3">
          <ErrorBox error={error} />
        </div>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button loading={busy} onClick={submit}>
          Charge students
        </Button>
      </div>
    </Modal>
  );
}

function Fees() {
  const { can } = useMe();
  const [charging, setCharging] = useState<{ feeId?: string } | null>(null);
  return (
    <>
      <Resource
        embedded
        title=""
        endpoint="/fee-structures"
        noun="fee"
        write={["finance.manage"]}
        defaults={{ limit: 50 }}
        filters={[
          { name: "frequency", label: "Frequencies", options: FEE_FREQUENCIES },
          { name: "category", label: "Categories", options: FEE_CATEGORIES },
        ]}
        columns={[
          { key: "name", label: "Fee", sortable: true, render: (f) => <span className="font-semibold">{f.name}</span> },
          { key: "category", label: "Category", render: (f) => f.category || "—" },
          { key: "section", label: "Applies To", render: (f) => (f.section ? String(f.section).replace(/,/g, ", ") : "All classes") },
          { key: "frequency", label: "Charged", render: (f) => (f.term ? f.term.name : frequencyLabel(f)) },
          { key: "amount", label: "Amount", sortable: true, right: true, render: (f) => fmtMoney(f.amount) },
        ]}
        fields={[
          { name: "name", label: "Fee Name", required: true, placeholder: "School fees (P1-P3)" },
          { name: "category", label: "Category", type: "select", options: FEE_CATEGORIES },
          { name: "amount", label: "Amount (RF)", type: "number", required: true },
          { name: "frequency", label: "Charged", type: "select", options: FEE_FREQUENCIES, required: true, from: (f) => f.frequency ?? "TERMLY" },
          { name: "section", label: "Applies To (levels)", wide: true, placeholder: "P4,P5", hint: "Level names separated by commas, e.g. Nursery 1,Nursery 2 or P4,P5. Leave empty for all classes." },
        ]}
        toBody={(v) => ({ ...v, category: v.category || "Tuition", section: String(v.section ?? "").split(",").map((s: string) => s.trim()).filter(Boolean).join(",") })}
        headerActions={() =>
          can("finance.manage") ? (
            <Button variant="outline" onClick={() => setCharging({})}>
              Charge a class
            </Button>
          ) : null
        }
        rowActions={(row) =>
          can("finance.manage") ? (
            <Button small variant="outline" onClick={() => setCharging({ feeId: row.id })}>
              Charge
            </Button>
          ) : null
        }
      />
      <Card title="Where parents pay" className="mt-5">
        <ul className="grid gap-2 sm:grid-cols-2">
          {SCHOOL_ACCOUNTS.map((a) => (
            <li key={a.value} className="rounded-md bg-tint/60 px-3 py-2 font-semibold tabular-nums text-navy">
              {a.label}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted">Transport is paid per term into the transport account.</p>
      </Card>
      {charging && <ChargeClass preselect={charging.feeId} onClose={() => setCharging(null)} />}
    </>
  );
}

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "balances", label: "Student Balances" },
  { id: "payments", label: "Payments" },
  { id: "fees", label: "Fee Structures" },
  { id: "expenses", label: "Expenses" },
  { id: "budgets", label: "Budgets" },
] as const;

export default function FinancePage() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("overview");
  return (
    <>
      <PageHeader title="Finance" subtitle="Fees, payments, balances, expenses and budgets. Every change is recorded in the audit log." />
      <Tabs tabs={[...TABS]} value={tab} onChange={setTab} />
      {tab === "overview" && <Overview />}
      {tab === "balances" && <Balances />}
      {tab === "payments" && <Payments />}
      {tab === "fees" && <Fees />}
      {tab === "expenses" && (
        <Resource
          embedded
          title=""
          endpoint="/expenses"
          noun="expense"
          write={["expenses.manage"]}
          filters={[{ name: "category", label: "Categories", options: EXPENSE_CATEGORIES }]}
          columns={[
            { key: "date", label: "Date", sortable: true, render: (e) => fmtDate(e.date) },
            { key: "description", label: "Description", render: (e) => <span className="font-semibold">{e.description}</span> },
            { key: "category", label: "Category", sortable: true },
            { key: "payee", label: "Paid To", render: (e) => e.payee || "—" },
            { key: "recordedByName", label: "Recorded By" },
            { key: "amount", label: "Amount", sortable: true, right: true, render: (e) => fmtMoney(e.amount) },
          ]}
          fields={[
            { name: "description", label: "Description", required: true, wide: true },
            { name: "category", label: "Category", type: "select", options: EXPENSE_CATEGORIES, required: true },
            { name: "amount", label: "Amount (RF)", type: "number", required: true },
            { name: "date", label: "Date", type: "date", required: true, from: (e) => e.date ?? today() },
            { name: "payee", label: "Paid To" },
          ]}
        />
      )}
      {tab === "budgets" && (
        <Resource
          embedded
          title=""
          endpoint="/budgets"
          noun="budget line"
          write={["budgets.manage"]}
          searchable={false}
          filters={[{ name: "academicYearId", label: "Years", source: SOURCES.years }]}
          columns={[
            { key: "category", label: "Category", render: (b) => <span className="font-semibold">{b.category}</span> },
            { key: "academicYear", label: "Academic Year", render: (b) => b.academicYear?.name },
            { key: "note", label: "Note", render: (b) => b.note || "—" },
            { key: "plannedAmount", label: "Planned", right: true, render: (b) => fmtMoney(b.plannedAmount) },
          ]}
          fields={[
            { name: "category", label: "Category", type: "select", options: EXPENSE_CATEGORIES, required: true },
            { name: "academicYearId", label: "Academic Year", type: "select", source: SOURCES.years, required: true, from: (b) => b.academicYear?.id },
            { name: "plannedAmount", label: "Planned Amount (RF)", type: "number", required: true },
            { name: "note", label: "Note" },
          ]}
        />
      )}
    </>
  );
}
