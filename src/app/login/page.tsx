"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { AuthError, AuthFrame, PillButton, PillInput, RecaptchaCheck } from "@/components/auth-frame";
import { api } from "@/lib/api";

export default function LoginPage() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [human, setHuman] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!human) return setError("Please confirm you are not a robot");
    setBusy(true);
    setError("");
    try {
      await api("/auth/login", { method: "POST", body: { identifier, password } });
      window.location.href = "/dashboard";
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <AuthFrame>
      <form onSubmit={submit}>
        <AuthError text={error} />
        <PillInput label="Email or Username" autoComplete="username" required autoFocus value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
        <PillInput label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <p className="-mt-2 mb-5 pr-2 text-right text-[15px]">
          <Link href="/forgot-password" className="hover:underline">Forgot Password?</Link>
        </p>
        <PillButton loading={busy}>Login</PillButton>
        <RecaptchaCheck checked={human} onChange={setHuman} />
      </form>
    </AuthFrame>
  );
}
