"use client";

import { Send } from "lucide-react";
import { type FormEvent, useState } from "react";
import { type ApiError, api, fmtDateTime } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { Resource, type Row } from "@/components/resource";
import { Badge, Button, Card, Empty, ErrorBox, Field, Modal, PageHeader, SOURCES, Select, inputClass, useFeedback } from "@/components/ui";

const TOPICS = ["GENERAL", "ACADEMIC", "ATTENDANCE", "FINANCE"];
const students = { url: "/students?limit=500&status=ACTIVE", label: (s: Row) => `${s.lastName} ${s.firstName} · ${s.currentClass?.name ?? "no class"}` };

function Compose({ onClose }: { onClose: (sent: boolean) => void }) {
  const { toast } = useFeedback();
  const [type, setType] = useState("INDIVIDUAL");
  const [studentId, setStudentId] = useState("");
  const [classId, setClassId] = useState("");
  const [topic, setTopic] = useState("GENERAL");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await api("/messages", { method: "POST", body: { type, studentId, classId, topic, subject, body } });
      toast(r.emailed ? `Sent by email to ${r.emailed} guardian(s); ${r.recorded} recorded` : `Message recorded for ${r.recorded} guardian(s). Email delivery is not set up or no email address is on file.`);
      onClose(true);
    } catch (err) {
      setError((err as ApiError).message);
      setBusy(false);
    }
  }

  return (
    <Modal title="Message to parents" onClose={() => onClose(false)}>
      <form onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Send To">
            <Select
              value={type}
              onChange={setType}
              placeholder={null}
              options={[
                { value: "INDIVIDUAL", label: "One student’s guardian" },
                { value: "ANNOUNCEMENT", label: "Announcement to many" },
              ]}
            />
          </Field>
          <Field label="About">
            <Select value={topic} onChange={setTopic} options={TOPICS} placeholder={null} />
          </Field>
        </div>
        {type === "INDIVIDUAL" ? (
          <Field label="Student" required hint="The message goes to the student’s primary guardian">
            <Select value={studentId} onChange={setStudentId} source={students} required />
          </Field>
        ) : (
          <Field label="Audience">
            <Select value={classId} onChange={setClassId} source={SOURCES.classes} placeholder="All guardians in the school" />
          </Field>
        )}
        <Field label="Subject" required>
          <input className={inputClass} required maxLength={150} value={subject} onChange={(e) => setSubject(e.target.value)} />
        </Field>
        <Field label="Message" required>
          <textarea className={`${inputClass} h-32 py-2`} required value={body} onChange={(e) => setBody(e.target.value)} />
        </Field>
        {error && <ErrorBox error={error} />}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onClose(false)}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            <Send className="size-4" /> Send
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function MessagesPage() {
  const { can } = useMe();
  const [composing, setComposing] = useState(false);
  const [version, setVersion] = useState(0);
  const button = can("messages.send") && (
    <Button onClick={() => setComposing(true)}>
      <Send className="size-4" /> New message
    </Button>
  );
  return (
    <>
      {can("messages.view") ? (
        <Resource
          title="Parent Messages"
          subtitle="Messages and announcements sent to parents and guardians, kept as history."
          endpoint="/messages"
          noun="message"
          reloadKey={version}
          filters={[
            { name: "topic", label: "Topics", options: TOPICS },
            { name: "type", label: "Kinds", options: ["INDIVIDUAL", "ANNOUNCEMENT"] },
          ]}
          headerActions={() => button}
          columns={[
            { key: "createdAt", label: "Sent", sortable: true, render: (m) => <span className="whitespace-nowrap">{fmtDateTime(m.createdAt)}</span> },
            { key: "subject", label: "Message", render: (m) => <><span className="font-semibold">{m.subject}</span><span className="block max-w-md truncate text-xs text-muted" title={m.body}>{m.body}</span></> },
            { key: "student", label: "Student", render: (m) => (m.student ? `${m.student.lastName} ${m.student.firstName}` : "—") },
            { key: "recipient", label: "To" },
            { key: "sentByName", label: "From" },
            { key: "topic", label: "Topic", render: (m) => <Badge value={m.topic} tone="blue" /> },
            { key: "deliveryStatus", label: "Delivery", render: (m) => <Badge value={m.deliveryStatus} tone={m.deliveryStatus === "EMAILED" ? "green" : "grey"} /> },
          ]}
        />
      ) : (
        <>
          <PageHeader title="Parent Messages">{button}</PageHeader>
          <Card>
            <Empty title="You can send messages but not view the message history" />
          </Card>
        </>
      )}
      {composing && (
        <Compose
          onClose={(sent) => {
            setComposing(false);
            if (sent) setVersion((v) => v + 1);
          }}
        />
      )}
    </>
  );
}
