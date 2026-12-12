"use client";

import { Download, FileSpreadsheet, Upload } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { type ApiError, api, fmtDate, today } from "@/lib/api";
import { STUDENT_COLUMNS, downloadStudentsTemplate, downloadStudentsWorkbook, readStudentsFile } from "@/lib/students-excel";
import { LEGAL_REPRESENTATIVES, PERSONALITIES, PROVINCES } from "@/lib/school";
import { useMe } from "@/lib/auth";
import { AutoForm, Resource } from "@/components/resource";
import { Badge, Button, ErrorBox, Modal, SOURCES, useFeedback } from "@/components/ui";

const STATUSES = ["ACTIVE", "SUSPENDED", "LEFT", "GRADUATED"];
const GENDERS = [
  { value: "F", label: "Girl" },
  { value: "M", label: "Boy" },
];
export default function StudentsPage() {
  const { can } = useMe();
  const { toast } = useFeedback();
  const fileRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<{ message: string; errors: string[] } | null>(null);
  const [promoting, setPromoting] = useState(false);
  const [version, setVersion] = useState(0);

  async function importFile(file: File) {
    try {
      const rows = await readStudentsFile(file);
      if (!rows.length) throw new Error("The file has column titles but no students under them.");
      const r = await api("/students/import", { method: "POST", body: { rows } });
      toast(`${r.created} student(s) imported`);
      setVersion((v) => v + 1);
    } catch (e) {
      const err = e as ApiError;
      setImportError({ message: err.message, errors: err.errors ?? [] });
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <>
      <Resource
        title="Students"
        subtitle="Registration records, class placement and history."
        endpoint="/students"
        noun="student"
        write={["students.manage"]}
        canDelete={false}
        reloadKey={version}
        filters={[
          { name: "classId", label: "Classes", source: SOURCES.classes },
          { name: "academicYearId", label: "Years (history)", source: SOURCES.years },
          { name: "status", label: "Statuses", options: STATUSES },
          { name: "enteredById", label: "Registered by (anyone)", source: SOURCES.staffUsers },
        ]}
        columns={[
          { key: "regNo", label: "Reg. No.", sortable: true },
          {
            key: "lastName",
            label: "Name",
            sortable: true,
            render: (r) => (
              <Link href={`/students/${r.id}`} className="font-semibold text-brand hover:underline">
                {r.lastName} {r.firstName}
              </Link>
            ),
          },
          { key: "gender", label: "Gender", render: (r) => GENDERS.find((g) => g.value === r.gender)?.label ?? "—" },
          { key: "currentClass", label: "Class", render: (r) => r.currentClass?.name ?? "—" },
          { key: "level", label: "Level", render: (r) => r.currentClass?.level?.name ?? "—" },
          { key: "status", label: "Status", render: (r) => <Badge value={r.status} /> },
          {
            key: "registrationDate",
            label: "Registered",
            sortable: true,
            render: (r) => (
              <span className="block leading-tight">
                <span className="block font-medium">{r.enteredBy?.fullName ?? (r.preparedBy || "—")}</span>
                <span className="block whitespace-nowrap text-[11px] text-muted">{fmtDate(r.registrationDate ?? r.createdAt)}</span>
              </span>
            ),
          },
        ]}
        wideForm
        fields={[
          { name: "firstName", label: "First Name", required: true, section: "1. Student Information" },
          { name: "lastName", label: "Last Name", required: true },
          { name: "gender", label: "Gender", type: "select", options: GENDERS },
          { name: "dateOfBirth", label: "Date of Birth", type: "date" },
          { name: "nationality", label: "Nationality", from: (r) => r.nationality ?? "Rwandan" },
          { name: "classId", label: "Level / Class", type: "select", source: SOURCES.classes, from: (r) => r.currentClass?.id },
          { name: "disability", label: "Disability", wide: true, placeholder: "Leave empty if none" },

          { name: "fatherName", label: "Father’s Name", createOnly: true, section: "2. Parent & Guardian Information" },
          { name: "fatherId", label: "Father’s ID No.", createOnly: true },
          { name: "fatherPhone", label: "Father’s Phone", createOnly: true },
          { name: "fatherEmail", label: "Father’s Email", type: "email", createOnly: true },
          { name: "motherName", label: "Mother’s Name", createOnly: true },
          { name: "motherId", label: "Mother’s ID No.", createOnly: true },
          { name: "motherPhone", label: "Mother’s Phone", createOnly: true },
          { name: "motherEmail", label: "Mother’s Email", type: "email", createOnly: true },
          { name: "guardianName", label: "Guardian’s Name", createOnly: true, wide: true, hint: "Only if the child lives with someone other than the parents" },

          { name: "province", label: "Province", type: "select", options: PROVINCES, section: "3. Place of Residence" },
          { name: "district", label: "District" },
          { name: "sector", label: "Sector" },
          { name: "cell", label: "Cell" },
          { name: "village", label: "Village" },

          { name: "previousSchool", label: "School Name", section: "4. Previous School" },
          { name: "previousSchoolSdmsCode", label: "SDMS Code" },
          { name: "previousSchoolProvince", label: "Province", type: "select", options: PROVINCES },
          { name: "previousSchoolDistrict", label: "District" },
          { name: "previousSchoolSector", label: "Sector" },

          { name: "personality", label: "Child’s Personality", type: "select", options: PERSONALITIES, section: "5. Health & Personality" },
          { name: "chronicIllness", label: "Chronic Illness", placeholder: "Leave empty if none" },
          { name: "diet", label: "Medical or Religious Diet" },
          { name: "insurance", label: "Health Insurance", placeholder: "RSSB, MMI, Radiant…" },

          { name: "legalRepresentative", label: "Legal Representative", type: "select", options: LEGAL_REPRESENTATIVES, section: "6. Declaration" },
          { name: "legalRepresentativeName", label: "Representative’s Full Name" },
          { name: "registrationDate", label: "Date on the Form", type: "date", from: (r) => r.registrationDate ?? (r.id ? "" : today()) },

          { name: "status", label: "Status", type: "select", options: STATUSES, from: (r) => r.status ?? "ACTIVE", section: "Office Use" },
          { name: "preparedBy", label: "Information Prepared By", hint: "Who collected the registration information, e.g. the Secretary" },
          { name: "notes", label: "Notes", type: "textarea" },
        ]}
        toBody={({ fatherName, fatherId, fatherPhone, fatherEmail, motherName, motherId, motherPhone, motherEmail, guardianName, ...v }, editing) => ({
          ...v,
          status: v.status || "ACTIVE",
          nationality: v.nationality || "Rwandan",
          ...(editing
            ? {}
            : {
                father: { fullName: fatherName, nationalId: fatherId, phone: fatherPhone, email: fatherEmail },
                mother: { fullName: motherName, nationalId: motherId, phone: motherPhone, email: motherEmail },
                guardian: { fullName: guardianName },
              }),
        })}
        headerActions={() => (
          <>
            {can("students.manage") && (
              <Button variant="outline" onClick={() => setPromoting(true)}>
                Promote class
              </Button>
            )}
            {can("students.transfer") && (
              <>
                <input ref={fileRef} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="hidden" onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
                <Button variant="outline" title="Download the Excel file to fill in" onClick={() => downloadStudentsTemplate().catch((e: Error) => toast(e.message, true))}>
                  <FileSpreadsheet className="size-4" /> Excel template
                </Button>
                <Button variant="outline" onClick={() => fileRef.current?.click()}>
                  <Upload className="size-4" /> Import Excel
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    api<string>("/students/export")
                      .then(downloadStudentsWorkbook)
                      .catch((e: Error) => toast(e.message, true))
                  }
                >
                  <Download className="size-4" /> Export Excel
                </Button>
              </>
            )}
          </>
        )}
      />
      {importError && (
        <Modal title="Import not completed" onClose={() => setImportError(null)}>
          <ErrorBox error={importError.message} />
          {importError.errors.length > 0 && (
            <ul className="mt-3 max-h-48 list-disc overflow-y-auto pl-5 text-xs">
              {importError.errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
          <p className="mb-1 mt-4 text-xs font-semibold text-navy">The Excel file needs these column titles on its first line (only firstName and lastName are required). Use “Excel template” to get a ready file.</p>
          <p className="rounded-md bg-tint/60 p-2 text-[11px] leading-relaxed">{STUDENT_COLUMNS.join(", ")}</p>
        </Modal>
      )}
      {promoting && (
        <Modal title="Promote a class" onClose={() => setPromoting(false)}>
          <p className="mb-4 text-muted">Moves every active student of a class into a new class for the chosen academic year. Their previous class stays in their history.</p>
          <AutoForm
            fields={[
              { name: "fromClassId", label: "Current Class", type: "select", source: SOURCES.classes, required: true },
              { name: "toClassId", label: "New Class", type: "select", source: SOURCES.classes, required: true },
              { name: "academicYearId", label: "Academic Year", type: "select", source: SOURCES.years, required: true, wide: true },
            ]}
            submitLabel="Promote students"
            onCancel={() => setPromoting(false)}
            onSubmit={async (v) => {
              const r = await api("/students/promote", { method: "POST", body: v });
              toast(`${r.moved} student(s) moved`);
              setPromoting(false);
              setVersion((x) => x + 1);
            }}
          />
        </Modal>
      )}
    </>
  );
}
