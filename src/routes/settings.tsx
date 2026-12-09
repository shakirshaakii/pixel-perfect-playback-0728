import { useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, Briefcase, Download, FileJson, Globe, Info, Link2Off, Palette, ShieldCheck, UserRound } from "lucide-react";

import { BusinessSettingsSection } from "@/components/business/BusinessSettings";
import { AppShell, crumbLink } from "@/components/workspace/AppShell";
import { InstallButton } from "@/components/workspace/PwaInstall";
import { Btn, Card, Chip, Field, inputStyles, Overline, textareaStyles } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { buildLocalExport } from "@/lib/data-export";
import { directionOf, LANGUAGES } from "@/lib/i18n";
import { LEGAL_PAGES, PRIVACY_REQUEST_TYPES, privacyRequestLink, SUPPORT } from "@/lib/legal.config";
import { NOTIFICATION_TYPES, THEMES, type Theme } from "@/lib/preferences";
import { repos } from "@/lib/repos";
import { saveBlob } from "@/lib/save-file";
import { compact, str } from "@/lib/search-params";
import { pageHead } from "@/lib/seo";
import { studioCurrencies, studioTimezones } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "language", label: "Language", icon: Globe },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "account", label: "Account", icon: UserRound },
  { id: "business", label: "Business", icon: Briefcase },
  { id: "privacy", label: "Privacy & Legal", icon: ShieldCheck },
  { id: "about", label: "About & Support", icon: Info },
] as const;
type SectionId = (typeof SECTIONS)[number]["id"];

export const Route = createFileRoute("/settings")({
  validateSearch: (s: Record<string, unknown>): { section?: string } => compact({ section: str(s["section"]) }),
  head: () => pageHead("Settings", "Appearance, language, notifications, account, business, privacy and support."),
  component: SettingsPage,
});

const included = ["Projects and wedding details, including album drafts", "Invitations, RSVPs and guest wishes", "Studio profile and workspace settings", "Business clients, enquiries, follow-ups, settings, bookings, reminders and history", "Media Library file list (names, sizes, folders)"];

const APP_VERSION = typeof __APP_VERSION__ === "undefined" ? "dev" : __APP_VERSION__;

