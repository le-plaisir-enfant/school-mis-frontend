"use client";

import { Download, Upload } from "lucide-react";
import { type FormEvent, useState } from "react";
import { type ApiError, api, download, fmtDate, label } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { Resource } from "@/components/resource";
import { Badge, Button, ErrorBox, Field, Modal, Select, inputClass, useFeedback } from "@/components/ui";

const CATEGORIES = ["GENERAL", "POLICY", "ACADEMIC", "ADMINISTRATION", "FINANCE", "STAFF", "STUDENT"];
const OWNER_TYPES = ["GENERAL", "STUDENT", "STAFF", "FINANCE"];
const size = (b: number) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

function UploadDialog({ onClose }: { onClose: (done: boolean) => void }) {
  const { toast } = useFeedback();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("GENERAL");
  const [ownerType, setOwnerType] = useState("GENERAL");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!file) return setError("Choose a file to upload");
    const form = new FormData();
    form.append("file", file);
    form.append("title", title);
    form.append("category", category);
    form.append("ownerType", ownerType);
    setBusy(true);
    setError("");
    try {
      await api("/documents", { method: "POST", form });
      toast("Document uploaded");
      onClose(true);
    } catch (err) {
      setError((err as ApiError).message);
      setBusy(false);
    }
  }

  return (
    <Modal title="Upload document" onClose={() => onClose(false)}>
      <form onSubmit={submit} className="space-y-3">
        <Field label="File" required hint="PDF, Word, Excel, CSV, image or text · up to 10 MB">
          <input type="file" required className="block w-full text-xs file:mr-3 file:h-9 file:rounded-md file:border-0 file:bg-tint file:px-3 file:font-semibold file:text-navy" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </Field>
        <Field label="Title" hint="Leave empty to use the file name">
          <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Category">
            <Select value={category} onChange={setCategory} options={CATEGORIES} placeholder={null} />
          </Field>
          <Field label="Who can see it" hint="Student, staff and finance documents need that module’s permission">
            <Select value={ownerType} onChange={setOwnerType} placeholder={null} options={OWNER_TYPES.map((o) => ({ value: o, label: o === "GENERAL" ? "Everyone with document access" : `${label(o)} records staff` }))} />
          </Field>
        </div>
        {error && <ErrorBox error={error} />}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onClose(false)}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            Upload
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function DocumentsPage() {
  const { can } = useMe();
  const { toast, confirm } = useFeedback();
  const [uploading, setUploading] = useState(false);
  const [version, setVersion] = useState(0);
  return (
    <>
      <Resource
        title="Documents"
        subtitle="School files and archives. Documents attached to a student are also listed on the student’s profile."
        endpoint="/documents"
        noun="document"
        reloadKey={version}
        filters={[
          { name: "category", label: "Categories", options: CATEGORIES },
          { name: "ownerType", label: "Types", options: OWNER_TYPES },
        ]}
        columns={[
          { key: "title", label: "Document", sortable: true, render: (d) => <><span className="font-semibold">{d.title}</span><span className="block text-xs text-muted">{d.fileName} · {size(d.size)}</span></> },
          { key: "category", label: "Category", render: (d) => <Badge value={d.category} tone="blue" /> },
          { key: "ownerType", label: "Belongs To", render: (d) => label(d.ownerType) },
          { key: "uploadedByName", label: "Uploaded By" },
          { key: "createdAt", label: "Date", sortable: true, render: (d) => fmtDate(d.createdAt) },
        ]}
        headerActions={() =>
          can("documents.manage") && (
            <Button onClick={() => setUploading(true)}>
              <Upload className="size-4" /> Upload document
            </Button>
          )
        }
        rowActions={(d, reload) => (
          <>
            <Button small variant="ghost" aria-label="Download" title="Download" onClick={() => download(`/documents/${d.id}/download`, d.fileName).catch((e) => toast(e.message, true))}>
              <Download className="size-3.5" />
            </Button>
            {can("documents.manage") && (
              <Button
                small
                variant="ghost"
                className="text-danger"
                onClick={async () =>
                  (await confirm({ title: `Delete ${d.title}?`, text: "The file is removed permanently.", action: "Delete", danger: true })) &&
                  api(`/documents/${d.id}`, { method: "DELETE" }).then(reload, (e: ApiError) => toast(e.message, true))
                }
              >
                Delete
              </Button>
            )}
          </>
        )}
      />
      {uploading && (
        <UploadDialog
          onClose={(done) => {
            setUploading(false);
            if (done) setVersion((v) => v + 1);
          }}
        />
      )}
    </>
  );
}
