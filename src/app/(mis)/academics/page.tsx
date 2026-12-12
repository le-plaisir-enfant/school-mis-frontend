"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { type ApiError, api, fmtDate, label } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { Resource, type Row } from "@/components/resource";
import { Badge, Button, ErrorBox, Field, Modal, PageHeader, SOURCES, Select, Spinner, Tabs, useFeedback, useFetch } from "@/components/ui";

const SECTIONS = ["BABY_CARE", "NURSERY", "LOWER_PRIMARY", "UPPER_PRIMARY"];
const TABS = [
  { id: "classes", label: "Classes" },
  { id: "levels", label: "Levels" },
  { id: "subjects", label: "Subjects" },
  { id: "assignments", label: "Teacher Assignments" },
  { id: "years", label: "Academic Years" },
  { id: "terms", label: "Terms" },
] as const;
type TabId = (typeof TABS)[number]["id"];
const write = ["academics.manage"];
const current = (r: { isCurrent: boolean }) => (r.isCurrent ? <Badge value="CURRENT" tone="green" /> : "—");
const zero = (v: unknown) => (v === "" ? 0 : v);

/** The school's report booklets; a level's booklet decides its lessons and their maximum marks. */
const BOOKLETS = [
  { value: "CRECHE", label: "Crèche" },
  { value: "N1_N2", label: "Nursery 1 and 2" },
  { value: "N3", label: "Nursery 3" },
  { value: "P1", label: "Primary 1" },
  { value: "P2_P3", label: "Primary 2 and 3" },
  { value: "P4_P6", label: "Primary 4, 5 and 6" },
];

function Checks({ items, value, onChange, empty }: { items: { id: string; name: string }[]; value: string[]; onChange: (v: string[]) => void; empty: string }) {
  if (!items.length) return <p className="text-xs text-muted">{empty}</p>;
  return (
    <div className="grid max-h-56 gap-x-4 gap-y-1.5 overflow-y-auto rounded-md border border-line p-3 sm:grid-cols-2">
      {items.map((i) => (
        <label key={i.id} className="flex items-start gap-2 text-[13px]">
          <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-brand" checked={value.includes(i.id)} onChange={(e) => onChange(e.target.checked ? [...value, i.id] : value.filter((x) => x !== i.id))} />
          {i.name}
        </label>
      ))}
    </div>
  );
}

