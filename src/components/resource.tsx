"use client";

import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { ApiError, api, qs } from "@/lib/api";
import { useMe } from "@/lib/auth";
import {
  Button,
  Card,
  type Column,
  DataTable,
  ErrorBox,
  Field,
  Modal,
  type Option,
  PageHeader,
  Pagination,
  Select,
  type Source,
  Spinner,
  inputClass,
  useFeedback,
  useFetch,
} from "./ui";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;

export interface FormField {
  name: string;
  label: string;
  type?: "text" | "number" | "date" | "datetime-local" | "time" | "email" | "textarea" | "select" | "checkbox";
  options?: (Option | string)[];
  source?: Source;
  required?: boolean;
  hint?: string;
  /** Only shown when creating. */
  createOnly?: boolean;
  /** Initial value when editing, if it is not simply row[name]. */
  from?: (row: Row) => unknown;
  placeholder?: string;
  wide?: boolean;
}

export interface FilterDef {
  name: string;
  label: string;
  type?: "select" | "date";
  options?: (Option | string)[];
  source?: Source;
}

/** A form rendered from field definitions; used by Resource and by custom dialogs. */
export function AutoForm({
  fields,
  initial,
  submitLabel = "Save",
  onSubmit,
  onCancel,
  editing,
}: {
  fields: FormField[];
  initial?: Row;
  submitLabel?: string;
  onSubmit: (values: Row) => Promise<void>;
  onCancel: () => void;
  editing?: boolean;
}) {
  const shown = fields.filter((f) => !(editing && f.createOnly));
  const [values, setValues] = useState<Row>(() =>
    Object.fromEntries(
      shown.map((f) => {
        const raw = initial ? (f.from ? f.from(initial) : initial[f.name]) : undefined;
        let v = raw ?? (f.type === "checkbox" ? false : "");
        if (f.type === "datetime-local" && typeof v === "string" && v) v = new Date(new Date(v).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        if (f.type === "time" && typeof v === "string") v = v.slice(0, 5);
        return [f.name, v];
      }),
    ),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (name: string, v: unknown) => setValues((s) => ({ ...s, [name]: v }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const out = { ...values };
      for (const f of shown) {
        if (f.type === "number" && out[f.name] !== "") out[f.name] = Number(out[f.name]);
        if (f.type === "datetime-local" && out[f.name]) out[f.name] = new Date(out[f.name]).toISOString();
      }
      await onSubmit(out);
    } catch (err) {
      const e2 = err as ApiError;
      setError([e2.message, ...(e2.errors ?? [])].join(" · "));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {shown.map((f) => (
          <div key={f.name} className={f.type === "textarea" || f.wide ? "sm:col-span-2" : ""}>
            {f.type === "checkbox" ? (
              <label className="flex h-9 items-center gap-2 font-semibold text-navy sm:mt-5">
                <input type="checkbox" className="size-4 accent-brand" checked={!!values[f.name]} onChange={(e) => set(f.name, e.target.checked)} />
                {f.label}
              </label>
            ) : (
              <Field label={f.label} required={f.required} hint={f.hint}>
                {f.type === "select" ? (
                  <Select value={String(values[f.name] ?? "")} onChange={(v) => set(f.name, v)} options={f.options} source={f.source} required={f.required} />
                ) : f.type === "textarea" ? (
                  <textarea className={`${inputClass} h-28 py-2`} value={values[f.name]} required={f.required} placeholder={f.placeholder} onChange={(e) => set(f.name, e.target.value)} />
                ) : (
                  <input
                    className={inputClass}
                    type={f.type ?? "text"}
                    step={f.type === "number" ? "any" : undefined}
                    min={f.type === "number" ? 0 : undefined}
                    value={values[f.name]}
                    required={f.required}
                    placeholder={f.placeholder}
                    onChange={(e) => set(f.name, e.target.value)}
                  />
                )}
              </Field>
            )}
          </div>
        ))}
      </div>
      {error && <ErrorBox error={error} />}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={busy}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

/** Debounced search box + filters + sort + pagination state, as a query string. */
export function useListQuery(defaults: Row = {}) {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [filters, setFilters] = useState<Row>({});
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" } | undefined>();
  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);
  return {
    search,
    setSearch,
    filters,
    setFilter: (name: string, v: string) => {
      setFilters((f) => ({ ...f, [name]: v }));
      setPage(1);
    },
    page,
    setPage,
    sort,
    toggleSort: (key: string) => setSort((s) => ({ key, dir: s?.key === key && s.dir === "asc" ? "desc" : "asc" })),
    query: qs({ ...defaults, ...filters, search: debounced, page, sort: sort?.key, dir: sort?.dir }),
  };
}

export function FilterBar({ list, filters, searchable = true, children }: { list: ReturnType<typeof useListQuery>; filters?: FilterDef[]; searchable?: boolean; children?: ReactNode }) {
  return (
    <div className="no-print mb-3 flex flex-wrap items-center gap-2">
      {searchable && (
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted" />
          <input aria-label="Search" className={`${inputClass} rounded-full bg-tint pl-8`} placeholder="Search…" value={list.search} onChange={(e) => list.setSearch(e.target.value)} />
        </div>
      )}
      {filters?.map((f) =>
        f.type === "date" ? (
          <label key={f.name} className="flex items-center gap-1.5 text-xs font-semibold text-navy">
            {f.label}
            <input type="date" className={`${inputClass} w-36!`} value={list.filters[f.name] ?? ""} onChange={(e) => list.setFilter(f.name, e.target.value)} />
          </label>
        ) : (
          <Select key={f.name} aria-label={f.label} className="w-44" value={list.filters[f.name] ?? ""} onChange={(v) => list.setFilter(f.name, v)} options={f.options} source={f.source} placeholder={`All ${f.label.toLowerCase()}`} />
        ),
      )}
      {children}
    </div>
  );
}

/**
 * A complete list screen for one API resource: search, filters, sortable
 * table, pagination, and create / edit / delete dialogs when permitted.
 */
export function Resource({
  title,
  subtitle,
  endpoint,
  columns,
  fields,
  filters,
  write,
  noun = "record",
  searchable = true,
  defaults,
  toBody,
  afterSave,
  rowActions,
  headerActions,
  canDelete = true,
  canCreate = true,
  embedded,
  reloadKey,
}: {
  title: string;
  subtitle?: string;
  endpoint: string;
  columns: Column<Row>[];
  fields?: FormField[];
  filters?: FilterDef[];
  /** Permissions that allow create / edit / delete. Omit for read-only lists. */
  write?: string[];
  noun?: string;
  searchable?: boolean;
  defaults?: Row;
  toBody?: (values: Row, editing: Row | null) => Row;
  afterSave?: (result: Row, editing: Row | null) => void;
  rowActions?: (row: Row, reload: () => void) => ReactNode;
  headerActions?: (reload: () => void) => ReactNode;
  canDelete?: boolean;
  canCreate?: boolean;
  /** Render without the page header (inside a tab). */
  embedded?: boolean;
  reloadKey?: unknown;
}) {
  const { can } = useMe();
  const { toast, confirm } = useFeedback();
  const list = useListQuery(defaults);
  const { data, loading, error, reload } = useFetch<{ items: Row[]; total: number; page: number; limit: number }>(`${endpoint}${list.query}`);
  const [form, setForm] = useState<{ row: Row | null } | null>(null);
  const writable = !!write && !!fields && can(...write);
  useEffect(() => {
    if (reloadKey !== undefined) reload();
  }, [reloadKey, reload]);

  async function save(values: Row) {
    const editing = form?.row ?? null;
    const body = toBody ? toBody(values, editing) : values;
    const result = await api(editing ? `${endpoint}/${editing.id}` : endpoint, { method: editing ? "PATCH" : "POST", body });
    toast(editing ? "Changes saved" : `${noun[0].toUpperCase()}${noun.slice(1)} created`);
    setForm(null);
    reload();
    afterSave?.(result, editing);
  }

  async function remove(row: Row) {
    if (!(await confirm({ title: `Delete this ${noun}?`, text: "This cannot be undone.", action: "Delete", danger: true }))) return;
    try {
      await api(`${endpoint}/${row.id}`, { method: "DELETE" });
      toast(`${noun[0].toUpperCase()}${noun.slice(1)} deleted`);
      reload();
    } catch (e) {
      toast((e as ApiError).message, true);
    }
  }

  const cols: Column<Row>[] = [
    ...columns,
    ...(writable || rowActions
      ? [
          {
            key: "_actions",
            label: "Actions",
            right: true,
            render: (row: Row) => (
              <div className="flex items-center justify-end gap-1">
                {rowActions?.(row, reload)}
                {writable && (
                  <>
                    <Button small variant="ghost" aria-label={`Edit ${noun}`} title="Edit" onClick={() => setForm({ row })}>
                      <Pencil className="size-3.5" />
                    </Button>
                    {canDelete && (
                      <Button small variant="ghost" aria-label={`Delete ${noun}`} title="Delete" className="text-danger" onClick={() => remove(row)}>
                        <Trash2 className="size-3.5" />
                      </Button>
                    )}
                  </>
                )}
              </div>
            ),
          },
        ]
      : []),
  ];

  const actions = (
    <>
      {headerActions?.(reload)}
          {writable && canCreate && (
        <Button onClick={() => setForm({ row: null })}>
          <Plus className="size-4" /> Add a new {noun}
        </Button>
      )}
    </>
  );

  return (
    <>
      {embedded ? <div className="no-print mb-3 flex flex-wrap justify-end gap-2">{actions}</div> : <PageHeader title={title} subtitle={subtitle}>{actions}</PageHeader>}
      <Card>
        {(searchable || filters) && <FilterBar list={list} filters={filters} searchable={searchable} />}
        {error ? (
          <ErrorBox error={error} retry={reload} />
        ) : loading && !data ? (
          <Spinner />
        ) : (
          <>
            <DataTable
              columns={cols}
              rows={data?.items ?? []}
              sort={list.sort}
              onSort={list.toggleSort}
              empty={list.search || Object.values(list.filters).some(Boolean) ? "No results match your search" : `No ${noun}s yet`}
              emptyHint={writable && canCreate && !list.search ? `Use “Add ${noun}” to create the first one.` : undefined}
            />
            <Pagination page={data?.page ?? 1} limit={data?.limit ?? 20} total={data?.total ?? 0} onPage={list.setPage} />
          </>
        )}
      </Card>
      {form && fields && (
        <Modal title={form.row ? `Edit ${noun}` : `Add ${noun}`} onClose={() => setForm(null)}>
          <AutoForm fields={fields} initial={form.row ?? undefined} editing={!!form.row} onSubmit={save} onCancel={() => setForm(null)} submitLabel={form.row ? "Save changes" : `Add ${noun}`} />
        </Modal>
      )}
    </>
  );
}
