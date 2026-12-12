import { Fragment } from "react";

/* The report card, laid out as one transcript per pupil for the whole year: a block of
   columns per term that fills in as each term's cards are approved, then the year. The
   lessons and their maximum marks come from the school's report booklets. */

export interface CardResult {
  mt?: number | null;
  exam?: number | null;
  total?: number | null;
  grade?: number | null;
}
export interface ReportCard {
  studentId: string;
  regNo: string;
  name: string;
  results: Record<string, CardResult>;
  totals: { mt: number; exam: number; total: number } | null;
  percent: number | null;
  rank: number;
  presence: string;
}
export interface ReportCourse {
  name: string;
  group?: string;
  kind: "MT_EXAM" | "POINTS" | "APPRECIATION";
  mt?: number;
  exam?: number;
  max?: number;
  extra?: boolean;
}
export interface ReportTerm {
  termId: string;
  name: string;
  current: boolean;
  max: { mt: number; exam: number; total: number } | null;
  classSize: number | null;
  cards: ReportCard[];
}
export interface ReportBatch {
  schoolClass: { name: string; classTeacher?: { fullName: string } | null };
  term: { name: string; academicYear: { name: string } };
  data: { version?: number; language: "fr" | "en"; courses: ReportCourse[] };
  terms: ReportTerm[];
}

const WORDS = {
  en: {
    republic: "REPUBLIC OF RWANDA",
    ministry: "MINISTRY OF EDUCATION",
    year: "Academic Year",
    cls: "Class",
    name: "Name",
    reg: "Reg. No",
    title: "SCHOOL REPORT",
    courses: "SUBJECTS",
    mt: "M.T",
    exam: "EXAM",
    tot: "TOT",
    points: "MARKS",
    annual: "YEAR",
    total: "TOTAL",
    percent: "PERCENTAGE",
    position: "POSITION",
    others: "OTHER SUBJECTS",
    presence: "PRESENCE",
    appreciation: "APPRECIATION",
    scale: ["Fair", "Good", "Very good", "Excellent"],
    scaleTitle: "GRADE SCALE",
    range: "SCORE RANGE",
    mtLong: "Mid-Term Test",
    examLong: "End of Term Exam",
    comment: "Class teacher's comment",
    decision: "Decision of the deliberation (end of year)",
    promoted: "Promoted",
    repeat: "To repeat the class",
    teacher: "Class Teacher",
    parent: "Parent's Signature",
    head: "Head Teacher — Signature and Stamp",
    done: "Done at Kigali, on",
    of: "of",
  },
  fr: {
    republic: "RÉPUBLIQUE DU RWANDA",
    ministry: "MINISTÈRE DE L’ÉDUCATION",
    year: "Année scolaire",
    cls: "Classe",
    name: "Nom",
    reg: "N° d’inscription",
    title: "BULLETIN DE NOTES",
    courses: "BRANCHES",
    mt: "T.P",
    exam: "EX",
    tot: "TOT",
    points: "POINTS",
    annual: "ANNÉE",
    total: "TOTAUX",
    percent: "POURCENTAGE",
    position: "PLACE",
    others: "CONNAISSANCES GÉNÉRALES",
    presence: "PRÉSENCE",
    appreciation: "APPRÉCIATION",
    scale: ["Passable", "Bien", "Très bien", "Excellent"],
    scaleTitle: "ÉCHELLE",
    range: "POINTS (%)",
    mtLong: "Travaux de mi-trimestre",
    examLong: "Examen de fin de trimestre",
    comment: "Commentaire du titulaire de classe",
    decision: "Décision de la délibération (fin d’année)",
    promoted: "Monte de classe",
    repeat: "Redouble la classe",
    teacher: "Titulaire",
    parent: "Signature des parents",
    head: "Directrice — Signature et cachet",
    done: "Fait à Kigali, le",
    of: "sur",
  },
};
/** Colours of the four appreciations in the nursery booklets, lowest first. */
const SCALE_COLORS = ["#F08A24", "#1F4FA8", "#3FA535", "#F5C400"];
const RANGES = ["50 – 59", "60 – 79", "80 – 89", "90 – 100"];

const n = (v: number | null | undefined) => (v == null ? "" : String(Math.round(v * 10) / 10));
const b = "border border-black/70";