/** Give a teacher several classes and several subjects in one go. */
function Assign({ onClose }: { onClose: (saved: boolean) => void }) {
  const { toast } = useFeedback();
  const levels = useFetch<{ items: Row[] }>("/levels?limit=50");
  const subjects = useFetch<{ items: Row[] }>("/subjects?limit=200");
  const booklets = useFetch<Row[]>("/report-templates");
  const years = useFetch<{ items: Row[] }>("/academic-years?limit=50");
  const [teacherId, setTeacherId] = useState("");
  const [yearId, setYearId] = useState("");
  const [levelIds, setLevelIds] = useState<string[]>([]);
  const [subjectIds, setSubjectIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const academicYearId = yearId || years.data?.items.find((y) => y.isCurrent)?.id || "";

  // Only the lessons on the report booklets of the chosen classes are offered.
  const chosen = (levels.data?.items ?? []).filter((l) => levelIds.includes(l.id));
  const lessons = new Set(chosen.flatMap((l) => booklets.data?.find((t) => t.key === l.reportTemplate)?.courses ?? []).map((c: Row) => String(c.name).toLowerCase()));
  const offered = (subjects.data?.items ?? []).filter((s) => !chosen.length || !lessons.size || lessons.has(String(s.name).toLowerCase()));
  const picked = subjectIds.filter((id) => offered.some((s) => s.id === id));

  async function save() {
    setBusy(true);
    setError("");
    try {
      const r = await api("/teacher-assignments", { method: "POST", body: { teacherId, academicYearId, levelIds, subjectIds: picked } });
      toast(r.created ? `${r.created} assignment(s) added${r.alreadyAssigned ? `, ${r.alreadyAssigned} were already there` : ""}` : "The teacher already had all of these");
      onClose(true);
    } catch (e) {
      setError((e as ApiError).message);
      setBusy(false);
    }
  }

  return (
    <Modal wide title="Assign a teacher" onClose={() => onClose(false)}>
      {!levels.data || !subjects.data || !years.data ? (
        <Spinner />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Teacher" required>
              <Select value={teacherId} onChange={setTeacherId} source={SOURCES.teachers} />
            </Field>
            <Field label="Academic Year" required>
              <Select value={academicYearId} onChange={setYearId} source={SOURCES.years} />
            </Field>
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold text-navy">Classes <span className="font-normal text-muted">(tick one or more)</span></p>
            <Checks items={levels.data.items.map((l) => ({ id: l.id, name: l.name }))} value={levelIds} onChange={setLevelIds} empty="No classes yet. Add them under Levels." />
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold text-navy">
              Subjects <span className="font-normal text-muted">(tick one or more{chosen.length ? "; these are the lessons on the report of the chosen classes" : ""})</span>
            </p>
            <Checks items={offered.map((s) => ({ id: s.id, name: s.name }))} value={picked} onChange={setSubjectIds} empty="Tick a class first." />
          </div>
          {levelIds.length > 0 && picked.length > 0 && (
            <p className="text-xs text-muted">
              The teacher will teach {picked.length} subject(s) in {levelIds.length} class(es): {levelIds.length * picked.length} assignment(s).
            </p>
          )}
          {error && <ErrorBox error={error} />}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onClose(false)}>
              Cancel
            </Button>
            <Button loading={busy} disabled={!teacherId || !academicYearId || !levelIds.length || !picked.length} onClick={save}>
              Assign
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function Assignments() {
  const { can } = useMe();
  const { toast, confirm } = useFeedback();
  const [adding, setAdding] = useState(false);
  const [version, setVersion] = useState(0);
  const manage = can("assignments.manage");

  async function remove(row: Row, reload: () => void) {
    if (!(await confirm({ title: "Remove this assignment?", text: `${row.teacher?.fullName} will no longer teach ${row.subject?.name} in ${row.level?.name}.`, action: "Remove", danger: true }))) return;
    try {
      await api(`/teacher-assignments/${row.id}`, { method: "DELETE" });
      toast("Assignment removed");
      reload();
    } catch (e) {
      toast((e as ApiError).message, true);
    }
  }

  return (
    <>
      <p className="mb-3 text-muted">
        Who teaches which subject in which class. A teacher can have several classes and several subjects. {manage ? "" : "Only the Super Admin and the Admin can change this list."}
      </p>
      <Resource
        embedded
        title=""
        endpoint="/teacher-assignments"
        noun="assignment"
        reloadKey={version}
        filters={[
          { name: "levelId", label: "Classes", source: SOURCES.levels },
          { name: "teacherId", label: "Teachers", source: SOURCES.teachers },
          { name: "subjectId", label: "Subjects", source: SOURCES.subjects },
          { name: "academicYearId", label: "Years", source: SOURCES.years },
        ]}
        columns={[
          { key: "teacher", label: "Teacher", render: (r) => <span className="font-semibold">{r.teacher?.fullName}</span> },
          { key: "level", label: "Class", render: (r) => r.level?.name ?? "—" },
          { key: "subject", label: "Subject", render: (r) => r.subject?.name },
          { key: "academicYear", label: "Academic Year", render: (r) => r.academicYear?.name },
        ]}
        headerActions={() =>
          manage && (
            <Button onClick={() => setAdding(true)}>
              <Plus className="size-4" /> Assign a teacher
            </Button>
          )
        }
        rowActions={
          manage
            ? (row, reload) => (
                <Button small variant="ghost" className="text-danger" onClick={() => remove(row, reload)}>
                  Remove
                </Button>
              )
            : undefined
        }
      />
      {adding && (
        <Assign
          onClose={(saved) => {
            setAdding(false);
            if (saved) setVersion((v) => v + 1);
          }}
        />
      )}
    </>
  );
}

export default function AcademicsPage() {
  const [tab, setTab] = useState<TabId>("classes");
  return (
    <>
      <PageHeader title="Academics" subtitle="Academic years, terms, levels, classes, subjects and who teaches what." />
      <Tabs tabs={[...TABS]} value={tab} onChange={setTab} />
      {tab === "classes" && (
        <Resource
          embedded
          title=""
          endpoint="/classes"
          noun="class"
          write={write}
          filters={[{ name: "levelId", label: "Levels", source: SOURCES.levels }]}
          columns={[
            { key: "name", label: "Class", sortable: true, render: (r) => <span className="font-semibold">{r.name}</span> },
            { key: "level", label: "Level", render: (r) => r.level?.name },
            { key: "section", label: "Section", render: (r) => label(r.level?.section) },
            { key: "classTeacher", label: "Class Teacher", render: (r) => r.classTeacher?.fullName ?? "—" },
            { key: "capacity", label: "Capacity", right: true, render: (r) => r.capacity || "—" },
          ]}
          fields={[
            { name: "name", label: "Class Name", required: true, placeholder: "P1 A" },
            { name: "levelId", label: "Level", type: "select", source: SOURCES.levels, required: true, from: (r) => r.level?.id },
            { name: "classTeacherId", label: "Class Teacher", type: "select", source: SOURCES.teachers, from: (r) => r.classTeacher?.id },
            { name: "capacity", label: "Capacity", type: "number" },
          ]}
          toBody={(v) => ({ ...v, capacity: zero(v.capacity) })}
        />
      )}
      {tab === "levels" && (
        <Resource
          embedded
          title=""
          endpoint="/levels"
          noun="level"
          write={write}
          searchable={false}
          columns={[
            { key: "name", label: "Level", render: (r) => <span className="font-semibold">{r.name}</span> },
            { key: "section", label: "Section", render: (r) => label(r.section) },
            { key: "reportTemplate", label: "Report Booklet", render: (r) => BOOKLETS.find((b) => b.value === r.reportTemplate)?.label ?? "—" },
            { key: "sortOrder", label: "Order", right: true },
          ]}
          fields={[
            { name: "name", label: "Level Name", required: true },
            { name: "section", label: "Section", type: "select", options: SECTIONS, required: true, hint: "Decides which Academic Administrator reviews its marks" },
            { name: "reportTemplate", label: "Report Booklet", type: "select", options: BOOKLETS, hint: "The lessons and maximum marks printed on this level's report" },
            { name: "sortOrder", label: "Order", type: "number" },
          ]}
          toBody={(v) => ({ ...v, sortOrder: zero(v.sortOrder) })}
        />
      )}
      {tab === "subjects" && (
        <Resource
          embedded
          title=""
          endpoint="/subjects"
          noun="subject"
          write={write}
          columns={[
            { key: "name", label: "Subject", sortable: true, render: (r) => <span className="font-semibold">{r.name}</span> },
            { key: "code", label: "Code", render: (r) => r.code || "—" },
          ]}
          fields={[
            { name: "name", label: "Subject Name", required: true },
            { name: "code", label: "Code" },
          ]}
        />
      )}
      {tab === "assignments" && <Assignments />}
      {tab === "years" && (
        <Resource
          embedded
          title=""
          endpoint="/academic-years"
          noun="academic year"
          write={write}
          searchable={false}
          columns={[
            { key: "name", label: "Academic Year", render: (r) => <span className="font-semibold">{r.name}</span> },
            { key: "startDate", label: "Starts", render: (r) => fmtDate(r.startDate) },
            { key: "endDate", label: "Ends", render: (r) => fmtDate(r.endDate) },
            { key: "isCurrent", label: "Current", render: (r) => current(r as { isCurrent: boolean }) },
          ]}
          fields={[
            { name: "name", label: "Name", required: true, placeholder: "2026-2027" },
            { name: "isCurrent", label: "This is the current year", type: "checkbox" },
            { name: "startDate", label: "Start Date", type: "date", required: true },
            { name: "endDate", label: "End Date", type: "date", required: true },
          ]}
        />
      )}
      {tab === "terms" && (
        <Resource
          embedded
          title=""
          endpoint="/terms"
          noun="term"
          write={write}
          searchable={false}
          filters={[{ name: "academicYearId", label: "Years", source: SOURCES.years }]}
          columns={[
            { key: "name", label: "Term", render: (r) => <span className="font-semibold">{r.name}</span> },
            { key: "academicYear", label: "Academic Year", render: (r) => r.academicYear?.name },
            { key: "startDate", label: "Starts", render: (r) => fmtDate(r.startDate) },
            { key: "endDate", label: "Ends", render: (r) => fmtDate(r.endDate) },
            { key: "isCurrent", label: "Current", render: (r) => current(r as { isCurrent: boolean }) },
          ]}
          fields={[
            { name: "name", label: "Name", required: true, placeholder: "Term 1" },
            { name: "academicYearId", label: "Academic Year", type: "select", source: SOURCES.years, required: true, from: (r) => r.academicYear?.id },
            { name: "startDate", label: "Start Date", type: "date", required: true },
            { name: "endDate", label: "End Date", type: "date", required: true },
            { name: "isCurrent", label: "This is the current term", type: "checkbox" },
          ]}
        />
      )}
    </>
  );
}
