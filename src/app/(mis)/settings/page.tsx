"use client";

import { type FormEvent, useState } from "react";
import { type ApiError, api } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { Button, Card, ErrorBox, Field, PageHeader, inputClass, useFeedback, useFetch, useSynced } from "@/components/ui";

const SCHOOL_FIELDS: [string, string, string][] = [
  ["schoolName", "School Name", "text"],
  ["schoolEmail", "Official Email", "email"],
  ["schoolPhone", "Phone", "text"],
  ["schoolAddress", "Address", "text"],
  ["passMark", "Pass Mark (%)", "number"],
];

export default function SettingsPage() {
  const { me, can } = useMe();
  const { toast } = useFeedback();
  const settings = useFetch<Record<string, string>>("/settings");
  const [school, setSchool] = useSynced(settings.data, (d) => d, {} as Record<string, string>);
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [pwError, setPwError] = useState("");
  const [busy, setBusy] = useState("");

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    setPwError("");
    if (pw.newPassword !== pw.confirm) return setPwError("The two new passwords do not match");
    setBusy("pw");
    try {
      await api("/auth/change-password", { method: "POST", body: pw });
      toast("Password changed");
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err) {
      setPwError((err as ApiError).message);
    } finally {
      setBusy("");
    }
  }

  async function saveSchool(e: FormEvent) {
    e.preventDefault();
    setBusy("school");
    try {
      await api("/settings", { method: "PATCH", body: school });
      toast("Settings saved");
    } catch (err) {
      toast((err as ApiError).message, true);
    } finally {
      setBusy("");
    }
  }

  return (
    <>
      <PageHeader title="System Settings" subtitle={`Signed in as ${me.fullName} (${me.username}) · ${me.role.name}`} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Change Password">
          <form onSubmit={changePassword} className="space-y-3">
            <Field label="Current Password" required>
              <input className={inputClass} type="password" autoComplete="current-password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
            </Field>
            <Field label="New Password" required hint="At least 8 characters, with a letter and a number">
              <input className={inputClass} type="password" autoComplete="new-password" required minLength={8} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
            </Field>
            <Field label="Confirm New Password" required>
              <input className={inputClass} type="password" autoComplete="new-password" required value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
            </Field>
            {pwError && <ErrorBox error={pwError} />}
            <Button type="submit" loading={busy === "pw"}>
              Update password
            </Button>
          </form>
        </Card>
        {can("settings.manage") && (
          <Card title="School Settings">
            <form onSubmit={saveSchool} className="space-y-3">
              {SCHOOL_FIELDS.map(([key, text, type]) => (
                <Field key={key} label={text}>
                  <input className={inputClass} type={type} value={school[key] ?? ""} onChange={(e) => setSchool({ ...school, [key]: e.target.value })} />
                </Field>
              ))}
              <Button type="submit" loading={busy === "school"}>
                Save settings
              </Button>
            </form>
          </Card>
        )}
      </div>
    </>
  );
}
