"use client";

import { useState } from "react";
import { type ApiError, api, fmtDate } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { type FormField, ImageInput, Resource, type Row } from "@/components/resource";
import { Badge, Button, Card, ErrorBox, Field, PageHeader, Select, Spinner, Tabs, inputClass, useFeedback, useFetch } from "@/components/ui";

const LANGS = [
  { value: "en", label: "English" },
  { value: "fr", label: "French" },
];
const STATUSES = ["DRAFT", "PUBLISHED"];

const language: FormField = { name: "language", label: "Language", type: "select", options: LANGS, required: true, from: (r) => r.language ?? "en" };
const tail: FormField[] = [
  { name: "sortOrder", label: "Display Order", type: "number", hint: "Lower numbers are shown first" },
  { name: "status", label: "Status", type: "select", options: STATUSES, required: true, from: (r) => r.status ?? "PUBLISHED", hint: "Only published items appear on the website" },
];

/** One tab per kind of list on the website, each with the fields that kind actually shows. */
const LISTS = {
  programs: {
    type: "PROGRAM",
    noun: "program",
    help: "The school programs on the home page and on the Academics page (Baby Care, Nursery, Primary…).",
    titleLabel: "Program",
    fields: [
      language,
      { name: "title", label: "Program Name", required: true, placeholder: "Nursery School" },
      { name: "dateLabel", label: "Ages or Classes", placeholder: "Ages 3-5" },
      { name: "summary", label: "Short Text", wide: true, hint: "One sentence shown on the home page card" },
      { name: "body", label: "Introduction", type: "textarea", hint: "Shown under the program name on the Academics page" },
      {
        name: "details",
        label: "What the Program Offers",
        type: "textarea",
        placeholder: "Art, Music and Storytelling: Creative expression that nurtures imagination\nCore Subjects:\nMathematics\nEnglish",
        hint: "One point per line. Add a description after a colon (Title: description). A line that ends with a colon starts a new group, e.g. \"Core Subjects:\".",
      },
      ...tail,
    ],
  },
  notices: {
    type: "ANNOUNCEMENT",
    noun: "notice",
    help: "Notices on the home page and on News → Notices.",
    titleLabel: "Title",
    fields: [
      language,
      { name: "title", label: "Title", required: true },
      { name: "dateLabel", label: "Date", placeholder: "25th October 2026" },
      { name: "timeLabel", label: "Time", placeholder: "At 8:00 am" },
      { name: "summary", label: "Short Text", type: "textarea", hint: "Shown on the home page. If empty, the full text is used." },
      { name: "body", label: "Full Text", type: "textarea" },
      { name: "imageUrl", label: "Picture", type: "image" },
      ...tail,
    ],
  },
  news: {
    type: "NEWS",
    noun: "news item",
    help: "Stories on News → News. A news item is shown to every visitor, whatever language they read the website in.",
    titleLabel: "Title",
    fields: [{ name: "title", label: "Title", required: true }, { name: "body", label: "Text", type: "textarea" }, { name: "imageUrl", label: "Picture", type: "image" }, ...tail],
  },
  events: {
    type: "EVENT",
    noun: "event",
    help: "Events on the Events & Gallery page. The first picture is the cover; all of them open in the gallery.",
    titleLabel: "Event",
    fields: [
      language,
      { name: "title", label: "Event Title", required: true },
      { name: "dateLabel", label: "Date", placeholder: "July 13th 2026" },
      { name: "body", label: "Description", type: "textarea" },
      { name: "images", label: "Photos", type: "images" },
      ...tail,
    ],
  },
  staff: {
    type: "LEADERSHIP",
    noun: "staff member",
    help: "People on the Staff page and under About → Leadership.",
    titleLabel: "Name",
    fields: [
      language,
      { name: "title", label: "Full Name", required: true },
      { name: "summary", label: "Position", placeholder: "Head Teacher", wide: true },
      { name: "body", label: "Short Biography", type: "textarea" },
      { name: "imageUrl", label: "Photo", type: "image" },
      ...tail,
    ],
  },
} satisfies Record<string, { type: string; noun: string; help: string; titleLabel: string; fields: FormField[] }>;

