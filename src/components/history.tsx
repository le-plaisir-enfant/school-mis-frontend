import { fmtDateTime, label } from "@/lib/api";

export interface HistoryEvent {
  id: string;
  action: string;
  actorName: string;
  note: string;
  createdAt: string;
}

/** Timeline of submissions, reviews, rejections and decisions. */
export function History({ events }: { events: HistoryEvent[] }) {
  if (!events.length) return <p className="text-muted">No activity yet.</p>;
  return (
    <ol className="space-y-3 border-l-2 border-tint pl-4">
      {events.map((e) => (
        <li key={e.id} className="relative">
          <span className={`absolute -left-[21px] top-1 size-2.5 rounded-full ${/REJECT/.test(e.action) ? "bg-danger" : /VERIFIED|APPROVED/.test(e.action) ? "bg-ok" : "bg-brand"}`} />
          <p className="font-semibold">{label(e.action)}</p>
          <p className="text-xs text-muted">
            {e.actorName} · {fmtDateTime(e.createdAt)}
          </p>
          {e.note && <p className="mt-1 rounded bg-tint/60 px-2 py-1 text-xs">{e.note}</p>}
        </li>
      ))}
    </ol>
  );
}
