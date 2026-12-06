import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { formatDate } from "@/components/business/analytics/data";
import { usePlanUsage } from "@/components/plan/usePlanUsage";
import { AppShell } from "@/components/workspace/AppShell";
import { Btn, Card, Modal, Overline } from "@/components/workspace/kit";
import { formatMoney } from "@/lib/money";
import { compareGroups, meter, NOT_SET, type Meter } from "@/lib/plan-usage";
import { PLANS, type PlanConfig } from "@/lib/plans.config";
import { pageHead } from "@/lib/seo";
import { formatBytes } from "@/lib/workspace-model";

export const Route = createFileRoute("/plan")({
  head: () => pageHead("Plan & Usage", "Your plan, storage and usage, counted from your real files and projects."),
  component: PlanPage,
});

const policy = [
  "No automatic upgrades: your plan changes only when you choose it.",
  "No surprise charges: every price is shown before you confirm.",
  "No silent deletion: going over a limit never deletes your work.",
  "Gallery expiry is separate from storage: an expired gallery stops being shared with guests; its files still count toward storage until you delete them.",
];

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs text-text-secondary">{label}</p>
      <p className="mt-1.5 font-display text-[24px] leading-tight text-foreground">{value}</p>
      {hint ? <p className="mt-1 text-xs text-text-muted">{hint}</p> : null}
    </Card>
  );
}

function MeterRow({ label, m, unit = (n: number) => n.toLocaleString() }: { label: string; m: Meter | null; unit?: (n: number) => string }) {
  return (
    <div className="py-3">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-foreground">{label}</span>
        <span className="text-text-secondary">{m ? `${unit(m.used)} of ${unit(m.limit)}` : "Not tracked yet"}</span>
      </div>
      {m ? (
        <>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border" role="progressbar" aria-label={label} aria-valuenow={Math.round(m.ratio * 100)} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-primary" style={{ width: `${m.ratio * 100}%` }} />
          </div>
          <p className="mt-1 text-xs text-text-muted">{unit(m.remaining)} left{m.resetsAt ? ` · resets ${formatDate(m.resetsAt)}` : ""}</p>
        </>
      ) : null}
    </div>
  );
}

function ComparePlan({ plan }: { plan: PlanConfig }) {
  const g = compareGroups(plan, PLANS);
  return (
    <Card className="p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-display text-[20px] text-foreground">{plan.name}</h3>
        <span className="text-xs text-text-secondary">{plan.priceMinor === null ? "Price not set" : formatMoney(plan.priceMinor)}</span>
      </div>
      <Overline className="mt-4">Included</Overline>
      <p className="mt-1 text-sm text-text-secondary">{g.included.length ? g.included.join(", ") : NOT_SET}</p>
      <Overline className="mt-4">Usage allowance</Overline>
      <dl className="mt-1 space-y-1 text-sm">
        {g.allowance.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3"><dt className="text-text-secondary">{k}</dt><dd className="text-foreground">{v}</dd></div>
        ))}
      </dl>
      <Overline className="mt-4">Available in higher plans</Overline>
      <p className="mt-1 text-sm text-text-secondary">{g.higher.length ? g.higher.join(", ") : NOT_SET}</p>
    </Card>
  );
}

function PlanPage() {
  const { billing, config, storage, counts, pending } = usePlanUsage();
  const [notConnected, setNotConnected] = useState<string | null>(null);
  const l = config?.limits;
  const storageLimit = l?.storageBytes ?? null;
  return (
    <AppShell title="Plan & Usage">
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
        <header>
          <h1 className="font-display text-[34px] leading-tight text-foreground">Plan &amp; Usage</h1>
          <p className="mt-1 text-sm text-text-secondary">Counted from your real files and projects. Limits appear only once your plan configures them.</p>
        </header>

        <section aria-label="Current plan">
          <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs text-text-secondary">Current plan</p>
              {pending ? <p className="mt-1 text-sm text-text-muted">Checking…</p> : billing ? (
                <p className="mt-1 font-display text-[24px] text-foreground">{billing.name} <span className="text-sm text-text-secondary">· renews {formatDate(billing.renewsAt)}</span></p>
              ) : <p className="mt-1 font-display text-[22px] text-foreground">Billing isn’t connected yet</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <Btn variant="secondary" onClick={() => setNotConnected("Upgrade")}>Upgrade</Btn>
              <Btn variant="ghost" onClick={() => setNotConnected("Downgrade")}>Downgrade</Btn>
              <Btn variant="ghost" onClick={() => setNotConnected("Cancel plan")}>Cancel plan</Btn>
            </div>
          </Card>
        </section>

        <section aria-label="Usage" className="grid gap-3 sm:grid-cols-3">
          <Stat label="Storage used" value={formatBytes(storage.used)} hint={storageLimit === null ? "No storage limit set" : `${formatBytes(Math.max(0, storageLimit - storage.used))} remaining`} />
          <Stat label="Active galleries" value={counts.activeGalleries.toLocaleString()} hint={l?.activeGalleries == null ? "No limit set" : `of ${l.activeGalleries}`} />
          <Stat label="Published projects" value={counts.published.toLocaleString()} hint={l?.publishedProjects == null ? "No limit set" : `of ${l.publishedProjects}`} />
        </section>

        <section aria-label="Allowances">
          <h2 className="font-display text-[22px] text-foreground">Allowances</h2>
          <Card className="mt-3 divide-y divide-border px-4">
            <MeterRow label="Storage" m={meter(storage.used, storageLimit)} unit={formatBytes} />
            {/* No real usage source exists yet for these, so they stay "Not tracked yet" even if a limit is set. */}
            <MeterRow label="AI credits" m={meter(null, l?.aiCredits.amount ?? null)} />
            <MeterRow label="Face Search" m={meter(null, l?.faceSearches.amount ?? null)} />
            <MeterRow label="WhatsApp messages" m={meter(null, l?.whatsappMessages.amount ?? null)} />
            <MeterRow label="Team seats" m={meter(null, l?.teamSeats ?? null)} />
          </Card>
        </section>

        <section aria-label="Compare plans">
          <h2 className="font-display text-[22px] text-foreground">Compare plans &amp; understand limits</h2>
          <p className="mt-1 text-sm text-text-secondary">Plan prices and limits haven’t been set yet, so they show “Not set”.</p>
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{PLANS.map((p) => <ComparePlan key={p.id} plan={p} />)}</div>
        </section>

        <section aria-label="Our promises">
          <h2 className="font-display text-[22px] text-foreground">Our promises</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-text-secondary">{policy.map((p) => <li key={p}>{p}</li>)}</ul>
        </section>
      </div>
      <Modal open={notConnected !== null} onOpenChange={(o) => !o && setNotConnected(null)} title={`${notConnected ?? ""}: Not connected`} description="Billing isn’t connected yet, so plan changes aren’t available. Nothing has been charged or changed." footer={<Btn onClick={() => setNotConnected(null)}>OK</Btn>} />
    </AppShell>
  );
}
