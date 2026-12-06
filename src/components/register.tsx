"use client";

import { inputClass } from "./ui";

export interface RegisterRow {
  id: string;
  name: string;
  sub?: string;
  status: string;
  note: string;
}

const COLOURS: Record<string, string> = {
  PRESENT: "bg-ok text-white border-ok",
  ABSENT: "bg-danger text-white border-danger",
  LATE: "bg-warn text-white border-warn",
  EXCUSED: "bg-brand text-white border-brand",
  PERMISSION: "bg-brand text-white border-brand",
};

/** Attendance register: one row per person with a status choice and a note. */
export function Register({
  rows,
  statuses,
  onChange,
  readOnly,
}: {
  rows: RegisterRow[];
  statuses: string[];
  onChange: (id: string, patch: Partial<RegisterRow>) => void;
  readOnly?: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-left">
        <thead>
          <tr className="bg-tint text-xs text-navy">
            <th scope="col" className="rounded-l-md px-3 py-2 font-semibold">#</th>
            <th scope="col" className="px-3 py-2 font-semibold">Name</th>
            <th scope="col" className="px-3 py-2 font-semibold">Status</th>
            <th scope="col" className="rounded-r-md px-3 py-2 font-semibold">Note</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id} className="border-b border-line last:border-0">
              <td className="px-3 py-1.5 text-muted">{i + 1}</td>
              <td className="px-3 py-1.5">
                <span className="font-semibold">{r.name}</span> {r.sub && <span className="text-xs text-muted">{r.sub}</span>}
              </td>
              <td className="px-3 py-1.5">
                <div role="radiogroup" aria-label={`Status for ${r.name}`} className="flex gap-1">
                  {statuses.map((s) => (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={r.status === s}
                      disabled={readOnly}
                      onClick={() => onChange(r.id, { status: s })}
                      className={`h-7 rounded-md border px-2 text-[11px] font-semibold capitalize disabled:cursor-not-allowed ${r.status === s ? COLOURS[s] : "border-black/15 text-muted hover:bg-tint disabled:opacity-50"}`}
                    >
                      {s.toLowerCase()}
                    </button>
                  ))}
                </div>
              </td>
              <td className="px-3 py-1.5">
                {readOnly ? (
                  r.note || "—"
                ) : (
                  <input aria-label={`Note for ${r.name}`} className={`${inputClass} h-8`} maxLength={200} value={r.note} onChange={(e) => onChange(r.id, { note: e.target.value })} />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