export function Transcript({ batch, studentId }: { batch: ReportBatch; studentId: string }) {
  const w = WORDS[batch.data.language] ?? WORDS.en;
  const courses = batch.data.courses ?? [];
  const terms = batch.terms;
  const cardOf = (t: ReportTerm) => t.cards.find((c) => c.studentId === studentId);
  const me = cardOf(terms.find((t) => t.current) ?? terms[0]) ?? terms.map(cardOf).find(Boolean);
  if (!me) return null;

  // Long booklets (lower primary has 25 lessons) are set tighter so the card stays on one A4 page.
  const dense = courses.length > 18;
  const pad = dense ? "py-[1.5px]" : "${pad}";
  const cell = `${b} px-1 ${pad} text-center tabular-nums`;
  const maxCell = `${cell} bg-black/15 text-black/80`;
  const graded = courses.filter((c) => !c.extra);
  const extras = courses.filter((c) => c.extra);
  const mode = graded.some((c) => c.kind === "MT_EXAM") ? "MT" : graded.some((c) => c.kind === "POINTS") ? "POINTS" : "WORDS";
  const span = mode === "MT" ? 6 : mode === "POINTS" ? 2 : 1;
  const points = mode !== "WORDS";
  const word = (grade: number | null | undefined) => (grade ? (w.scale[grade - 1] ?? "") : "");
  const marked = terms.filter((t) => cardOf(t));
  const yearMax = marked.reduce((a, t) => a + (t.max?.total ?? 0), 0);
  const yearTotal = marked.reduce((a, t) => a + (cardOf(t)?.totals?.total ?? 0), 0);
  const groups = [...new Set(graded.map((c) => c.group ?? ""))];

  /** Cells of one course for one term. */
  const termCells = (c: ReportCourse, t: ReportTerm) => {
    const r = cardOf(t)?.results[c.name];
    if (c.kind === "APPRECIATION")
      return (
        <td key={t.termId} colSpan={span} className={`${cell} font-semibold`} style={r?.grade && !points ? { background: `${SCALE_COLORS[r.grade - 1]}33` } : undefined}>
          {word(r?.grade)}
        </td>
      );
    if (c.kind === "POINTS")
      return (
        <Fragment key={t.termId}>
          <td className={cell}>{n(r?.total)}</td>
          <td className={maxCell}>{c.max}</td>
        </Fragment>
      );
    return (
      <Fragment key={t.termId}>
        <td className={cell}>{n(r?.mt)}</td>
        <td className={maxCell}>{c.mt}</td>
        <td className={cell}>{n(r?.exam)}</td>
        <td className={maxCell}>{c.exam}</td>
        <td className={`${cell} font-semibold`}>{n(r?.total)}</td>
        <td className={maxCell}>{(c.mt ?? 0) + (c.exam ?? 0)}</td>
      </Fragment>
    );
  };
  const yearCells = (c: ReportCourse) => {
    if (!points) return null;
    if (c.kind === "APPRECIATION") return <td colSpan={3} className={cell} />;
    const max = c.kind === "POINTS" ? (c.max ?? 0) : (c.mt ?? 0) + (c.exam ?? 0);
    const got = marked.map((t) => cardOf(t)?.results[c.name]?.total).filter((v): v is number => v != null);
    const total = got.reduce((a, v) => a + v, 0);
    return (
      <>
        <td className={`${cell} font-semibold`}>{got.length ? n(total) : ""}</td>
        <td className={maxCell}>{max * (got.length || 1)}</td>
        <td className={cell}>{got.length ? n((total / (max * got.length)) * 100) : ""}</td>
      </>
    );
  };
  const courseRow = (c: ReportCourse) => (
    <tr key={c.name}>
      <th scope="row" className={`${b} px-1.5 ${pad} text-left font-medium leading-tight`}>
        {c.name}
      </th>
      {terms.map((t) => termCells(c, t))}
      {yearCells(c)}
    </tr>
  );
  /** A line under the totals that spans each term's block (percentage, position, presence). */
  const wideRow = (label: string, value: (t: ReportTerm) => string, year = "") => (
    <tr>
      <th scope="row" className={`${b} bg-black/5 px-1.5 ${pad} text-left font-bold`}>
        {label}
      </th>
      {terms.map((t) => (
        <td key={t.termId} colSpan={span} className={`${cell} font-semibold`}>
          {cardOf(t) ? value(t) : ""}
        </td>
      ))}
      {points && (
        <td colSpan={3} className={`${cell} font-bold`}>
          {year}
        </td>
      )}
    </tr>
  );

  return (
    <article className={`transcript mx-auto w-full max-w-[210mm] bg-white p-[6mm] leading-snug text-black print:max-w-none print:p-0 ${dense ? "text-[8.5px]" : "text-[9.5px]"}`}>
      <div className="border-2 border-black">
        <header className={`flex items-start justify-between gap-4 px-5 ${dense ? "pb-1.5 pt-2.5" : "pb-3 pt-4"}`}>
          <div>
            <p className="font-semibold">{w.republic}</p>
            <p className="font-semibold">{w.ministry}</p>
            <p className="font-bold">ÉCOLE LE PLAISIR D’ENFANT (EPE)</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/school-logo.png" alt="" className={`object-contain ${dense ? "my-1 size-[44px]" : "my-2 size-[64px]"}`} />
            <p>Tel: (+250) 788 890 880 / 782 971 641</p>
            <p>Email: leplaisireab@gmail.com</p>
            <p>Gasabo - Rusororo - Nyagahinga</p>
          </div>
          <p className="self-center text-center text-[13px] font-bold italic text-[#173c9d]">Exceller à tout prix</p>
          <div className="min-w-[200px] space-y-1 text-[10.5px]">
            <p>
              {w.year}: <b>{batch.term.academicYear.name}</b>
            </p>
            <p>
              {w.cls}: <b>{batch.schoolClass.name}</b>
            </p>
            <p>
              {w.name}: <b className="uppercase">{me.name}</b>
            </p>
            <p>
              {w.reg}: <b>{me.regNo}</b>
            </p>
          </div>
        </header>
        <h2 className="pb-2 text-center text-[12px] font-bold underline">{w.title}</h2>

        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-black/5">
              <th scope="col" rowSpan={mode === "MT" ? 2 : 1} className={`${b} w-[24%] px-1.5 py-1 text-center font-bold`}>
                {w.courses}
              </th>
              {terms.map((t) => (
                <th key={t.termId} scope="col" colSpan={span} className={`${b} px-1 py-1 text-center font-bold uppercase`}>
                  {batch.data.language === "fr" ? t.name.replace(/^Term\b/i, "Trimestre") : t.name}
                </th>
              ))}
              {points && (
                <th scope="col" colSpan={3} className={`${b} px-1 py-1 text-center font-bold`}>
                  {w.annual}
                </th>
              )}
            </tr>
            {mode === "MT" && (
              <tr className="bg-black/5">
                {terms.map((t) => (
                  <Fragment key={t.termId}>
                    <th scope="col" colSpan={2} className={`${b} py-0.5 text-center font-semibold`}>{w.mt}</th>
                    <th scope="col" colSpan={2} className={`${b} py-0.5 text-center font-semibold`}>{w.exam}</th>
                    <th scope="col" colSpan={2} className={`${b} py-0.5 text-center font-semibold`}>{w.tot}</th>
                  </Fragment>
                ))}
                <th scope="col" colSpan={2} className={`${b} py-0.5 text-center font-semibold`}>{w.tot}</th>
                <th scope="col" className={`${b} py-0.5 text-center font-semibold`}>%</th>
              </tr>
            )}
          </thead>
          <tbody>
            {groups.map((g) => (
              <Fragment key={g}>
                {g && (
                  <tr>
                    <th scope="colgroup" colSpan={1 + terms.length * span + (points ? 3 : 0)} className={`${b} bg-[#d6e6f5] px-1.5 ${pad} text-left font-bold text-[#173c9d]`}>
                      {g}
                    </th>
                  </tr>
                )}
                {graded.filter((c) => (c.group ?? "") === g).map(courseRow)}
              </Fragment>
            ))}
            {points && (
              <>
                <tr className="bg-black/5 font-bold">
                  <th scope="row" className={`${b} px-1.5 ${pad} text-left`}>
                    {w.total}
                  </th>
                  {terms.map((t) => {
                    const c = cardOf(t);
                    if (mode === "POINTS")
                      return (
                        <Fragment key={t.termId}>
                          <td className={cell}>{n(c?.totals?.total)}</td>
                          <td className={maxCell}>{t.max?.total ?? ""}</td>
                        </Fragment>
                      );
                    return (
                      <Fragment key={t.termId}>
                        <td className={cell}>{n(c?.totals?.mt)}</td>
                        <td className={maxCell}>{t.max?.mt ?? ""}</td>
                        <td className={cell}>{n(c?.totals?.exam)}</td>
                        <td className={maxCell}>{t.max?.exam ?? ""}</td>
                        <td className={cell}>{n(c?.totals?.total)}</td>
                        <td className={maxCell}>{t.max?.total ?? ""}</td>
                      </Fragment>
                    );
                  })}
                  <td className={cell}>{marked.length ? n(yearTotal) : ""}</td>
                  <td className={maxCell}>{yearMax || ""}</td>
                  <td className={cell} />
                </tr>
                {wideRow(w.percent, (t) => (cardOf(t)?.percent != null ? `${n(cardOf(t)!.percent)}%` : ""), yearMax ? `${n((yearTotal / yearMax) * 100)}%` : "")}
                {wideRow(w.position, (t) => (cardOf(t)?.rank ? `${cardOf(t)!.rank} ${w.of} ${t.classSize}` : ""))}
              </>
            )}
            {extras.length > 0 && (
              <tr>
                <th scope="colgroup" colSpan={1 + terms.length * span + (points ? 3 : 0)} className={`${b} bg-[#d6e6f5] px-1.5 ${pad} text-center font-bold text-[#173c9d]`}>
                  {w.others}
                </th>
              </tr>
            )}
            {extras.map(courseRow)}
            {wideRow(w.presence, (t) => cardOf(t)?.presence ?? "")}
          </tbody>
        </table>

        <div className={`grid grid-cols-[1fr_auto] gap-4 px-5 ${dense ? "py-2" : "py-3"}`}>
          <table className="border-collapse self-start">
            <tbody>
              <tr>
                <th scope="row" className={`${b} bg-black/5 px-2 py-1 text-left font-bold`}>
                  {points ? w.scaleTitle : w.appreciation}
                </th>
                {[3, 2, 1, 0].map((i) => (
                  <td key={i} className={`${cell} px-2 font-semibold`}>
                    <span className="mr-1 inline-block size-2 rounded-full align-middle" style={{ background: SCALE_COLORS[i], printColorAdjust: "exact" }} />
                    {w.scale[i]}
                  </td>
                ))}
              </tr>
              {points && (
                <tr>
                  <th scope="row" className={`${b} bg-black/5 px-2 py-1 text-left font-bold`}>
                    {w.range}
                  </th>
                  {[3, 2, 1, 0].map((i) => (
                    <td key={i} className={`${cell} px-2`}>
                      {RANGES[i]}
                    </td>
                  ))}
                </tr>
              )}
            </tbody>
          </table>
          {mode === "MT" && (
            <table className="border-collapse self-start">
              <tbody>
                <tr>
                  <th scope="row" className={`${b} bg-black/5 px-2 py-1 font-bold`}>{w.mt}</th>
                  <td className={`${cell} px-2`}>{w.mtLong}</td>
                </tr>
                <tr>
                  <th scope="row" className={`${b} bg-black/5 px-2 py-1 font-bold`}>{w.exam}</th>
                  <td className={`${cell} px-2`}>{w.examLong}</td>
                </tr>
              </tbody>
            </table>
          )}
        </div>

        <div className="px-5 pb-2">
          <p className="font-semibold">{w.comment}:</p>
          <p className="mt-3 border-b border-dotted border-black/60" />
          <p className="mt-4 border-b border-dotted border-black/60" />
        </div>

        <footer className={`grid grid-cols-[1.2fr_1fr_1.2fr] gap-4 px-5 ${dense ? "pb-3 pt-2" : "pb-5 pt-3"}`}>
          <div>
            <p className="font-semibold underline">{w.decision}</p>
            <p className="mt-2 flex items-center gap-2">
              <span className="inline-block size-3 border border-black" /> {w.promoted}
            </p>
            <p className="mt-1 flex items-center gap-2">
              <span className="inline-block size-3 border border-black" /> {w.repeat}
            </p>
          </div>
          <div>
            <p>
              {w.teacher}: <b>{batch.schoolClass.classTeacher?.fullName ?? ""}</b>
            </p>
            <p className="mt-5 border-b border-black/60" />
            <p className="mt-3">{w.parent}:</p>
            <p className="mt-5 border-b border-black/60" />
          </div>
          <div>
            <p>
              {w.done} ……/……/20……
            </p>
            <p className="mt-1 font-semibold">{w.head}</p>
            <p className="mt-9 border-b border-black/60" />
          </div>
        </footer>
      </div>
    </article>
  );
}
