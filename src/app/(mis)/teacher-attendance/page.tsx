"use client";

import { useState } from "react";
import { type ApiError, api, fmtDate, fmtDateTime, qs, today } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { type Row } from "@/components/resource";
import { Register, type RegisterRow } from "@/components/register";
import { Badge, Button, Card, DataTable, Empty, ErrorBox, Field, PageHeader, SOURCES, Select, Spinner, Stat, Tabs, inputClass, useFeedback, useFetch, useSynced } from "@/components/ui";

const STATUSES = ["PRESENT", "ABSENT", "LATE", "PERMISSION"];

function Daily() {
  const { can } = useMe();
  const { toast } = useFeedback();
  const [date, setDate] = useState(today());
  const [busy, setBusy] = useState(false);
  const day = useFetch(date ? `/teacher-attendance/day?date=${date}` : null);
  const manage = can("teacher_attendance.manage");

  const [rows, setRows] = useSynced(day.data, (d) => d.rows.map((r: Row): RegisterRow => ({ id: r.teacherId, name: r.name, sub: r.recorded ? `Marked ${fmtDateTime(r.recordedAt)}${r.recordedByName ? ` by ${r.recordedByName}` : ""}` : "Not marked yet", status: r.status, note: r.note })), [] as RegisterRow[]);

  async function save() {
    setBusy(true);
    try {
      await api("/teacher-attendance/day", { method: "POST", body: { date, rows: rows.map((r) => ({ teacherId: r.id, status: r.status, note: r.note })) } });
      toast("Teacher attendance saved");
      day.reload();
    } catch (e) {
      toast((e as ApiError).message, true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <Field label="Date">
          <input type="date" className={`${inputClass} w-44!`} max={today()} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        {day.data && <p className="text-xs text-muted">{day.data.recorded ? "Attendance for this day is recorded. The date and time of each mark is kept." : "Not recorded yet. Everyone is marked present until you change it."}</p>}
      </div>
      {day.error ? (
        <ErrorBox error={day.error} retry={day.reload} />
      ) : !day.data ? (
        <Spinner />
      ) : !rows.length ? (
        <Empty title="No teacher accounts yet" hint="Teachers appear here once their user accounts are created." />
      ) : (
        <>
          <Register rows={rows} statuses={STATUSES} readOnly={!manage} onChange={(id, patch) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)))} />
          {manage && (
            <div className="mt-4 flex justify-end">
              <Button loading={busy} onClick={save}>
                Save attendance
              </Button>
            </div>
          )}
        </>
      )}
    </Card>
  );
}

function Monthly() {
  const [month, setMonth] = useState(today().slice(0, 7));
  const { data, error, loading, reload } = useFetch(month ? `/teacher-attendance/monthly?month=${month}` : null);
  return (
    <>
      <Card className="mb-5">
        <Field label="Month">
          <input type="month" className={`${inputClass} w-44!`} value={month} onChange={(e) => setMonth(e.target.value)} />
        </Field>
      </Card>
      {error ? (
        <ErrorBox error={error} retry={reload} />
      ) : !data ? (
        <Spinner />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Days Present" value={data.totals.PRESENT} />
            <Stat label="Absences" value={data.totals.ABSENT} tone={data.totals.ABSENT ? "warn" : undefined} />
            <Stat label="Late Arrivals" value={data.totals.LATE} />
            <Stat label="Approved Permissions" value={data.totals.PERMISSION} />
          </div>
          <Card title="Monthly Statistics" action={<Button small variant="outline" onClick={() => window.print()}>Print</Button>}>
            <DataTable
              rowKey="teacherId"
              rows={data.teachers}
              empty="No teachers"
              columns={[
                { key: "name", label: "Teacher", render: (t) => <span className="font-semibold">{t.name}</span> },
                { key: "days", label: "Days Recorded", right: true },
                { key: "PRESENT", label: "Present", right: true },
                { key: "ABSENT", label: "Absent", right: true, render: (t) => <span className={t.ABSENT ? "font-semibold text-danger" : ""}>{t.ABSENT}</span> },
                { key: "LATE", label: "Late", right: true },
                { key: "PERMISSION", label: "Permission", right: true },
              ]}
            />
          </Card>
        </div>
      )}
    </>
  );
}

/** Every mark with the date and time it was made and by whom. */
function Log() {
  const [from, setFrom] = useState(() => new Date(Date.now() - 30 * 86400_000).toLocaleDateString("en-CA"));
  const [to, setTo] = useState(today());
  const [teacherId, setTeacherId] = useState("");
  const [status, setStatus] = useState("");
  const { data, error, reload } = useFetch(`/teacher-attendance/log${qs({ from, to, teacherId, status })}`);
  return (
    <>
      <Card className="mb-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="From">
            <input type="date" className={inputClass} value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label="To">
            <input type="date" className={inputClass} value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
          </Field>
          <Field label="Teacher">
            <Select value={teacherId} onChange={setTeacherId} source={SOURCES.teachers} placeholder="All teachers" />
          </Field>
          <Field label="Status">
            <Select value={status} onChange={setStatus} options={STATUSES.map((s) => ({ value: s, label: s[0] + s.slice(1).toLowerCase() }))} placeholder="All statuses" />
          </Field>
        </div>
      </Card>
      {error ? (
        <ErrorBox error={error} retry={reload} />
      ) : !data ? (
        <Spinner />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Present" value={data.totals.PRESENT} />
            <Stat label="Absent" value={data.totals.ABSENT} tone={data.totals.ABSENT ? "warn" : undefined} />
            <Stat label="Late" value={data.totals.LATE} />
            <Stat label="Permission" value={data.totals.PERMISSION} />
          </div>
          <Card title="Attendance Records" action={<Button small variant="outline" onClick={() => window.print()}>Print</Button>}>
            <DataTable
              rows={data.records}
              empty="No teacher attendance was recorded in this period"
              columns={[
                { key: "date", label: "Day", render: (r) => <span className="whitespace-nowrap">{fmtDate(r.date)}</span> },
                { key: "teacher", label: "Teacher", render: (r) => <span className="font-semibold">{r.teacher}</span> },
                { key: "status", label: "Status", render: (r) => <Badge value={r.status} /> },
                { key: "note", label: "Note", render: (r) => r.note || "—" },
                { key: "recordedAt", label: "Marked On (Date and Time)", render: (r) => <span className="whitespace-nowrap tabular-nums">{fmtDateTime(r.recordedAt)}</span> },
                { key: "recordedByName", label: "Marked By", render: (r) => r.recordedByName || "—" },
              ]}
            />
          </Card>
        </div>
      )}
    </>
  );
}

export default function TeacherAttendancePage() {
  const [tab, setTab] = useState<"daily" | "log" | "monthly">("daily");
  return (
    <>
      <PageHeader title="Teacher Attendance" subtitle="Daily attendance of teachers with the time each mark was made, approved absences, and monthly statistics." />
      <Tabs
        tabs={[
          { id: "daily", label: "Daily Register" },
          { id: "log", label: "Records & Times" },
          { id: "monthly", label: "Monthly Report" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "daily" ? <Daily /> : tab === "log" ? <Log /> : <Monthly />}
    </>
  );
}