function Section({ title, description, children }: { title: string; description?: string | undefined; children: ReactNode }) {
  return (
    <section aria-labelledby="settings-section" className="max-w-3xl">
      <h2 id="settings-section" className="font-display text-[28px] leading-tight text-foreground">{title}</h2>
      {description ? <p className="mt-1 text-sm text-text-secondary">{description}</p> : null}
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string | undefined; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-3">
      <div className="min-w-0"><p className="text-sm text-foreground">{label}</p>{hint ? <p className="mt-0.5 text-xs text-text-secondary">{hint}</p> : null}</div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

const themeLabel: Record<Theme, string> = { light: "Light", dark: "Dark", system: "System" };

function Appearance() {
  const { preferences, updatePreferences } = useWorkspace();
  return (
    <Section title="Appearance" description="Applies to the workspace, libraries, Settings and Plan & Usage. Builders and the pages your guests see keep their own look.">
      <Card className="p-5">
        <div role="radiogroup" aria-label="Theme" className="grid gap-2 sm:grid-cols-3">
          {THEMES.map((t) => (
            <button key={t} type="button" role="radio" aria-checked={preferences.theme === t} onClick={() => updatePreferences({ theme: t })} className={cn("min-h-11 rounded-xl border px-4 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring", preferences.theme === t ? "border-primary bg-selected text-foreground" : "border-border text-text-secondary hover:text-foreground")}>
              {themeLabel[t]}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-text-muted">System follows your device’s light or dark setting.</p>
      </Card>
    </Section>
  );
}

function Language() {
  const { preferences, updatePreferences, profile, updateProfile } = useWorkspace();
  return (
    <Section title="Language" description="The language of Dreamshooter’s own screens. It never translates the wedding content you publish for guests.">
      <Card className="p-5">
        <Field label="Interface language" {...(LANGUAGES.length === 1 ? { hint: "More languages appear here once their translations are ready." } : {})}>
          <select className={inputStyles} value={preferences.language} onChange={(e) => updatePreferences({ language: e.target.value })}>
            {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.nativeName}{directionOf(l.code) === "rtl" ? " (right to left)" : ""}</option>)}
          </select>
        </Field>
      </Card>
      <Overline>Region</Overline>
      <Card className="grid gap-4 p-5 sm:grid-cols-2">
        <Field label="Studio timezone" hint="Event dates, “today” and reminders use this timezone.">
          <select className={inputStyles} value={profile.timezone} onChange={(e) => updateProfile({ timezone: e.target.value })}>
            {studioTimezones.map((z) => <option key={z} value={z}>{z.replace("_", " ")}</option>)}
          </select>
        </Field>
        <Field label="Currency" hint="Used for every price and payment.">
          <select className={inputStyles} value={profile.currency} onChange={(e) => updateProfile({ currency: e.target.value })}>
            {studioCurrencies.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
      </Card>
    </Section>
  );
}

function Notifications() {
  const { preferences, updatePreferences } = useWorkspace();
  return (
    <Section title="Notifications" description="In-app only. Email, WhatsApp and push aren’t connected yet.">
      <Card className="divide-y divide-border px-5">
        {NOTIFICATION_TYPES.map((n) => {
          const on = preferences.notifications[n.id];
          return (
            <Row key={n.id} label={n.label} hint={`${n.body}${n.live ? "" : " Nothing sends this yet."}`}>
              <button type="button" role="switch" aria-checked={on} aria-label={`${n.label} notifications`} onClick={() => updatePreferences({ notifications: { ...preferences.notifications, [n.id]: !on } })} className={cn("relative h-6 w-11 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-ring", on ? "bg-primary" : "bg-border-strong")}>
                <span className={cn("absolute top-0.5 size-5 rounded-full bg-panel shadow-sm transition-transform", on ? "translate-x-[22px]" : "translate-x-0.5")} />
              </button>
            </Row>
          );
        })}
      </Card>
    </Section>
  );
}

function Account() {
  const { session, mode } = useWorkspace();
  const demo = mode === "demo";
  const [message, setMessage] = useState("");
  return (
    <Section title="Account" description={demo ? "You’re using a demo account. Sign-in arrives with the backend." : undefined}>
      <Card className="divide-y divide-border px-5">
        <Row label="Email">{<span className="text-sm text-text-secondary">{session?.email || "Not set"}</span>}</Row>
        <Row label="Phone"><span className="text-sm text-text-secondary">Not set</span></Row>
        <Row label="Password" hint={demo ? "Not connected in Demo mode." : undefined}><Btn variant="secondary" size="sm" disabled={demo}>Change password</Btn></Row>
        <Row label="Sign out" hint={demo ? "Not connected in Demo mode." : undefined}>
          <Btn variant="secondary" size="sm" disabled={demo} onClick={() => void repos.auth.signOut().then(() => setMessage("Signed out."))}>Sign out</Btn>
        </Row>
      </Card>
      <p aria-live="polite" className="text-xs text-text-secondary">{message}</p>
    </Section>
  );
}

function PrivacyRequest() {
  const [type, setType] = useState<string>(PRIVACY_REQUEST_TYPES[0]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [details, setDetails] = useState("");
  const connected = Boolean(SUPPORT.privacyEmail);
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[17px] font-medium text-foreground">Privacy requests</h3>
        {connected ? null : <Chip tone="soon">Not connected</Chip>}
      </div>
      <p className="mt-1 text-sm text-text-secondary">{connected ? "Ask to see, correct or delete personal data. This opens an email to our privacy team." : "No privacy contact address has been set up yet, so requests can’t be sent from here."}</p>
      <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); const link = privacyRequestLink(SUPPORT.privacyEmail, { type, name, email, details }); if (link) window.location.href = link; }}>
        <Field label="Request"><select className={inputStyles} value={type} onChange={(e) => setType(e.target.value)} disabled={!connected}>{PRIVACY_REQUEST_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Your name"><input className={inputStyles} value={name} onChange={(e) => setName(e.target.value)} disabled={!connected} /></Field>
        <div className="sm:col-span-2"><Field label="Your email"><input type="email" required className={inputStyles} value={email} onChange={(e) => setEmail(e.target.value)} disabled={!connected} /></Field></div>
        <div className="sm:col-span-2"><Field label="Details"><textarea className={textareaStyles} value={details} onChange={(e) => setDetails(e.target.value)} disabled={!connected} /></Field></div>
        <div className="sm:col-span-2"><Btn type="submit" disabled={!connected}>Open email</Btn></div>
      </form>
    </Card>
  );
}

function PolicyLinks() {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {LEGAL_PAGES.map((p) => (
        <li key={p.slug}><Link to="/legal/$slug" params={{ slug: p.slug }} className="block rounded-xl border border-border bg-panel px-4 py-3 text-sm text-foreground hover:border-border-strong focus-visible:outline-2 focus-visible:outline-ring">{p.title}<span className="mt-0.5 block text-xs text-text-secondary">{p.summary}</span></Link></li>
      ))}
    </ul>
  );
}

function Privacy() {
  const [state, setState] = useState<"idle" | "working" | "done" | "error">("idle");
  const exportNow = async () => {
    setState("working");
    try {
      const data = await buildLocalExport(repos, Date.now());
      saveBlob(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), `dreamshooter-local-data-${new Date().toISOString().slice(0, 10)}.json`);
      setState("done");
    } catch {
      setState("error");
    }
  };
  return (
    <Section title="Privacy & Legal">
      <PolicyLinks />
      <Card className="p-5">
        <h3 className="text-[17px] font-medium text-foreground">Export My Data</h3>
        <p className="mt-1 text-sm text-text-secondary">Get a copy of the records your studio keeps here. The file includes:</p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-text-secondary">{included.map((i) => <li key={i}>{i}</li>)}</ul>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border p-4">
            <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 text-sm font-medium text-foreground"><FileJson aria-hidden="true" className="size-4" />Project records (JSON)</span><Chip tone="gold">Local data only</Chip></div>
            <p className="mt-1 text-[13px] text-text-secondary">Saved in this browser. Photos and videos themselves are not in this file.</p>
            <Btn className="mt-3" onClick={() => void exportNow()} disabled={state === "working"}><Download aria-hidden="true" />{state === "working" ? "Preparing…" : "Download JSON"}</Btn>
            <p aria-live="polite" className="mt-2 text-[13px] text-text-secondary">{state === "done" ? "Export downloaded." : state === "error" ? "The export couldn’t be made. Try again." : ""}</p>
          </div>
          <div className="rounded-xl border border-border p-4">
            <span className="flex items-center gap-2 text-sm font-medium text-foreground"><Link2Off aria-hidden="true" className="size-4" />Full media export and secure time-limited links</span>
            <p className="mt-2"><Chip tone="soon">Not connected</Chip></p>
            <p className="mt-2 text-[13px] text-text-secondary">Needs a server to prepare the export in the background and send expiring links. Use Download files on a project to save its photos now.</p>
          </div>
        </div>
      </Card>
      <PrivacyRequest />
    </Section>
  );
}

