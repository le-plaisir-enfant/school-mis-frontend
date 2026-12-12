"use client";

import { Printer } from "lucide-react";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { type ReportBatch, Transcript } from "@/components/transcript";

/** The page a parent opens from the link in the school's message. No sign-in: the link itself is the key. */
function PublicReportCard() {
  const { batch, student, code } = useParams<{ batch: string; student: string; code: string }>();
  const [card, setCard] = useState<ReportBatch | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`/api/public/report-cards/${batch}/${student}/${code}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data) => alive && setCard(data))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [batch, student, code]);

  if (failed)
    return (
      <main className="grid min-h-screen place-items-center bg-tint px-6 text-center">
        <div>
          <h1 className="text-xl font-bold text-navy">This report card is not available</h1>
          <p className="mt-2 max-w-sm text-sm text-muted">The link may be incomplete, or the report card was withdrawn. Please contact the school: (+250) 788 890 880.</p>
        </div>
      </main>
    );
  if (!card) return <main className="grid min-h-screen place-items-center text-sm text-muted">Loading the report card…</main>;

  return (
    <main className="min-h-screen bg-tint py-6 print:bg-white print:py-0">
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-3 px-4">
        <div>
          <h1 className="text-lg font-bold text-navy">École Le Plaisir d’Enfant</h1>
          <p className="text-xs text-muted">
            Report card · {card.schoolClass.name} · {card.term.name} {card.term.academicYear.name}
          </p>
        </div>
        <button onClick={() => window.print()} className="inline-flex h-9 items-center gap-2 rounded-md bg-navy px-4 text-xs font-semibold text-white hover:bg-brand">
          <Printer className="size-4" /> Print or save as PDF
        </button>
      </div>
      <div className="overflow-x-auto px-2">
        <div className="mx-auto min-w-[720px] max-w-[210mm] shadow-lg print:min-w-0 print:shadow-none">
          <Transcript batch={card} studentId={student} />
        </div>
      </div>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense>
      <PublicReportCard />
    </Suspense>
  );
}
