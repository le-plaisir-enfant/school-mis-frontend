"use client";

import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { type InputHTMLAttributes, type ReactNode, useState } from "react";

/** Split layout shared by the sign-in, reset and set-password screens. */
export function AuthFrame({ title, subtitle, children }: { title?: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,717fr)_minmax(0,723fr)]">
      <div className="relative hidden min-h-screen overflow-hidden lg:block">
        <img src="/brand/login-hero.jpg" alt="" className="absolute inset-0 size-full object-cover object-[68%_center]" />
        <div className="absolute inset-0 bg-black/20" />
      </div>
      <div className="relative flex min-h-screen flex-col px-6 py-10">
        <div className="flex flex-1 flex-col items-center justify-center">
          <div className="w-full max-w-[377px]">
            {title && <h1 className="text-center text-[30px] font-semibold leading-tight text-navy">{title}</h1>}
            {subtitle && <p className="mt-4 text-center text-[15px] font-semibold text-black">{subtitle}</p>}
            <div className={title ? "mt-10" : ""}>{children}</div>
          </div>
        </div>
        <p className="pb-2 text-center text-[15px] font-medium text-muted">2026 Le Plaisir d’enfant. All rights reserved</p>
      </div>
    </div>
  );
}

const pill =
  "h-[54px] w-full rounded-[30px] border border-black/10 bg-white px-7 text-[15px] shadow-[0_4px_4px_rgba(0,0,0,0.25),inset_4px_4px_4px_rgba(0,0,0,0.25)] placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25";

export function PillInput({ label, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const [show, setShow] = useState(false);
  const password = rest.type === "password";
  return (
    <label className="mb-5 block">
      <span className="mb-2 block pl-5 text-[15px] font-bold">{label}</span>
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

export function PillButton({ children, loading, rectangular }: { children: ReactNode; loading?: boolean; rectangular?: boolean }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className={
        rectangular
          ? "mt-2 h-[33px] w-full rounded-[10px] bg-navy text-[15px] font-semibold text-white transition-colors hover:bg-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
          : "mt-2 h-[54px] w-full rounded-[30px] bg-navy text-xl font-bold text-white shadow-[0_4px_4px_rgba(0,0,0,0.25),inset_4px_4px_4px_rgba(0,0,0,0.25)] transition-colors hover:bg-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
      }
    >
      {loading ? "Please wait…" : children}
    </button>
  );
}

export function RecaptchaCheck({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="mt-4 mb-1 flex cursor-pointer items-center justify-end gap-3">
      <input type="checkbox" className="size-[26px] rounded-sm border border-black/15 accent-brand" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="text-[15px] font-medium">I’m not a robot</span>
      <img src="/brand/recaptcha.svg" alt="" width={31} height={30} className="size-[30px]" />
    </label>
  );
}

export function AuthError({ text }: { text: string }) {
  return text ? <p role="alert" className="mb-4 rounded-2xl bg-danger/10 px-5 py-2.5 text-[13px] font-medium text-danger">{text}</p> : null;
}

export function BackToLogin() {
  return (
    <p className="mt-16 text-right text-[15px] font-bold text-navy">
      <Link href="/login" className="inline-flex items-center gap-2 hover:underline">
        <ArrowLeft className="size-4" /> Back To Login
      </Link>
    </p>
  );
}
