"use client";

import { type ApiError, api, fmtDate } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { Resource, type Row } from "@/components/resource";
import { Badge, SOURCES, Select, useFeedback } from "@/components/ui";

const STATUSES = ["PENDING", "IN_PROGRESS", "COMPLETED"];

export default function TasksPage() {
  const { me, can } = useMe();
  const { toast } = useFeedback();
  const manager = can("tasks.manage");

  async function move(row: Row, status: string, reload: () => void) {
    try {
      await api(`/tasks/${row.id}`, { method: "PATCH", body: { status } });
      toast("Task updated");
      reload();
    } catch (e) {
      toast((e as ApiError).message, true);
    }
  }

  return (
    <Resource
      title="Tasks"
      subtitle={manager ? "Assign work to staff and follow progress." : "Tasks assigned to you."}
      endpoint="/tasks"
      noun="task"
      write={["tasks.manage"]}
      filters={[
        { name: "status", label: "Statuses", options: STATUSES },
        ...(manager ? [{ name: "mine", label: "Tasks", options: [{ value: "true", label: "Assigned to me" }] }] : []),
      ]}
      columns={[
        {
          key: "title",
          label: "Task",
          sortable: true,
          render: (r) => (
            <>
              <span className="font-semibold">{r.title}</span>
              {r.description && <span className="block max-w-sm truncate text-xs text-muted">{r.description}</span>}
            </>
          ),
        },
        { key: "assignedTo", label: "Assigned To", render: (r) => r.assignedTo?.fullName ?? "Unassigned" },
        { key: "dueDate", label: "Deadline", sortable: true, render: (r) => fmtDate(r.dueDate) },
        { key: "priority", label: "Priority", render: (r) => <Badge value={r.priority} tone={r.priority === "HIGH" ? "red" : "grey"} /> },
        { key: "status", label: "Status", render: (r) => <Badge value={r.status} /> },
      ]}
      fields={[
        { name: "title", label: "Title", required: true, wide: true },
        { name: "assignedToId", label: "Assign To", type: "select", source: SOURCES.staffUsers, from: (r) => r.assignedTo?.id },
        { name: "dueDate", label: "Deadline", type: "date" },
        { name: "priority", label: "Priority", type: "select", options: ["LOW", "NORMAL", "HIGH"] },
        { name: "status", label: "Status", type: "select", options: STATUSES },
        { name: "description", label: "Description", type: "textarea" },
      ]}
      toBody={(v) => ({ ...v, priority: v.priority || "NORMAL", status: v.status || "PENDING" })}
      rowActions={(row, reload) =>
        row.assignedTo?.id === me.id ? (
          <Select aria-label="Update status" className="h-7 w-32 py-0 text-xs" placeholder={null} value={row.status} options={STATUSES} onChange={(v) => move(row, v, reload)} />
        ) : null
      }
    />
  );
}
