"use client";

import { useSearchParams } from "next/navigation";
import { type FormEvent, Suspense, useState } from "react";
import { AuthError, AuthFrame, BackToLogin, PillButton, PillInput } from "@/components/auth-frame";
import { api } from "@/lib/api";

/** Opened from the invitation email: the new staff member chooses a password. */
function SetPassword() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password !== confirm) return setError("The two passwords do not match");
    setBusy(true);
    setError("");
    try {
      await api("/auth/set-password", { method: "POST", body: { token, password } });
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <AuthFrame title="Account Activated" subtitle="Your password is set. You can now sign in to the MIS.">
        <BackToLogin />
      </AuthFrame>
    );
  if (!token)
    return (
      <AuthFrame title="Invalid Link" subtitle="This invitation link is incomplete. Ask the system administrator to send a new one.">
        <BackToLogin />
      </AuthFrame>
    );
  return (
    <AuthFrame title="Set Password" subtitle="At least 8 characters, with a letter and a number">
      <form onSubmit={submit}>
        <AuthError text={error} />
        <PillInput label="New Password" type="password" autoComplete="new-password" required minLength={8} autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
        <PillInput label="Confirm Password" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <PillButton loading={busy}>Activate Account</PillButton>
      </form>
    </AuthFrame>
  );
}

export default function SetPasswordPage() {
  return (
    <Suspense>
      <SetPassword />
    </Suspense>
  );
}
