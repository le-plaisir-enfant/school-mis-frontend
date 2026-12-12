"use client";

import { Pencil, Plus, Search, Trash2, Upload, X } from "lucide-react";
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
  /** "image" stores one uploaded picture address, "images" a list of them. */
  type?: "text" | "number" | "date" | "datetime-local" | "time" | "email" | "textarea" | "select" | "checkbox" | "image" | "images";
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
  /** Starts a new titled group of fields, shown as a heading above this field. */
  section?: string;
}

export interface FilterDef {
  name: string;
  label: string;
  type?: "select" | "date";
  options?: (Option | string)[];
  source?: Source;
}

/** Upload pictures for the public website; keeps their addresses. */
export function ImageInput({ value, onChange, multiple }: { value: string | string[]; onChange: (v: string | string[]) => void; multiple?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const list = (Array.isArray(value) ? value : value ? [value] : []).filter(Boolean);

  async function upload(files: FileList) {
    setBusy(true);
    setError("");
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.append("file", file);
        urls.push((await api<{ url: string }>("/website-media", { method: "POST", form })).url);
      }
      onChange(multiple ? [...list, ...urls] : urls[0]);
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {list.map((src, i) => (
          <span key={src + i} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="h-16 w-24 rounded-md border border-line bg-tint object-cover" />
            <button
              type="button"
              aria-label="Remove picture"
              onClick={() => onChange(multiple ? list.filter((_, j) => j !== i) : "")}
              className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-danger text-white shadow"
            >
              <X className="size-3" />
            </button>
          </span>
        ))}
        {(multiple || !list.length) && (
          <label className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-black/15 px-3 text-xs font-semibold text-navy hover:bg-tint ${busy ? "pointer-events-none opacity-50" : ""}`}>
            <Upload className="size-3.5" /> {busy ? "Uploading…" : multiple ? "Add pictures" : "Upload picture"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple={multiple}
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) void upload(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        )}
      </div>
      {error && <p className="mt-1 text-[11px] font-semibold text-danger">{error}</p>}
    </div>
  );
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
        // `from` also supplies the starting value of a new record (it then receives an empty row).
        const raw = f.from ? f.from(initial ?? {}) : initial?.[f.name];
        let v = raw ?? (f.type === "checkbox" ? false : f.type === "images" ? [] : "");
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
        {shown.map((f) => [
          f.section && (
            <h3 key={`${f.name}-section`} className="mt-2 border-b border-line pb-1 text-xs font-bold uppercase tracking-wide text-brand first:mt-0 sm:col-span-2">
              {f.section}
            </h3>
          ),
          <div key={f.name} className={f.type === "textarea" || f.type === "images" || f.wide ? "sm:col-span-2" : ""}>
            {f.type === "image" || f.type === "images" ? (
              // Not wrapped in a <label>: clicking the caption must not press a button inside.
              <div>
                <p className="mb-1 text-xs font-semibold text-navy">{f.label}</p>
                <ImageInput multiple={f.type === "images"} value={values[f.name]} onChange={(v) => set(f.name, v)} />
                {f.hint && <p className="mt-1 text-[11px] text-muted">{f.hint}</p>}
              </div>
            ) : f.type === "checkbox" ? (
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
          </div>,
        ])}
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
  wideForm,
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
  /** Use the wider dialog for long forms. */
  wideForm?: boolean;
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
        <Modal wide={wideForm} title={form.row ? `Edit ${noun}` : `Add ${noun}`} onClose={() => setForm(null)}>
          <AutoForm fields={fields} initial={form.row ?? undefined} editing={!!form.row} onSubmit={save} onCancel={() => setForm(null)} submitLabel={form.row ? "Save changes" : `Add ${noun}`} />
        </Modal>
      )}
    </>
  );
}
