"use client";

import { useState } from "react";
import { type ApiError, api, fmtDate, qs, today } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { type Row } from "@/components/resource";
import { Register, type RegisterRow } from "@/components/register";
import { Badge, Button, Card, DataTable, Empty, ErrorBox, Field, PageHeader, SOURCES, Select, Spinner, Stat, Tabs, inputClass, useFeedback, useFetch, useSynced } from "@/components/ui";

const STATUSES = ["PRESENT", "ABSENT", "LATE", "EXCUSED"];

function Record() {
  const { can } = useMe();
  const { toast } = useFeedback();
  const anyClass = can("academics.manage");
  const mine = useFetch<Row[]>(anyClass ? null : "/marks/my-assignments");
  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [date, setDate] = useState(today());
  const [lesson, setLesson] = useState("1");
  const [busy, setBusy] = useState(false);

  // A teacher picks among the classes assigned to them, then among the subjects they teach in that class.
  const assigned = mine.data ?? [];
  const myClasses = [...new Map(assigned.map((a) => [a.schoolClass.id, a.schoolClass.name])).entries()].map(([value, label]) => ({ value, label }));
  const mySubjects = assigned.filter((a) => a.schoolClass.id === classId).map((a) => ({ value: a.subject.id, label: a.subject.name }));
  const cls = classId;
  const sub = anyClass || mySubjects.some((s) => s.value === subjectId) ? subjectId : "";
  const register = useFetch(cls && date ? `/attendance/lesson${qs({ classId: cls, date, lesson })}` : null);

  const [rows, setRows] = useSynced(register.data, (d) => d.rows.map((r: Row): RegisterRow => ({ id: r.studentId, name: r.name, sub: r.regNo, status: r.status, note: r.note })), [] as RegisterRow[]);

  async function save() {
    setBusy(true);
    try {
      await api("/attendance/lesson", { method: "POST", body: { classId: cls, subjectId: sub, date, lesson: Number(lesson), rows: rows.map((r) => ({ studentId: r.id, status: r.status, note: r.note })) } });
      toast("Attendance saved");
      register.reload();
    } catch (e) {
      toast((e as ApiError).message, true);
    } finally {
      setBusy(false);
    }
  }

  const absent = rows.filter((r) => r.status === "ABSENT").length;

  return (
    <Card>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {anyClass ? (
          <>
            <Field label="Class">
              <Select value={classId} onChange={setClassId} source={SOURCES.classes} />
            </Field>
            <Field label="Subject">
              <Select value={subjectId} onChange={setSubjectId} source={SOURCES.subjects} />
            </Field>
          </>
        ) : (
          <>
            <Field label="Class" hint={mine.data && !myClasses.length ? "No class is assigned to you for the current academic year." : undefined}>
              <Select
                value={classId}
                onChange={(v) => {
                  setClassId(v);
                  const subjects = assigned.filter((a) => a.schoolClass.id === v);
                  setSubjectId(subjects.length === 1 ? subjects[0].subject.id : "");
                }}
                options={myClasses}
                placeholder="Your classes…"
              />
            </Field>
            <Field label="Subject" hint={classId ? undefined : "Choose the class first"}>
              <Select value={sub} onChange={setSubjectId} options={mySubjects} placeholder="Your subjects in this class…" />
            </Field>
          </>
        )}
        <Field label="Date">
          <input type="date" className={inputClass} max={today()} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Lesson of the Day">
          <Select value={lesson} onChange={setLesson} placeholder={null} options={["1", "2", "3", "4", "5", "6", "7", "8"].map((v) => ({ value: v, label: `Lesson ${v}` }))} />
        </Field>
      </div>
      {!cls ? (
        <Empty title="Choose the class you are teaching" />
      ) : register.error ? (
        <ErrorBox error={register.error} retry={register.reload} />
      ) : !register.data ? (
        <Spinner />
      ) : !rows.length ? (
        <Empty title="This class has no active students" />
      ) : (
        <>
          {register.data.recorded && (
            <p className="mb-3 rounded-md bg-tint/70 px-3 py-2 text-xs">
              Already recorded by <span className="font-semibold">{register.data.teacher}</span> for {register.data.subject?.name}. Saving updates the register.
            </p>
          )}
          <Register rows={rows} statuses={STATUSES} onChange={(id, patch) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)))} />
          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-muted">
              {rows.length - absent} present or late · <span className={absent ? "font-semibold text-danger" : ""}>{absent} absent</span>
            </p>
            {!sub && <p className="text-xs font-semibold text-warn">Choose the subject to save.</p>}
            <Button loading={busy} disabled={!sub} onClick={save}>
              Save attendance
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}

