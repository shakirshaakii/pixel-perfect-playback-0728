import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, FileJson, Link2Off, ShieldCheck } from "lucide-react";

import { AppShell, crumbLink } from "@/components/workspace/AppShell";
import { Btn, Card, Chip, Field, inputStyles, Overline } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { studioCurrencies, studioTimezones } from "@/lib/workspace-model";
import { buildLocalExport } from "@/lib/data-export";
import { repos } from "@/lib/repos";
import { saveBlob } from "@/lib/save-file";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/settings")({
  head: () => pageHead("Settings", "Account, privacy and data export for your studio."),
  component: SettingsPage,
});

const included = ["Projects and wedding details, including album drafts", "Invitations, RSVPs and guest wishes", "Studio profile and workspace settings", "Business clients, bookings, reminders and history", "Media Library file list (names, sizes, folders)"];

function RegionSettings() {
  const { profile, updateProfile } = useWorkspace();
  return (
    <section aria-labelledby="region" className="mt-8 max-w-3xl">
      <Overline>Region</Overline>
      <Card className="mt-3 grid gap-4 p-6 sm:grid-cols-2">
        <h2 id="region" className="sr-only">Region</h2>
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
    </section>
  );
}

function SettingsPage() {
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
    <AppShell crumbs={[<Link key="w" to="/workspace" className={crumbLink}>Home</Link>, "Settings"]}>
      <h1 className="font-display text-[36px] leading-tight text-foreground sm:text-[40px]">Settings</h1>
      <p className="mt-1 text-sm text-text-secondary">Region, privacy and your data. Studio name, logo and Instagram live in My Studio Profile.</p>

      <RegionSettings />

      <section aria-labelledby="privacy" className="mt-8 max-w-3xl">
        <Overline>Privacy & Legal</Overline>
        <Card className="mt-3 p-6">
          <div className="flex items-start gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-selected text-accent-text"><ShieldCheck aria-hidden="true" className="size-5" strokeWidth={1.5} /></span>
            <div className="min-w-0">
              <h2 id="privacy" className="text-[17px] font-medium text-foreground">Export My Data</h2>
              <p className="mt-1 text-sm text-text-secondary">Get a copy of the records your studio keeps here. The file includes:</p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-text-secondary">{included.map((i) => <li key={i}>{i}</li>)}</ul>
            </div>
          </div>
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
      </section>
    </AppShell>
  );
}
