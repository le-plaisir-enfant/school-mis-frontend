"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { type ApiError, api, qs } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { AutoForm, type Row } from "@/components/resource";
import { Button, Card, Empty, ErrorBox, Modal, PageHeader, SOURCES, Select, Spinner, Tabs, useFeedback, useFetch } from "@/components/ui";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const DAY_OPTIONS = DAYS.map((d, i) => ({ value: String(i + 1), label: d }));

export default function TimetablePage() {
  const { me, can } = useMe();
  const { toast, confirm } = useFeedback();
  const [view, setView] = useState<"mine" | "class" | "teacher">(can("marks.enter") ? "mine" : "class");
  const [classId, setClassId] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [form, setForm] = useState<{ row: Row | null } | null>(null);
  const manage = can("timetable.manage");

  const filter = view === "mine" ? { teacherId: me.id } : view === "class" ? { classId } : { teacherId };
  const ready = view === "mine" || (view === "class" ? !!classId : !!teacherId);
  const { data, error, reload } = useFetch<{ items: Row[] }>(ready ? `/timetable${qs({ ...filter, limit: 500 })}` : null);

  const entries = data?.items ?? [];
  const slots = [...new Set(entries.map((e) => `${e.startTime.slice(0, 5)}–${e.endTime.slice(0, 5)}`))].sort();

  async function remove(e: Row) {
    if (!(await confirm({ title: "Remove this lesson from the timetable?", action: "Remove", danger: true }))) return;
    await api(`/timetable/${e.id}`, { method: "DELETE" }).then(reload, (err: ApiError) => toast(err.message, true));
  }

  return (
    <>
      <PageHeader title="Timetable" subtitle="Class, subject, teacher, day and time for every lesson.">
        {manage && (
          <Button onClick={() => setForm({ row: null })}>
            <Plus className="size-4" /> Add lesson
          </Button>
        )}
      </PageHeader>
      <Tabs
        tabs={[
          ...(can("marks.enter") ? [{ id: "mine" as const, label: "My Schedule" }] : []),
          { id: "class" as const, label: "By Class" },
          { id: "teacher" as const, label: "By Teacher" },
        ]}
        value={view}
        onChange={setView}
      />
      <Card>
        {view === "class" && <Select aria-label="Class" className="mb-4 w-56" value={classId} onChange={setClassId} source={SOURCES.classes} placeholder="Choose a class" />}
        {view === "teacher" && <Select aria-label="Teacher" className="mb-4 w-56" value={teacherId} onChange={setTeacherId} source={SOURCES.teachers} placeholder="Choose a teacher" />}
        {!ready ? (
          <Empty title={view === "class" ? "Choose a class to see its timetable" : "Choose a teacher to see their schedule"} />
        ) : error ? (
          <ErrorBox error={error} retry={reload} />
        ) : !data ? (
          <Spinner />
        ) : !entries.length ? (
          <Empty title="No lessons scheduled" hint={manage ? "Use “Add lesson” to build the timetable." : undefined} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] table-fixed border-collapse">
              <thead>
                <tr className="bg-tint text-xs text-navy">
                  <th scope="col" className="w-24 rounded-l-md px-2 py-2 text-left font-semibold">Time</th>
                  {DAYS.map((d) => (
                    <th key={d} scope="col" className="px-2 py-2 text-left font-semibold last:rounded-r-md">
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {slots.map((slot) => (
                  <tr key={slot} className="border-b border-line align-top last:border-0">
                    <th scope="row" className="px-2 py-2 text-left text-xs font-semibold tabular-nums text-muted">
                      {slot}
                    </th>
                    {DAYS.map((_, di) => (
                      <td key={di} className="p-1">
                        {entries
                          .filter((e) => e.dayOfWeek === di + 1 && `${e.startTime.slice(0, 5)}–${e.endTime.slice(0, 5)}` === slot)
                          .map((e) => (
                            <div key={e.id} className="group mb-1 rounded-md bg-tint px-2 py-1.5">
                              <p className="font-semibold text-navy">{e.subject.name}</p>
                              <p className="text-[11px] text-black/70">
                                {view === "class" ? e.teacher.fullName : e.schoolClass.name}
                                {e.room && ` · ${e.room}`}
                              </p>
                              {manage && (
                                <span className="mt-1 flex gap-2 text-[11px]">
                                  <button className="font-semibold text-brand hover:underline" onClick={() => setForm({ row: e })}>
                                    Edit
                                  </button>
                                  <button className="text-danger" aria-label="Remove lesson" onClick={() => remove(e)}>
                                    <Trash2 className="size-3" />
                                  </button>
                                </span>
                              )}
                            </div>
                          ))}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {form && (
        <Modal title={form.row ? "Edit lesson" : "Add lesson"} onClose={() => setForm(null)}>
          <AutoForm
            initial={form.row ?? { dayOfWeek: "1", classId: view === "class" ? classId : "" }}
            fields={[
              { name: "classId", label: "Class", type: "select", source: SOURCES.classes, required: true, from: (r) => r.schoolClass?.id ?? r.classId },
              { name: "subjectId", label: "Subject", type: "select", source: SOURCES.subjects, required: true, from: (r) => r.subject?.id },
              { name: "teacherId", label: "Teacher", type: "select", source: SOURCES.teachers, required: true, from: (r) => r.teacher?.id },
              { name: "dayOfWeek", label: "Day", type: "select", options: DAY_OPTIONS, required: true, from: (r) => String(r.dayOfWeek ?? "1") },
              { name: "startTime", label: "Starts", type: "time", required: true },
              { name: "endTime", label: "Ends", type: "time", required: true },
              { name: "room", label: "Room" },
            ]}
            onCancel={() => setForm(null)}
            onSubmit={async (v) => {
              if (v.endTime <= v.startTime) throw new Error("The end time must be after the start time");
              await api(form.row ? `/timetable/${form.row.id}` : "/timetable", { method: form.row ? "PATCH" : "POST", body: { ...v, dayOfWeek: Number(v.dayOfWeek) } });
              toast("Timetable updated");
              setForm(null);
              reload();
            }}
          />
        </Modal>
      )}
    </>
  );
}