function HistoryView() {
  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [status, setStatus] = useState("");
  const [lesson, setLesson] = useState("");
  const [search, setSearch] = useState("");
  // The last 30 days to start with, so the report opens with something to read.
  const [from, setFrom] = useState(() => new Date(Date.now() - 30 * 86400_000).toLocaleDateString("en-CA"));
  const [to, setTo] = useState(today());
  const ready = !!classId || !!from || !!to;
  const { data, error, reload } = useFetch(ready ? `/attendance/history${qs({ classId, subjectId, teacherId, status, lesson, search: search.trim(), from, to })}` : null);
  const clear = () => {
    setClassId("");
    setSubjectId("");
    setTeacherId("");
    setStatus("");
    setLesson("");
    setSearch("");
  };
  return (
    <>
      <Card className="mb-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Class">
            <Select value={classId} onChange={setClassId} source={SOURCES.classes} placeholder="All classes" />
          </Field>
          <Field label="Subject">
            <Select value={subjectId} onChange={setSubjectId} source={SOURCES.subjects} placeholder="All subjects" />
          </Field>
          <Field label="Teacher">
            <Select value={teacherId} onChange={setTeacherId} source={SOURCES.teachers} placeholder="All teachers" />
          </Field>
          <Field label="Status">
            <Select value={status} onChange={setStatus} options={STATUSES.map((s) => ({ value: s, label: s[0] + s.slice(1).toLowerCase() }))} placeholder="All statuses" />
          </Field>
          <Field label="From">
            <input type="date" className={inputClass} value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label="To">
            <input type="date" className={inputClass} value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
          </Field>
          <Field label="Lesson of the Day">
            <Select value={lesson} onChange={setLesson} options={["1", "2", "3", "4", "5", "6", "7", "8"].map((v) => ({ value: v, label: `Lesson ${v}` }))} placeholder="All lessons" />
          </Field>
          <Field label="Student">
            <input className={inputClass} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or registration number" />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted">For one student’s full history, open the student’s profile and choose the Attendance tab.</p>
          {(classId || subjectId || teacherId || status || lesson || search) && (
            <Button small variant="outline" onClick={clear}>
              Clear filters
            </Button>
          )}
        </div>
      </Card>
      {!ready ? (
        <Card>
          <Empty title="Choose a class or a period to see the attendance report" />
        </Card>
      ) : error ? (
        <ErrorBox error={error} retry={reload} />
      ) : !data ? (
        <Spinner />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Present" value={data.totals.PRESENT} />
            <Stat label="Absent" value={data.totals.ABSENT} tone={data.totals.ABSENT ? "warn" : undefined} />
            <Stat label="Late" value={data.totals.LATE} />
            <Stat label="Excused" value={data.totals.EXCUSED} />
          </div>
          <Card title="By Student">
            <DataTable
              rowKey="studentId"
              rows={data.students}
              empty="No attendance recorded in this period"
              columns={[
                { key: "name", label: "Student", render: (s) => <span className="font-semibold">{s.name}</span> },
                { key: "lessons", label: "Lessons", right: true },
                { key: "PRESENT", label: "Present", right: true },
                { key: "ABSENT", label: "Absent", right: true },
                { key: "LATE", label: "Late", right: true },
                { key: "EXCUSED", label: "Excused", right: true },
                { key: "rate", label: "Attendance", right: true, render: (s) => <span className={s.rate < 80 ? "font-semibold text-danger" : "font-semibold"}>{s.rate}%</span> },
              ]}
            />
          </Card>
          <Card title="Recent Records">
            <DataTable
              rows={data.records}
              empty="No records"
              columns={[
                { key: "date", label: "Date", render: (r) => fmtDate(r.date) },
                { key: "lesson", label: "Lesson" },
                { key: "student", label: "Student" },
                { key: "className", label: "Class" },
                { key: "subject", label: "Subject" },
                { key: "teacher", label: "Teacher" },
                { key: "status", label: "Status", render: (r) => <Badge value={r.status} /> },
                { key: "note", label: "Note", render: (r) => r.note || "—" },
              ]}
            />
          </Card>
        </div>
      )}
    </>
  );
}

export default function AttendancePage() {
  const { can } = useMe();
  const record = can("attendance.record");
  const view = can("attendance.view");
  // The permissions arrive a moment after the page: until the user picks a tab, it follows them.
  const [picked, setTab] = useState<"record" | "history" | null>(null);
  const tab = picked ?? (record ? "record" : "history");
  return (
    <>
      <PageHeader title="Student Attendance" subtitle="Recorded per lesson by the teacher teaching the class, and kept as permanent history." />
      {record && view && (
        <Tabs
          tabs={[
            { id: "record", label: "Record Attendance" },
            { id: "history", label: "Reports & History" },
          ]}
          value={tab}
          onChange={setTab}
        />
      )}
      {tab === "record" ? <Record /> : <HistoryView />}
    </>
  );
}
