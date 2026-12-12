"use client";

import { Loader2, X } from "lucide-react";
import {
  type ButtonHTMLAttributes,
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { ApiError, api, label } from "@/lib/api";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export { cx };

/* ───────── Buttons & inputs ───────── */

const VARIANTS = {
  primary: "bg-navy text-white hover:bg-brand",
  secondary: "bg-tint text-navy hover:bg-[#d6defa]",
  outline: "border border-navy/30 text-navy hover:bg-tint",
  danger: "bg-danger text-white hover:bg-[#b3090b]",
  ghost: "text-navy hover:bg-tint",
};

export function Button({
  variant = "primary",
  loading,
  small,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS; loading?: boolean; small?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      disabled={rest.disabled || loading}
      className={cx(
        "inline-flex items-center justify-center gap-1.5 rounded-md font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50",
        small ? "h-7 px-2.5 text-xs" : "h-9 px-4 text-[13px]",
        VARIANTS[variant],
        className,
      )}
    >
      {loading && <Loader2 className="size-3.5 animate-spin" />}
      {/* Wrapped so the spinner can still be inserted after the browser's page translation has rewritten the text. */}
      <span className="contents">{children}</span>
    </button>
  );
}

export const inputClass =
  "h-9 w-full rounded-md border border-black/15 bg-white px-3 text-[13px] text-black placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:bg-black/5";

export function Field({ label: text, required, hint, children }: { label: string; required?: boolean; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-navy">
        {text}
        {required && <span className="text-danger"> *</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted">{hint}</span>}
    </label>
  );
}

/* ───────── Feedback ───────── */

export function Spinner({ text = "Loading…" }: { text?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-muted" role="status">
      <Loader2 className="size-4 animate-spin" /> {text}
    </div>
  );
}

export function ErrorBox({ error, retry }: { error: string; retry?: () => void }) {
  return (
    <div role="alert" className="flex items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-danger">
      <span>{error}</span>
      {retry && (
        <Button small variant="outline" onClick={retry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="py-10 text-center">
      <p className="font-semibold text-navy">{title}</p>
      {hint && <p className="mt-1 text-muted">{hint}</p>}
    </div>
  );
}

const TONES: Record<string, string> = {
  green: "bg-ok/10 text-ok",
  red: "bg-danger/10 text-danger",
  orange: "bg-warn/10 text-warn",
  blue: "bg-tint text-brand",
  navy: "bg-navy text-white",
  grey: "bg-black/5 text-muted",
};
const STATUS_TONE: Record<string, string> = {
  ACTIVE: "navy", PRESENT: "green", APPROVED: "green", VERIFIED: "green", PUBLISHED: "green", COMPLETED: "green", EMAILED: "green", ENROLLED: "green",
  INACTIVE: "red", ABSENT: "red", REJECTED: "red", SUSPENDED: "red", VOIDED: "red", LOGIN_FAILED: "red", DELETED: "red",
  INVITED: "orange", LATE: "orange", SUBMITTED: "orange", FOLLOW_UP: "orange", IN_PROGRESS: "orange", PENDING: "orange", NEW: "blue",
  GENERATED: "blue", EXCUSED: "blue", PERMISSION: "blue",
};

export function Badge({ value, tone }: { value?: string | null; tone?: string }) {
  if (!value) return <span className="text-muted">—</span>;
  return (
    <span className={cx("inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold", TONES[tone ?? STATUS_TONE[value] ?? "grey"])}>
      {label(value)}
    </span>
  );
}

/* ───────── Layout pieces ───────── */

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[10px] bg-tint px-5 py-4">
      <div>
        <h1 className="text-[23px] font-bold text-navy">{title}</h1>
        {subtitle && <p className="mt-1 text-[13px] font-medium text-navy/70">{subtitle}</p>}
      </div>
      {children && <div className="no-print flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Card({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx("rounded-lg border border-line bg-white", className)}>
      {title && (
        <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <h2 className="text-[15px] font-semibold text-navy">{title}</h2>
          {action}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Stat({ label: text, value, tone, icon }: { label: string; value: ReactNode; tone?: "warn" | "ok"; icon?: ReactNode }) {
  return (
    <div className="rounded-[10px] bg-white px-4 py-3 shadow-[0_1px_4px_rgba(8,21,55,0.08)]">
      <div className="flex items-center gap-2">
        {icon && <span className="grid size-8 place-items-center rounded-full bg-tint text-navy">{icon}</span>}
        <p className="text-sm font-semibold text-navy">{text}</p>
      </div>
      <p className={cx("mt-1.5 text-[25px] font-bold", tone === "warn" ? "text-warn" : tone === "ok" ? "text-ok" : "text-black")}>{value}</p>
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div role="tablist" className="no-print mb-4 flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cx(
            "-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-[13px] font-semibold",
            value === t.id ? "border-brand text-brand" : "border-transparent text-muted hover:text-navy",
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    ref.current?.querySelector<HTMLElement>("input, select, textarea, button:not([data-close])")?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy/50 p-4 sm:py-12" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={cx("w-full rounded-lg bg-white shadow-xl", wide ? "max-w-3xl" : "max-w-lg")}>
        <header className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 className="text-base font-bold text-navy">{title}</h2>
          <button data-close onClick={onClose} aria-label="Close" className="rounded p-1 text-muted hover:bg-tint hover:text-navy">
            <X className="size-4" />
          </button>
        </header>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/* ───────── Toasts & confirmation ───────── */

type Toast = { id: number; text: string; bad?: boolean };
type ConfirmState = { title: string; text?: string; action?: string; danger?: boolean; resolve: (ok: boolean) => void };
const FeedbackContext = createContext<{
  toast: (text: string, bad?: boolean) => void;
  confirm: (o: Omit<ConfirmState, "resolve">) => Promise<boolean>;
}>({ toast: () => undefined, confirm: async () => false });

export const useFeedback = () => useContext(FeedbackContext);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [ask, setAsk] = useState<ConfirmState | null>(null);
  const toast = useCallback((text: string, bad?: boolean) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, bad }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), bad ? 7000 : 3500);
  }, []);
  const confirm = useCallback((o: Omit<ConfirmState, "resolve">) => new Promise<boolean>((resolve) => setAsk({ ...o, resolve })), []);
  const answer = (ok: boolean) => {
    ask?.resolve(ok);
    setAsk(null);
  };
  return (
    <FeedbackContext.Provider value={{ toast, confirm }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[60] flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={cx("rounded-md px-4 py-2.5 text-[13px] font-medium text-white shadow-lg", t.bad ? "bg-danger" : "bg-ok")}>
            {t.text}
          </div>
        ))}
      </div>
      {ask && (
        <Modal title={ask.title} onClose={() => answer(false)}>
          {ask.text && <p className="mb-5 text-black/80">{ask.text}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => answer(false)}>
              Cancel
            </Button>
            <Button variant={ask.danger ? "danger" : "primary"} onClick={() => answer(true)}>
              {ask.action ?? "Confirm"}
            </Button>
          </div>
        </Modal>
      )}
    </FeedbackContext.Provider>
  );
}

/* ───────── Data ───────── */

/** Loads `path` whenever it changes. Pass null to skip. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function useFetch<T = any>(path: string | null) {
  const [tick, setTick] = useState(0);
  const key = path ? `${path}#${tick}` : null;
  // Only ever written from the request callbacks; "loading" is derived.
  const [res, setRes] = useState<{ key: string; path: string; data: T | null; error: string } | null>(null);
  useEffect(() => {
    if (!path || !key) return;
    let live = true;
    api<T>(path)
      .then((data) => live && setRes({ key, path, data, error: "" }))
      .catch((e: ApiError) => live && setRes({ key, path, data: null, error: e.message }));
    return () => {
      live = false;
    };
  }, [path, key]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  // While the same resource is being refreshed, keep showing what we have.
  const current = path && res?.path === path ? res : null;
  return { data: current?.data ?? null, error: current?.key === key ? current.error : "", loading: !!path && res?.key !== key, reload };
}

/**
 * Editable local state that is re-initialised whenever `source` changes
 * (e.g. a form draft that follows freshly loaded data).
 */
export function useSynced<T, S>(source: T, derive: (source: NonNullable<T>) => NoInfer<S>, initial: S) {
  const [seen, setSeen] = useState<T | null>(null);
  const [value, setValue] = useState<S>(initial);
  if (source && source !== seen) {
    setSeen(source);
    setValue(derive(source as NonNullable<T>));
  }
  return [value, setValue] as const;
}

export interface Column<R> {
  key: string;
  label: string;
  render?: (row: R) => ReactNode;
  sortable?: boolean;
  right?: boolean;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function DataTable<R extends Record<string, any>>({
  columns,
  rows,
  rowKey = "id",
  sort,
  onSort,
  empty = "Nothing to show yet",
  emptyHint,
}: {
  columns: Column<R>[];
  rows: R[];
  rowKey?: string;
  sort?: { key: string; dir: "asc" | "desc" };
  onSort?: (key: string) => void;
  empty?: string;
  emptyHint?: string;
}) {
  if (!rows.length) return <Empty title={empty} hint={emptyHint} />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-left">
        <thead>
          <tr className="bg-tint text-xs text-navy">
            {columns.map((c) => (
              <th key={c.key} scope="col" className={cx("whitespace-nowrap px-3 py-2.5 font-semibold first:rounded-l-md last:rounded-r-md", c.right && "text-right")}>
                {c.sortable && onSort ? (
                  <button className="font-semibold hover:underline" onClick={() => onSort(c.key)}>
                    {c.label} {sort?.key === c.key ? (sort.dir === "asc" ? "↑" : "↓") : ""}
                  </button>
                ) : (
                  c.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={String(r[rowKey] ?? i)} className="border-b border-line last:border-0 hover:bg-tint/40">
              {columns.map((c) => (
                <td key={c.key} className={cx("px-3 py-2 align-middle", c.right && "text-right tabular-nums")}>
                  {c.render ? c.render(r) : (r[c.key] ?? "—")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({ page, limit, total, onPage }: { page: number; limit: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (!total) return null;
  const nums = Array.from({ length: Math.min(pages, 5) }, (_, i) => i + 1);
  return (
    <div className="mt-3 flex items-center justify-between text-xs text-muted">
      <span>
        Showing {(page - 1) * limit + 1}–{Math.min(total, page * limit)} of {total}
      </span>
      <div className="flex items-center gap-1">
        <Button small variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
          ‹
        </Button>
        {nums.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onPage(n)}
            className={cx("grid size-7 place-items-center rounded-md text-xs font-semibold", n === page ? "bg-navy text-white" : "text-navy hover:bg-tint")}
          >
            {n}
          </button>
        ))}
        <Button small variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">
          ›
        </Button>
      </div>
    </div>
  );
}

/* ───────── Remote <select> options ───────── */

export interface Source {
  url: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  label: (row: any) => string;
}
export type Option = { value: string; label: string };

export function useOptions(source?: Source): Option[] {
  const { data } = useFetch(source ? source.url : null);
  if (!source || !data) return [];
  const rows = Array.isArray(data) ? data : (data.items ?? []);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return rows.map((r: any) => ({ value: r.id, label: source.label(r) }));
}

export function Select({
  value,
  onChange,
  options,
  source,
  placeholder = "Select…",
  required,
  disabled,
  className,
  "aria-label": ariaLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  options?: (Option | string)[];
  source?: Source;
  placeholder?: string | null;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  const remote = useOptions(source);
  const list = source ? remote : (options ?? []).map((o) => (typeof o === "string" ? { value: o, label: label(o) } : o));
  return (
    <select aria-label={ariaLabel} className={cx(className && /(^|s)w-/.test(className) ? inputClass.replace("w-full ", "") : inputClass, className)} value={value} required={required} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
      {placeholder !== null && <option value="">{placeholder}</option>}
      {list.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/** Common option sources. */
export const SOURCES = {
  classes: { url: "/classes?limit=200&sort=name&dir=asc", label: (r) => r.name } as Source,
  subjects: { url: "/subjects?limit=200", label: (r) => r.name } as Source,
  terms: { url: "/terms?limit=50", label: (r) => `${r.name} · ${r.academicYear?.name ?? ""}${r.isCurrent ? " (current)" : ""}` } as Source,
  years: { url: "/academic-years?limit=50", label: (r) => `${r.name}${r.isCurrent ? " (current)" : ""}` } as Source,
  levels: { url: "/levels?limit=50", label: (r) => r.name } as Source,
  staffUsers: { url: "/users/directory", label: (r) => `${r.fullName} · ${r.role}` } as Source,
  teachers: { url: "/users/directory?roleKey=TEACHER", label: (r) => r.fullName } as Source,
};
