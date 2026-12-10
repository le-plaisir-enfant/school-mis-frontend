"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useMe } from "@/lib/auth";

const HINTS = [
  "How many students are enrolled?",
  "Show today’s attendance",
  "What fees are outstanding?",
  "Summarize this week’s notices",
];

function reply(q: string, name: string) {
  const t = q.toLowerCase();
  if (t.includes("attendance")) return `Hi ${name}. Open Attendance from the sidebar to record or review today’s register. I can only guide you in this frontend — live totals come from the MIS modules.`;
  if (t.includes("result") || t.includes("mark") || t.includes("performance")) return `Hi ${name}. Marks, report cards and performance are under Academics. Use Reports to export a class summary when you have access.`;
  if (t.includes("fee") || t.includes("finance") || t.includes("payment")) return `Hi ${name}. Fee balances and receipts live in Finance. Generate a fees statement from Reports if you have finance access.`;
  if (t.includes("student")) return `Hi ${name}. Student records are in Students. Use the header search to find a name or registration number.`;
  return `Hi ${name}. I can point you to MIS screens for attendance, results, students, finance and notices. Ask about one of those, or open AI-related work from the matching module.`;
}

export default function AssistantPage() {
  const { me } = useMe();
  const first = me.fullName.split(" ")[0];
  const [q, setQ] = useState("");
  const [log, setLog] = useState<{ role: "user" | "bot"; text: string }[]>([]);

  function ask(text: string) {
    const question = text.trim();
    if (!question) return;
    setLog((rows) => [...rows, { role: "user", text: question }, { role: "bot", text: reply(question, first) }]);
    setQ("");
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    ask(q);
  }

  return (
    <div className="-mx-4 min-h-[calc(100vh-8rem)] bg-[#eef2fb] px-4 py-8 sm:-mx-6 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <p className="text-[15px] font-bold text-[#17233d]">AI Assistant</p>
        <p className="mt-1 text-sm text-[#77839a]">Your intelligent partner for better school decisions.</p>
        <h1 className="mt-16 text-center text-[30px] font-bold text-black">How can I help your school today?</h1>
        <form onSubmit={submit} className="relative mx-auto mt-8 max-w-xl">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ask me about attendance, results, or school operations..."
            className="h-14 w-full rounded-[16px] bg-[#27499f] px-5 pr-14 text-[16px] text-[#f2f4f8] placeholder:text-[#f2f4f8]/80 focus:outline-none focus:ring-2 focus:ring-brand/40"
          />
          <button type="submit" aria-label="Send" className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-[#173c9d] text-white">
            <ArrowRight className="size-4" />
          </button>
          <Sparkles className="pointer-events-none absolute -right-8 -top-8 size-5 text-white/80" />
        </form>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {HINTS.map((h) => (
            <button key={h} type="button" onClick={() => ask(h)} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-navy shadow-sm hover:bg-tint">
              {h}
            </button>
          ))}
        </div>
        {log.length > 0 && (
          <ul className="mx-auto mt-10 max-w-xl space-y-3">
            {log.map((m, i) => (
              <li key={i} className={m.role === "user" ? "ml-8 rounded-2xl bg-[#27499f] px-4 py-3 text-sm text-white" : "mr-8 rounded-2xl bg-white px-4 py-3 text-sm text-navy shadow-sm"}>
                {m.text}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
