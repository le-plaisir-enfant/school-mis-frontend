/** Students in Excel: the file to fill in for an import, reading it back, and the export. */

import { parseTable } from "./marks-csv";

/** Column titles of the import file, in the order of the school's registration form. Only the two names are required. */
export const STUDENT_COLUMNS = [
  "firstName",
  "lastName",
  "gender",
  "dateOfBirth",
  "nationality",
  "class",
  "disability",
  "fatherName",
  "fatherId",
  "fatherPhone",
  "fatherEmail",
  "motherName",
  "motherId",
  "motherPhone",
  "motherEmail",
  "guardianName",
  "province",
  "district",
  "sector",
  "cell",
  "village",
  "previousSchool",
  "previousSchoolSdmsCode",
  "personality",
  "chronicIllness",
  "diet",
  "insurance",
  "legalRepresentative",
  "legalRepresentativeName",
  "registrationDate",
  "preparedBy",
];

const EXAMPLE: Record<string, string> = {
  firstName: "Aline",
  lastName: "Uwase",
  gender: "F",
  dateOfBirth: "2019-03-02",
  nationality: "Rwandan",
  class: "P1 A",
  fatherName: "Jean Uwase",
  fatherId: "1198080000000000",
  fatherPhone: "+250780000000",
  motherName: "Marie Mukamana",
  motherPhone: "+250781111111",
  province: "Kigali City",
  district: "Gasabo",
  sector: "Rusororo",
  cell: "Nyagahinga",
  personality: "Sociable",
  insurance: "RSSB",
  legalRepresentative: "FATHER",
  legalRepresentativeName: "Jean Uwase",
  registrationDate: "2026-09-01",
  preparedBy: "Secretary",
};

const DATE_COLUMNS = ["dateOfBirth", "registrationDate"];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Excel shows dates in many ways; the MIS wants 2019-03-02. Text it cannot read is left for the server to report. */
function dateText(v: unknown): string {
  if (v instanceof Date) return iso(new Date(v.getTime() + v.getTimezoneOffset() * 60000));
  const s = String(v ?? "").trim();
  const dmy = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
  return dmy ? `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}` : s;
}

async function save(rows: (string | null)[][], fileName: string, sheet: string) {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const [header, ...body] = rows;
  await writeXlsxFile(
    [header.map((value) => ({ value: value ?? "", fontWeight: "bold" as const })), ...body.map((r) => r.map((value) => value || null))],
    { columns: header.map((h) => ({ width: Math.max(14, String(h).length + 4) })), sheet },
  ).toFile(fileName);
}

/** An Excel file with the right column titles and one example line. */
export const downloadStudentsTemplate = () =>
  save([STUDENT_COLUMNS, STUDENT_COLUMNS.map((c) => EXAMPLE[c] ?? null)], "students to import.xlsx", "Students");

/** Turns the server's export into an Excel workbook on the user's computer. */
export async function downloadStudentsWorkbook(csvText: string) {
  const table = parseTable(csvText);
  if (!table.length) throw new Error("There are no students to export");
  await save(table, `students ${iso(new Date())}.xlsx`, "Students");
}

/** Reads the first sheet of an Excel workbook into one object per student, keyed by the column titles. */
export async function readStudentsFile(file: File): Promise<Record<string, string>[]> {
  if (!/\.xlsx$/i.test(file.name)) throw new Error("Choose an Excel file (.xlsx). In Excel use File > Save As > Excel Workbook if yours has another format.");
  const { readSheet } = await import("read-excel-file/browser");
  const data = await readSheet(file).catch(() => {
    throw new Error("This Excel file could not be read. Save it again as an Excel Workbook (.xlsx) and retry.");
  });
  const [header, ...body] = data.filter((r) => r.some((c) => c != null && String(c).trim()));
  if (!header) throw new Error("The file is empty. Download the Excel template to see the expected columns.");
  // Titles are matched without regard to capitals or spaces ("First Name" = firstName).
  const key = (h: unknown) => String(h ?? "").replace(/[\s_.-]/g, "").toLowerCase();
  const names = header.map((h) => STUDENT_COLUMNS.find((c) => c.toLowerCase() === key(h)) ?? (key(h) === "regno" ? "regNo" : key(h) === "status" ? "status" : ""));
  if (!names.includes("firstName") || !names.includes("lastName")) throw new Error("The first line must hold the column titles, including firstName and lastName. Download the Excel template to start from.");
  return body.map((r) => Object.fromEntries(names.flatMap((name, i) => (name ? [[name, DATE_COLUMNS.includes(name) ? dateText(r[i]) : String(r[i] ?? "").trim()]] : []))));
}
