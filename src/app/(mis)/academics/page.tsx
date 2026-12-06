"use client";

import { useState } from "react";
import { fmtDate, label } from "@/lib/api";
import { Resource } from "@/components/resource";
import { Badge, PageHeader, SOURCES, Tabs } from "@/components/ui";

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
            { key: "sortOrder", label: "Order", right: true },
          ]}
          fields={[
            { name: "name", label: "Level Name", required: true },
            { name: "section", label: "Section", type: "select", options: SECTIONS, required: true, hint: "Decides which Academic Administrator reviews its marks" },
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
      {tab === "assignments" && (
        <Resource
          embedded
          title=""
          endpoint="/teacher-assignments"
          noun="assignment"
          write={write}
          filters={[
            { name: "classId", label: "Classes", source: SOURCES.classes },
            { name: "teacherId", label: "Teachers", source: SOURCES.teachers },
            { name: "academicYearId", label: "Years", source: SOURCES.years },
          ]}
          columns={[
            { key: "teacher", label: "Teacher", render: (r) => <span className="font-semibold">{r.teacher?.fullName}</span> },
            { key: "schoolClass", label: "Class", render: (r) => r.schoolClass?.name },
            { key: "subject", label: "Subject", render: (r) => r.subject?.name },
            { key: "academicYear", label: "Academic Year", render: (r) => r.academicYear?.name },
          ]}
          fields={[
            { name: "teacherId", label: "Teacher", type: "select", source: SOURCES.teachers, required: true, from: (r) => r.teacher?.id },
            { name: "classId", label: "Class", type: "select", source: SOURCES.classes, required: true, from: (r) => r.schoolClass?.id },
            { name: "subjectId", label: "Subject", type: "select", source: SOURCES.subjects, required: true, from: (r) => r.subject?.id },
            { name: "academicYearId", label: "Academic Year", type: "select", source: SOURCES.years, required: true, from: (r) => r.academicYear?.id },
          ]}
        />
      )}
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
