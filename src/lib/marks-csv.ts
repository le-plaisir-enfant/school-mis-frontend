/** The class list a teacher downloads, fills in Excel and uploads back on a mark sheet. */

export interface SheetRow {
  studentId: string;
  regNo: string;
  name: string;
  score: number | null | "";
  remark: string;
  /** The pupil's score in the other assessment of the term (read-only). */
  otherScore?: number | null;
}

const HEADER = ["Reg No", "Student", "Score", "Remark"];
const cell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** CSV of the class list, with any marks already entered. The BOM makes Excel read accents correctly. */
export function marksCsv(rows: SheetRow[]) {
  return "﻿" + [HEADER, ...rows.map((r) => [r.regNo, r.name, r.score ?? "", r.remark])].map((line) => line.map(cell).join(",")).join("\r\n");
}

/** The same class list as an Excel workbook, saved to the teacher's computer. */
export async function downloadMarksWorkbook(rows: SheetRow[], fileName: string) {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const bold = { fontWeight: "bold" as const };
  await writeXlsxFile(
    [
      HEADER.map((value) => ({ value, ...bold })),
      ...rows.map((r) => [r.regNo, r.name, r.score === "" || r.score == null ? null : Number(r.score), r.remark || null]),
    ],
    { columns: [{ width: 16 }, { width: 32 }, { width: 10 }, { width: 40 }], sheet: "Marks" },
  ).toFile(fileName);
}

/** Reads an uploaded Excel workbook (first sheet) or CSV file into rows of text cells. */
export async function readMarksFile(file: File): Promise<string[][]> {
  if (/\.xls$/i.test(file.name)) throw new Error("Old .xls files cannot be read. In Excel choose File > Save As > Excel Workbook (.xlsx).");
  if (!/\.xlsx$/i.test(file.name)) return parseTable(await file.text());
  const { readSheet } = await import("read-excel-file/browser");
  const data = await readSheet(file).catch(() => {
    throw new Error("This Excel file could not be read. Save it again as an Excel Workbook (.xlsx) and retry.");
  });
  return data.map((row) => row.map((c) => (c == null ? "" : String(c)))).filter((r) => r.some((c) => c.trim()));
}

/** Splits CSV text into cells. Accepts commas, semicolons (Excel in French) or tabs, and quoted cells. */
export function parseTable(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const firstLine = src.split(/\r?\n/, 1)[0] ?? "";
  const sep = [";", "\t", ","].find((s) => firstLine.includes(s)) ?? ",";
  const table: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        value += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else value += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) {
      row.push(value);
      value = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(value);
      table.push(row);
      row = [];
      value = "";
    } else value += ch;
  }
  if (value || row.length) {
    row.push(value);
    table.push(row);
  }
  return table.filter((r) => r.some((c) => c.trim()));
}

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** Names match whatever the order of the words: "Uwase Ange" and "Ange UWASE" are the same pupil. */
const nameKey = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z ]/g, "").split(/\s+/).filter(Boolean).sort().join(" ");

export interface MarksImport {
  rows: SheetRow[];
  filled: number;
  /** Lines of the file that could not be used, with the reason. */
  problems: string[];
}

/**
 * Puts the marks of an uploaded file into the sheet's rows. Pupils are matched by
 * registration number, or by name when the file has none. Nothing is saved here.
 */
export function applyMarks(table: string[][], rows: SheetRow[], maxScore: number, className = "this class"): MarksImport {
  if (table.length < 2) throw new Error("The file is empty. Download the class list, fill in the marks and upload it again.");
  const head = table[0].map(key);
  const col = (...names: string[]) => head.findIndex((h) => names.some((n) => h.startsWith(n)));
  const regCol = col("regno", "reg", "registration");
  const nameCol = col("student", "name", "pupil", "nom", "amazina");
  const scoreCol = col("score", "mark", "note", "amanota", "points");
  const remarkCol = col("remark", "comment", "observation");
  if (scoreCol < 0) throw new Error('The file has no "Score" column. Use the class list downloaded from this page.');
  if (regCol < 0 && nameCol < 0) throw new Error('The file needs a "Reg No" or a "Student" column to recognise the pupils.');

  const byReg = new Map(rows.map((r, i) => [key(r.regNo), i]));
  const byName = new Map<string, number>();
  const sameName = new Set<string>();
  rows.forEach((r, i) => {
    const k = nameKey(r.name);
    if (byName.has(k)) sameName.add(k);
    byName.set(k, i);
  });

  const next = rows.map((r) => ({ ...r }));
  const seen = new Set<number>();
  const problems: string[] = [];
  let filled = 0;
  table.slice(1).forEach((line, n) => {
    const at = `Line ${n + 2}`;
    const reg = regCol >= 0 ? (line[regCol] ?? "").trim() : "";
    const name = nameCol >= 0 ? (line[nameCol] ?? "").trim() : "";
    const who = name || reg || "?";
    let index = reg ? byReg.get(key(reg)) : undefined;
    if (index === undefined && name) {
      const k = nameKey(name);
      if (sameName.has(k)) return void problems.push(`${at}: two pupils are called ${name}. Add the registration number.`);
      index = byName.get(k);
    }
    if (index === undefined) return void problems.push(`${at}: ${who} is not in this class.`);
    if (seen.has(index)) return void problems.push(`${at}: ${who} appears twice. The first mark was kept.`);
    seen.add(index);

    const raw = (line[scoreCol] ?? "").trim();
    const remark = remarkCol >= 0 ? (line[remarkCol] ?? "").trim().slice(0, 200) : next[index].remark;
    if (!raw) {
      if (remarkCol >= 0 && remark) next[index].remark = remark;
      return;
    }
    // "12,5" (French decimal comma) and "12.5/20" are accepted.
    const score = Number(raw.replace(/\/.*$/, "").replace(/\s/g, "").replace(",", "."));
    if (!Number.isFinite(score)) return void problems.push(`${at}: "${raw}" is not a number (${who}).`);
    if (score < 0 || score > maxScore) return void problems.push(`${at}: ${raw} is not between 0 and ${maxScore} (${who}).`);
    next[index] = { ...next[index], score, remark };
    filled++;
  });
  // Not one pupil recognised: the file belongs to another class, which is clearer to say in one sentence.
  if (!seen.size)
    throw new Error(`None of the pupils in this file are in ${className}, so it looks like the list of another class. Use "Download class list" on this page to get the right list.`);
  return { rows: next, filled, problems };
}
