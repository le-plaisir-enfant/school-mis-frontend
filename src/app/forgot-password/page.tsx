"use client";

import { type FormEvent, useState } from "react";
import { AuthError, AuthFrame, BackToLogin, PillButton, PillInput } from "@/components/auth-frame";
import { api } from "@/lib/api";

/** Three steps: request a code by email, verify the code, choose a new password. */
export default function ForgotPasswordPage() {
  const [step, setStep] = useState<"request" | "otp" | "password" | "done">("request");
  const [identifier, setIdentifier] = useState("");
  const [otp, setOtp] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(e: FormEvent, work: () => Promise<void>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (step === "done")
    return (
      <AuthFrame title="Reset Done" subtitle="Your password has been changed. You can now sign in.">
        <BackToLogin />
      </AuthFrame>
    );

  if (step === "password")
    return (
      <AuthFrame title="New Password" subtitle="Choose a password of at least 8 characters with a letter and a number">
        <form
          onSubmit={(e) =>
            run(e, async () => {
              if (password !== confirm) throw new Error("The two passwords do not match");
              await api("/auth/set-password", { method: "POST", body: { token, password } });
              setStep("done");
            })
          }
        >
          <AuthError text={error} />
          <PillInput label="New Password" type="password" autoComplete="new-password" required minLength={8} autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
          <PillInput label="Confirm Password" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <PillButton loading={busy}>Reset Password</PillButton>
        </form>
      </AuthFrame>
    );

  if (step === "otp")
    return (
      <AuthFrame title="OTP Verification" subtitle="Enter the 6-digit code sent to your email. It expires in 10 minutes.">
        <form
          onSubmit={(e) =>
            run(e, async () => {
              const r = await api("/auth/verify-otp", { method: "POST", body: { identifier, otp } });
              setToken(r.resetToken);
              setStep("password");
            })
          }
        >
          <AuthError text={error} />
          <PillInput label="Verification Code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required autoFocus value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} />
          <PillButton loading={busy}>Verify</PillButton>
        </form>
        <p className="mt-4 text-center text-[13px] text-muted">
          No code?{" "}
          <button className="font-semibold text-brand hover:underline" onClick={() => { setOtp(""); setError(""); setStep("request"); }}>
            Send again
          </button>
        </p>
        <BackToLogin />
      </AuthFrame>
    );

  return (
    <AuthFrame title="Forgot Password ?" subtitle="Enter your email address and we’ll send you a reset link">
      <form
        onSubmit={(e) =>
          run(e, async () => {
            await api("/auth/forgot-password", { method: "POST", body: { identifier } });
            setStep("otp");
          })
        }
      >
        <AuthError text={error} />
        <PillInput label="Enter Your Email" autoComplete="username" required autoFocus value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
        <div className="mx-auto mt-4 max-w-[238px]">
          <PillButton loading={busy} rectangular>
            Send Reset Link
          </PillButton>
        </div>
      </form>
      <BackToLogin />
    </AuthFrame>
  );
}