function About() {
  return (
    <Section title="About & Support">
      <Card className="divide-y divide-border px-5">
        <InstallButton settings />
        <Row label="Help Centre">{SUPPORT.helpCentreUrl ? <a href={SUPPORT.helpCentreUrl} target="_blank" rel="noreferrer" className="text-sm text-accent-text hover:underline">Open</a> : <Chip tone="soon">Not connected</Chip>}</Row>
        <Row label="Contact Support">{SUPPORT.supportEmail ? <a href={`mailto:${SUPPORT.supportEmail}`} className="text-sm text-accent-text hover:underline">{SUPPORT.supportEmail}</a> : <Chip tone="soon">Not connected</Chip>}</Row>
        <Row label="App version"><span className="text-sm text-text-secondary">{APP_VERSION}</span></Row>
      </Card>
      <Overline>Policies</Overline>
      <PolicyLinks />
    </Section>
  );
}

function Business() {
  return (
    <Section title="Business" description="Tax, invoices, payments and the rules behind Needs attention. Only owners and managers can change these.">
      <BusinessSettingsSection />
    </Section>
  );
}

const views: Record<SectionId, () => ReactNode> = { appearance: Appearance, language: Language, notifications: Notifications, account: Account, business: Business, privacy: Privacy, about: About };

function SettingsPage() {
  const search = Route.useSearch();
  const current: SectionId = SECTIONS.find((s) => s.id === search.section)?.id ?? "appearance";
  const View = views[current];
  return (
    <AppShell crumbs={[<Link key="w" to="/workspace" className={crumbLink}>Home</Link>, "Settings"]}>
      <h1 className="font-display text-[36px] leading-tight text-foreground sm:text-[40px]">Settings</h1>
      <div className="mt-6 grid gap-8 md:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="flex gap-1 overflow-x-auto md:flex-col">
          {SECTIONS.map((s) => (
            <Link key={s.id} to="/settings" search={{ section: s.id }} aria-current={current === s.id ? "page" : undefined} className={cn("flex min-h-10 shrink-0 items-center gap-2.5 rounded-xl px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring", current === s.id ? "bg-selected text-foreground" : "text-text-secondary hover:text-foreground")}>
              <s.icon aria-hidden="true" className="size-4" strokeWidth={1.6} />{s.label}
            </Link>
          ))}
        </nav>
        <View />
      </div>
    </AppShell>
  );
}