function List({ kind }: { kind: keyof typeof LISTS }) {
  const cfg = LISTS[kind];
  return (
    <>
      <p className="mb-3 text-muted">
        {cfg.help} {kind === "news" ? "" : "Write each item once per language; a language with no items of its own shows the English ones. "}While nothing is published here, the website keeps its built-in content.
      </p>
      <Resource
        key={kind}
        embedded
        title=""
        endpoint="/cms"
        noun={cfg.noun}
        write={["cms.manage"]}
        defaults={{ type: cfg.type }}
        filters={[...(kind === "news" ? [] : [{ name: "language", label: "Languages", options: LANGS }]), { name: "status", label: "Statuses", options: STATUSES }]}
        columns={[
          {
            key: "title",
            label: cfg.titleLabel,
            sortable: true,
            render: (r) => (
              <span className="flex items-center gap-3 font-semibold">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {(r.imageUrl || r.images?.[0]) && <img src={r.imageUrl || r.images[0]} alt="" className="h-9 w-12 rounded object-cover" />}
                {r.title}
              </span>
            ),
          },
          ...(kind === "staff" ? [{ key: "summary", label: "Position", render: (r: Row) => r.summary || "—" }] : kind === "news" ? [] : [{ key: "dateLabel", label: kind === "programs" ? "Ages or Classes" : "Date", render: (r: Row) => r.dateLabel || "—" }]),
          ...(kind === "news" ? [] : [{ key: "language", label: "Language", render: (r: Row) => LANGS.find((l) => l.value === r.language)?.label ?? r.language }]),
          { key: "sortOrder", label: "Order", sortable: true },
          { key: "status", label: "Status", render: (r) => <Badge value={r.status} /> },
          { key: "updatedAt", label: "Updated", sortable: true, render: (r) => fmtDate(r.updatedAt) },
        ]}
        fields={cfg.fields}
        toBody={(v, editing) => ({
          ...v,
          type: cfg.type,
          ...(kind === "news" ? { language: editing?.language ?? "en" } : {}),
          sortOrder: v.sortOrder === "" ? 0 : v.sortOrder,
          publishedAt: v.status === "PUBLISHED" ? (editing?.publishedAt ?? new Date().toISOString()) : null,
        })}
      />
    </>
  );
}

const CONTACTS = [
  { key: "phone", label: "Phone", placeholder: "+250 788 890 880" },
  { key: "whatsapp", label: "WhatsApp Link", placeholder: "https://wa.me/250788890880" },
  { key: "email", label: "Email", placeholder: "leplaisireab@gmail.com" },
  { key: "address", label: "Address", placeholder: "Gasabo - Rusororo - Nyagahinga" },
  { key: "map", label: "Map Link", placeholder: "https://maps.google.com/…" },
];
/** Shown as icons in the website's footer. A network left empty is not shown. */
const SOCIALS = [
  { key: "facebook", label: "Facebook", placeholder: "https://www.facebook.com/…" },
  { key: "instagram", label: "Instagram", placeholder: "https://www.instagram.com/…" },
  { key: "x", label: "X (Twitter)", placeholder: "https://x.com/…" },
  { key: "youtube", label: "YouTube", placeholder: "https://www.youtube.com/@…" },
  { key: "tiktok", label: "TikTok", placeholder: "https://www.tiktok.com/@…" },
];
const PICTURES = [
  { key: "logo", label: "School Logo" },
  { key: "banner", label: "Page Banner (top of every page)" },
  { key: "about", label: "Home – About Us" },
  { key: "philosophy", label: "About – School Philosophy" },
  { key: "history", label: "About – School History" },
  { key: "academics", label: "Academics" },
  { key: "admissions", label: "Admissions" },
];
/** Texts that change from time to time. `path` is where the text sits on the website. */
const TEXTS: { group: string; items: { path: string; label: string; long?: boolean }[] }[] = [
  {
    group: "Home",
    items: [
      { path: "home.aboutText", label: "About Us paragraph", long: true },
      { path: "home.stats.0.big", label: "Number of students (e.g. 500+)" },
      { path: "home.stats.1.big", label: "Number of staff (e.g. 30+)" },
    ],
  },
  {
    group: "About",
    items: [
      { path: "about.philosophyText", label: "School Philosophy", long: true },
      { path: "about.historyText", label: "School History", long: true },
      { path: "about.visionText", label: "Our Vision" },
      { path: "about.missionText", label: "Our Mission" },
      { path: "about.valuesText", label: "Our Values" },
    ],
  },
  {
    group: "Academics",
    items: [
      { path: "academics.approachText", label: "Our Approach", long: true },
    ],
  },
  {
    group: "Admission Dates",
    items: [
      { path: "admissions.dates.0.date", label: "Application opens on" },
      { path: "admissions.dates.1.date", label: "Application closes on" },
      { path: "admissions.dates.2.date", label: "In-hand document submission" },
      { path: "admissions.dates.3.date", label: "Enrollment day" },
    ],
  },
  {
    group: "Contact & Footer",
    items: [
      { path: "contact.reachText", label: "Contact page introduction", long: true },
      { path: "footer.tagline", label: "Footer tagline" },
      { path: "footer.hours", label: "Opening hours (e.g. Mon-Sat, 6:00AM-5:00PM)" },
    ],
  },
];

interface Settings {
  site: Record<string, string>;
  images: Record<string, string | string[]>;
  text: Record<string, Record<string, string>>;
}

