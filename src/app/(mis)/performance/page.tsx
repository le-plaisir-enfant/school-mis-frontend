"use client";

import Link from "next/link";
import { useState } from "react";
import { qs } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { Badge, Card, DataTable, Empty, ErrorBox, PageHeader, SOURCES, Select, Spinner, Stat, useFetch } from "@/components/ui";

interface Performance {
  threshold: number;
  needingSupport: number;
  subjectAverages: { subject: string; average: number; below: number; students: number }[];
  students: { studentId: string; name: string; regNo: string; className: string; average: number; subjects: { subject: string; percent: number }[]; weak: { subject: string; percent: number }[] }[];
}

export default function PerformancePage() {
  const { can } = useMe();
  const [termId, setTermId] = useState("");
  const [classId, setClassId] = useState("");
  const [threshold, setThreshold] = useState("50");
  const [onlyWeak, setOnlyWeak] = useState(true);
  const { data, error, reload } = useFetch<Performance>(termId ? `/marks/performance${qs({ termId, classId, threshold })}` : null);
  const rows = data ? (onlyWeak ? data.students.filter((s) => s.weak.length) : data.students) : [];

  return (
    <>
      <PageHeader
        title="Student Performance"
        subtitle={can("marks.review", "reportcards.view") ? "Based on verified marks. Shows who needs additional support and in which subject." : "Based on the marks you submitted for your own classes and subjects."}
      />
      <Card className="mb-5">
        <div className="flex flex-wrap items-center gap-2">
          <Select aria-label="Term" className="w-56" value={termId} onChange={setTermId} source={SOURCES.terms} placeholder="Choose a term" />
          <Select aria-label="Class" className="w-44" value={classId} onChange={setClassId} source={SOURCES.classes} placeholder="All classes" />
          <Select aria-label="Pass mark" className="w-40" value={threshold} onChange={setThreshold} placeholder={null} options={["40", "50", "60", "70"].map((v) => ({ value: v, label: `Below ${v}%` }))} />
          <label className="flex items-center gap-2 font-semibold text-navy">
            <input type="checkbox" className="size-4 accent-brand" checked={onlyWeak} onChange={(e) => setOnlyWeak(e.target.checked)} />
            Only students needing support
          </label>
        </div>
      </Card>

      {!termId ? (
        <Card>
          <Empty title="Choose a term to see performance" />
        </Card>
      ) : error ? (
        <ErrorBox error={error} retry={reload} />
      ) : !data ? (
        <Spinner />
      ) : !data.students.length ? (
        <Card>
          <Empty title="No marks available for this selection" hint="Performance appears once marks have been submitted and verified." />
        </Card>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Students Assessed" value={data.students.length} />
            <Stat label="Needing Support" value={data.needingSupport} tone={data.needingSupport ? "warn" : "ok"} />
            <Stat label="Subjects" value={data.subjectAverages.length} />
          </div>
          <Card title="By Subject">
            <ul className="space-y-3">
              {data.subjectAverages.map((s) => (
                <li key={s.subject}>
                  <div className="mb-1 flex items-baseline justify-between gap-3">
                    <span className="font-semibold">{s.subject}</span>
                    <span className="text-xs text-muted">
                      average <span className="font-semibold text-black">{s.average}%</span> · {s.below} of {s.students} below {data.threshold}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-tint" role="img" aria-label={`${s.subject} average ${s.average}%`}>
                    <div className={`h-full rounded-full ${s.average < data.threshold ? "bg-danger" : "bg-brand"}`} style={{ width: `${Math.min(100, s.average)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
          <Card title={onlyWeak ? "Students Needing Support" : "All Students"}>
            <DataTable
              rowKey="studentId"
              rows={rows}
              empty="No student is below the pass mark"
              columns={[
                {
                  key: "name",
                  label: "Student",
                  render: (s) =>
                    can("students.view") ? (
                      <Link href={`/students/${s.studentId}`} className="font-semibold text-brand hover:underline">
                        {s.name}
                      </Link>
                    ) : (
                      <span className="font-semibold">{s.name}</span>
                    ),
                },
                { key: "className", label: "Class" },
                { key: "average", label: "Average", right: true, render: (s) => `${s.average}%` },
                {
                  key: "weak",
                  label: "Needs Improvement In",
                  render: (s) =>
                    s.weak.length ? (
                      <span className="flex flex-wrap gap-1">
                        {s.weak.map((w: { subject: string; percent: number }) => (
                          <Badge key={w.subject} value={`${w.subject} ${w.percent}%`} tone="red" />
                        ))}
                      </span>
                    ) : (
                      <Badge value="ON TRACK" tone="green" />
                    ),
                },
              ]}
            />
          </Card>
        </div>
      )}
    </>
  );
}
