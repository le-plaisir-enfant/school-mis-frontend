"use client";

import { Download, Upload } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { type ApiError, api, download, qs } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { AutoForm, Resource } from "@/components/resource";
import { Badge, Button, ErrorBox, Modal, SOURCES, useFeedback } from "@/components/ui";

const STATUSES = ["ACTIVE", "SUSPENDED", "LEFT", "GRADUATED"];
const GENDERS = [
  { value: "F", label: "Girl" },
  { value: "M", label: "Boy" },
];
const TEMPLATE = "firstName,lastName,gender,dateOfBirth,nationality,address,class,guardianName,guardianRelationship,guardianPhone,guardianEmail,preparedBy\nAline,Uwase,F,2019-03-02,Rwandan,Kigali,P1 A,Jean Uwase,Father,+250780000000,,Secretary";

export default function StudentsPage() {
  const { can } = useMe();
  const { toast } = useFeedback();
  const fileRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<{ message: string; errors: string[] } | null>(null);
  const [promoting, setPromoting] = useState(false);
  const [version, setVersion] = useState(0);

  async function importFile(file: File) {
    try {
      const r = await api("/students/import", { method: "POST", body: { csv: await file.text() } });
      toast(`${r.created} student(s) imported`);
      setVersion((v) => v + 1);
    } catch (e) {
      const err = e as ApiError;
      setImportError({ message: err.message, errors: err.errors });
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
        ]}
        fields={[
          { name: "firstName", label: "First Name", required: true },
          { name: "lastName", label: "Last Name", required: true },
          { name: "gender", label: "Gender", type: "select", options: GENDERS },
          { name: "dateOfBirth", label: "Date of Birth", type: "date" },
          { name: "nationality", label: "Nationality", from: (r) => r.nationality ?? "Rwandan" },
          { name: "classId", label: "Class", type: "select", source: SOURCES.classes, from: (r) => r.currentClass?.id },
          { name: "address", label: "Home Address", wide: true },
          { name: "status", label: "Status", type: "select", options: STATUSES, from: (r) => r.status ?? "ACTIVE" },
          { name: "preparedBy", label: "Information Prepared By", hint: "Who collected the registration information, e.g. the Secretary" },
          { name: "guardianName", label: "Parent/Guardian Name", createOnly: true },
          { name: "guardianRelationship", label: "Relationship", createOnly: true, placeholder: "Mother, Father, Guardian…" },
          { name: "guardianPhone", label: "Guardian Phone", createOnly: true },
          { name: "guardianEmail", label: "Guardian Email", type: "email", createOnly: true },
          { name: "notes", label: "Notes", type: "textarea" },
        ]}
        toBody={({ guardianName, guardianRelationship, guardianPhone, guardianEmail, ...v }, editing) => ({
          ...v,
          status: v.status || "ACTIVE",
          nationality: v.nationality || "Rwandan",
          ...(editing ? {} : { guardian: { fullName: guardianName, relationship: guardianRelationship, phone: guardianPhone, email: guardianEmail } }),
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
                <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
                <Button variant="outline" onClick={() => fileRef.current?.click()}>
                  <Upload className="size-4" /> Import CSV
                </Button>
                <Button variant="outline" onClick={() => download(`/students/export${qs({})}`, "students.csv").catch((e) => toast(e.message, true))}>
                  <Download className="size-4" /> Export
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
          <p className="mb-1 mt-4 text-xs font-semibold text-navy">Expected CSV format (first line is the header; only firstName and lastName are required):</p>
          <pre className="overflow-x-auto rounded-md bg-tint/60 p-2 text-[11px]">{TEMPLATE}</pre>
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