function SettingsForm({ initial }: { initial: Settings }) {
  const { can } = useMe();
  const { toast } = useFeedback();
  const [s, setS] = useState<Settings>(initial);
  const [lang, setLang] = useState("en");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const editable = can("cms.manage");
  const texts = s.text[lang] ?? {};
  const setText = (path: string, value: string) => setS((x) => ({ ...x, text: { ...x.text, [lang]: { ...x.text[lang], [path]: value } } }));
  const setImage = (key: string, value: string | string[]) => setS((x) => ({ ...x, images: { ...x.images, [key]: value } }));

  async function save() {
    setBusy(true);
    setError("");
    try {
      setS(await api<Settings>("/website-settings", { method: "PUT", body: s }));
      toast("Website updated. Visitors see the change within a minute.");
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <fieldset disabled={!editable} className="space-y-5">
      <p className="text-muted">Anything left empty keeps the text or picture that is built into the website.</p>
      <Card title="Contact Details">
        <div className="grid gap-3 sm:grid-cols-2">
          {CONTACTS.map((c) => (
            <Field key={c.key} label={c.label}>
              <input className={inputClass} value={s.site[c.key] ?? ""} placeholder={c.placeholder} onChange={(e) => setS((x) => ({ ...x, site: { ...x.site, [c.key]: e.target.value } }))} />
            </Field>
          ))}
        </div>
      </Card>

      <Card title="Social Media Links">
        <p className="mb-3 text-muted">The school’s pages, shown as icons at the bottom of every page of the website. Paste the full address of each page; a network left empty shows no icon.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {SOCIALS.map((c) => (
            <Field key={c.key} label={c.label}>
              <input className={inputClass} type="url" value={s.site[c.key] ?? ""} placeholder={c.placeholder} onChange={(e) => setS((x) => ({ ...x, site: { ...x.site, [c.key]: e.target.value } }))} />
            </Field>
          ))}
        </div>
      </Card>

      <Card title="Pictures">
        <div className="mb-5">
          <p className="mb-1 text-xs font-semibold text-navy">Home Page Slideshow</p>
          <ImageInput multiple value={(s.images.hero as string[] | undefined) ?? []} onChange={(v) => setImage("hero", v)} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PICTURES.map((p) => (
            <div key={p.key}>
              <p className="mb-1 text-xs font-semibold text-navy">{p.label}</p>
              <ImageInput value={(s.images[p.key] as string | undefined) ?? ""} onChange={(v) => setImage(p.key, v)} />
            </div>
          ))}
        </div>
      </Card>

      <Card title="Texts" action={<Select aria-label="Language of the texts" className="w-44" value={lang} onChange={setLang} options={LANGS} placeholder={null} />}>
        <div className="space-y-6">
          {TEXTS.map((g) => (
            <section key={g.group}>
              <h3 className="mb-3 border-b border-line pb-1 text-xs font-bold uppercase tracking-wide text-brand">{g.group}</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {g.items.map((t) => (
                  <div key={t.path} className={t.long ? "sm:col-span-2" : ""}>
                    <Field label={t.label}>
                      {t.long ? (
                        <textarea className={`${inputClass} h-28 py-2`} value={texts[t.path] ?? ""} placeholder="Built-in text" onChange={(e) => setText(t.path, e.target.value)} />
                      ) : (
                        <input className={inputClass} value={texts[t.path] ?? ""} placeholder="Built-in text" onChange={(e) => setText(t.path, e.target.value)} />
                      )}
                    </Field>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </Card>

      {error && <ErrorBox error={error} />}
      {editable && (
        <div className="sticky bottom-0 flex justify-end border-t border-line bg-white/95 py-3">
          <Button loading={busy} onClick={save}>
            Save website settings
          </Button>
        </div>
      )}
    </fieldset>
  );
}

function SiteSettings() {
  const { data, error, reload } = useFetch<Settings>("/website-settings");
  if (error) return <ErrorBox error={error} retry={reload} />;
  if (!data) return <Spinner />;
  return <SettingsForm initial={data} />;
}

const TABS = [
  { id: "programs", label: "Programs" },
  { id: "news", label: "News" },
  { id: "notices", label: "Notices" },
  { id: "events", label: "Events & Gallery" },
  { id: "staff", label: "Staff" },
  { id: "settings", label: "Texts, Contacts & Pictures" },
] as const;

export default function CmsPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("programs");
  return (
    <>
      <PageHeader title="Website/CMS" subtitle="Update what visitors see on the public website: notices, news, events, staff, programs, key texts, contacts, social media links and pictures. Only the Super Admin can open this page." />
      <Tabs tabs={[...TABS]} value={tab} onChange={setTab} />
      {tab === "settings" ? <SiteSettings /> : <List kind={tab} />}
    </>
  );
}
