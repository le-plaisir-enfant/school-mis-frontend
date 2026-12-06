"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { type InputHTMLAttributes, type ReactNode, useState } from "react";

/** Split layout shared by the sign-in, reset and set-password screens. */
export function AuthFrame({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-end bg-navy p-12 text-white lg:flex">
        <div className="absolute left-12 top-12 grid size-16 place-items-center rounded-full bg-white text-xl font-bold text-navy">LP</div>
        <p className="text-4xl font-bold leading-tight">École Le Plaisir D’enfant</p>
        <p className="mt-3 max-w-sm text-[15px] text-white/75">Management Information System for authorized school staff.</p>
      </div>
      <div className="flex flex-col items-center justify-center px-6 py-10">
        <div className="w-full max-w-[377px]">
          <h1 className="text-center text-[40px] font-semibold leading-tight text-navy">{title}</h1>
          <p className="mb-8 mt-2 text-center text-[15px] font-medium text-navy/70">{subtitle}</p>
          {children}
        </div>
        <p className="mt-12 text-[13px] font-medium text-muted">2026 Le Plaisir d’enfant. All rights reserved</p>
      </div>
    </div>
  );
}

const pill = "h-[54px] w-full rounded-[30px] border border-black/10 bg-white px-7 text-[15px] shadow-[0_4px_4px_rgba(0,0,0,0.2)] placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25";

export function PillInput({ label, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const [show, setShow] = useState(false);
  const password = rest.type === "password";
  return (
    <label className="mb-5 block">
      <span className="mb-1.5 block pl-5 text-[15px] font-bold">{label}</span>
      <span className="relative block">
        <input {...rest} type={password && show ? "text" : rest.type} className={`${pill} ${password ? "pr-14" : ""}`} />
        {password && (
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-5 top-1/2 -translate-y-1/2 text-muted hover:text-navy">
            {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        )}
      </span>
    </label>
  );
}

export function PillButton({ children, loading }: { children: ReactNode; loading?: boolean }) {
  return (
    <button type="submit" disabled={loading} className="mt-2 h-[54px] w-full rounded-[30px] bg-navy text-xl font-bold text-white shadow-[0_4px_4px_rgba(0,0,0,0.25)] transition-colors hover:bg-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60">
      {loading ? "Please wait…" : children}
    </button>
  );
}

export function AuthError({ text }: { text: string }) {
  return text ? <p role="alert" className="mb-4 rounded-2xl bg-danger/10 px-5 py-2.5 text-[13px] font-medium text-danger">{text}</p> : null;
}

export function BackToLogin() {
  return (
    <p className="mt-6 text-center text-[15px]">
      <Link href="/login" className="font-semibold text-brand hover:underline">Back to login</Link>
    </p>
  );
}
