"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { type ApiError, api, download, fmtDate, fmtMoney, qs, today } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { AutoForm, FilterBar, Resource, type Row, useListQuery } from "@/components/resource";
import { Badge, Button, Card, DataTable, ErrorBox, Modal, PageHeader, Pagination, SOURCES, Select, Spinner, Stat, Tabs, useFeedback, useFetch } from "@/components/ui";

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
          { name: "method", label: "Methods", options: ["CASH", "BANK", "MOBILE_MONEY"] },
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
              { name: "method", label: "Method", type: "select", options: ["CASH", "BANK", "MOBILE_MONEY"], required: true },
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

function Fees() {
  const { can } = useMe();
  const { toast } = useFeedback();
  const [bulk, setBulk] = useState<Row | null>(null);
  return (
    <>
      <Resource
        embedded
        title=""
        endpoint="/fee-structures"
        noun="fee"
        write={["finance.manage"]}
        columns={[
          { key: "name", label: "Fee", sortable: true, render: (f) => <span className="font-semibold">{f.name}</span> },
          { key: "category", label: "Category", render: (f) => f.category || "—" },
          { key: "term", label: "Term", render: (f) => f.term?.name ?? "Any" },
          { key: "amount", label: "Amount", sortable: true, right: true, render: (f) => fmtMoney(f.amount) },
        ]}
        fields={[
          { name: "name", label: "Fee Name", required: true, placeholder: "Tuition – Primary" },
          { name: "category", label: "Category", type: "select", options: ["Tuition", "Transport", "Meals", "Uniform", "Registration", "Other"].map((c) => ({ value: c, label: c })) },
          { name: "amount", label: "Amount (RF)", type: "number", required: true },
          { name: "termId", label: "Term", type: "select", source: SOURCES.terms, from: (f) => f.term?.id },
        ]}
        toBody={(v) => ({ ...v, category: v.category || "Tuition" })}
        rowActions={(row) =>
          can("finance.manage") ? (
            <Button small variant="outline" onClick={() => setBulk(row)}>
              Charge a class
            </Button>
          ) : null
        }
      />
      {bulk && (
        <Modal title={`Charge “${bulk.name}” to a class`} onClose={() => setBulk(null)}>
          <p className="mb-4 text-muted">
            Adds {fmtMoney(bulk.amount)} to the account of every active student in the class. Students already charged this fee for the same term are skipped.
          </p>
          <AutoForm
            fields={[
              { name: "classId", label: "Class", type: "select", source: SOURCES.classes, required: true },
              { name: "dueDate", label: "Due Date", type: "date" },
            ]}
            submitLabel="Charge students"
            onCancel={() => setBulk(null)}
            onSubmit={async (v) => {
              const r = await api("/finance/charges/bulk", { method: "POST", body: { ...v, feeStructureId: bulk.id } });
              toast(`${r.charged} student(s) charged${r.skipped ? `, ${r.skipped} already charged` : ""}`);
              setBulk(null);
            }}
          />
        </Modal>
      )}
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
