"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { type ApiError, api, label } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { AutoForm, type Row } from "@/components/resource";
import { Badge, Button, Card, ErrorBox, Modal, PageHeader, Spinner, cx, useFeedback, useFetch, useSynced } from "@/components/ui";

export default function RolesPage() {
  const { can } = useMe();
  const { toast, confirm } = useFeedback();
  const roles = useFetch<Row[]>("/roles");
  const catalogue = useFetch<Record<string, Record<string, string>>>("/roles/permissions");
  const [selectedId, setSelectedId] = useState("");
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const editable = can("roles.manage");
  const selected = roles.data?.find((r) => r.id === selectedId) ?? roles.data?.[0];
  const locked = !editable || selected?.key === "SUPER_ADMIN";
  const savedKey = selected ? `${selected.id}:${selected.permissions.join()}` : "";

  const [draft, setDraft] = useSynced(savedKey, () => selected?.permissions ?? [], [] as string[]);

  if (roles.error || catalogue.error) return <ErrorBox error={roles.error || catalogue.error} retry={roles.reload} />;
  if (!roles.data || !catalogue.data || !selected) return <Spinner />;

  const role = selected;
  const dirty = [...draft].sort().join() !== [...role.permissions].sort().join();
  const toggle = (keys: string[], on: boolean) => setDraft((d) => (on ? [...new Set([...d, ...keys])] : d.filter((k) => !keys.includes(k))));

  async function save() {
    if (!(await confirm({ title: `Update permissions for ${role.name}?`, text: `This changes what ${role.userCount} user(s) can do, effective immediately.`, action: "Save permissions" }))) return;
    setBusy(true);
    try {
      await api(`/roles/${role.id}`, { method: "PATCH", body: { permissions: draft } });
      toast("Permissions saved");
      roles.reload();
    } catch (e) {
      toast((e as ApiError).message, true);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!(await confirm({ title: `Delete role ${role.name}?`, action: "Delete", danger: true }))) return;
    try {
      await api(`/roles/${role.id}`, { method: "DELETE" });
      toast("Role deleted");
      setSelectedId("");
      roles.reload();
    } catch (e) {
      toast((e as ApiError).message, true);
    }
  }

  return (
    <>
      <PageHeader title="Roles & Permissions" subtitle="Permissions are enforced on the server for every request.">
        {editable && (
          <Button onClick={() => setAdding(true)}>
            <Plus className="size-4" /> Add role
          </Button>
        )}
      </PageHeader>
      <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
        <Card title="Roles">
          <ul className="space-y-1">
            {roles.data.map((r) => (
              <li key={r.id}>
                <button onClick={() => setSelectedId(r.id)} className={cx("w-full rounded-md px-3 py-2 text-left", r.id === role.id ? "bg-navy text-white" : "hover:bg-tint")}>
                  <span className="block font-semibold">{r.name}</span>
                  <span className={cx("text-[11px]", r.id === role.id ? "text-white/70" : "text-muted")}>
                    {r.userCount} user(s) · {r.permissions.length} permissions
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
        <Card
          title={role.name}
          action={
            <div className="flex items-center gap-2">
              {role.scope && <Badge value={role.scope} tone="blue" />}
              {editable && !role.isSystem && (
                <Button small variant="ghost" className="text-danger" onClick={remove}>
                  <Trash2 className="size-3.5" /> Delete
                </Button>
              )}
              {!locked && (
                <Button small disabled={!dirty} loading={busy} onClick={save}>
                  Save permissions
                </Button>
              )}
            </div>
          }
        >
          <p className="mb-4 text-muted">
            {role.description || "No description"}
            {role.key === "SUPER_ADMIN" && " · Super Admin always holds every permission."}
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {Object.entries(catalogue.data).map(([group, perms]) => {
              const keys = Object.keys(perms);
              return (
                <fieldset key={group} className="rounded-md border border-line p-3">
                  <legend className="px-1 text-xs font-bold text-navy">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" className="size-3.5 accent-brand" disabled={locked} checked={keys.every((k) => draft.includes(k))} onChange={(e) => toggle(keys, e.target.checked)} />
                      {group}
                    </label>
                  </legend>
                  {Object.entries(perms).map(([key, text]) => (
                    <label key={key} className="flex items-start gap-2 py-1">
                      <input type="checkbox" className="mt-0.5 size-3.5 accent-brand" disabled={locked} checked={draft.includes(key)} onChange={(e) => toggle([key], e.target.checked)} />
                      <span>{text}</span>
                    </label>
                  ))}
                </fieldset>
              );
            })}
          </div>
        </Card>
      </div>
      {adding && (
        <Modal title="Add a new role" onClose={() => setAdding(false)}>
          <AutoForm
            fields={[
              { name: "name", label: "Role Name", required: true, wide: true },
              { name: "description", label: "Description", type: "textarea" },
              {
                name: "scope",
                label: "Limit marks review to a section",
                type: "select",
                options: ["LOWER_PRIMARY", "UPPER_PRIMARY"].map((v) => ({ value: v, label: label(v) })),
                hint: "Only for Academic Administrator roles",
                wide: true,
              },
            ]}
            submitLabel="Create role"
            onCancel={() => setAdding(false)}
            onSubmit={async (v) => {
              const r = await api("/roles", { method: "POST", body: v });
              toast("Role created. Now choose its permissions.");
              setAdding(false);
              setSelectedId(r.id);
              roles.reload();
            }}
          />
        </Modal>
      )}
    </>
  );
}
