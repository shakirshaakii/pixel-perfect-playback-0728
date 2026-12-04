import { useState } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { Skeleton } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { creditTotals, isLowBalance, pageOf, planDateLabel, storageLevel, usageByFeature, type CreditEntry, type CreditSummary, type Plan, type StorageSummary } from "@/lib/analytics/model";
import { repos } from "@/lib/repos";
import { coupleName, formatBytes } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

import { analyticsKey, formatDate, isDemo } from "./data";
import { Bar, DrawerSection, LoadError, PlanChip, Row, StatusChip, storageTone } from "./parts";

function Loading() {
  return <div className="grid gap-3"><Skeleton className="h-6 w-1/2" /><Skeleton className="h-24" /><Skeleton className="h-40" /></div>;
}

function Explain({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="text-sm leading-6 text-foreground">{title}</p>
      <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">What you’ll see here</p>
      <ul className="mt-2 grid gap-1.5 text-sm leading-6 text-text-secondary">
        {items.map((item) => <li key={item} className="flex gap-2"><span aria-hidden="true">·</span>{item}</li>)}
      </ul>
    </div>
  );
}

const limit = (value: number | null, unit: (n: number) => string) => (value === null ? "Not set" : unit(value));

export function PlanDetails({ query }: { query: UseQueryResult<Plan | null> }) {
  if (query.isPending) return <Loading />;
  if (query.isError) return <LoadError what="your plan" onRetry={() => void query.refetch()} />;
  const plan = query.data;
  if (!plan) {
    return <Explain title="Billing isn’t connected yet, so there’s no plan to show." items={["Your plan name and status", "Billing cycle, start date and next renewal or end date", "A short billing summary", "Plan limits for storage, galleries and AI credits per cycle", "A Manage plan button that opens your billing settings"]} />;
  }
  return (
    <>
      {isDemo() ? <p className="mb-5 rounded-xl border border-border bg-background px-3 py-2.5 text-xs leading-5 text-text-secondary">This is a sample plan shown in Demo mode. Its limits aren’t applied to your real storage.</p> : null}
      <DrawerSection title="Plan">
        <dl>
          <Row label="Plan">{plan.name}</Row>
          <Row label="Status"><PlanChip status={plan.status} /></Row>
          <Row label="Billing cycle">{plan.cycle}</Row>
          <Row label="Started">{formatDate(plan.startedAt)}</Row>
          <Row label={planDateLabel(plan)}>{formatDate(plan.renewsAt)}</Row>
        </dl>
      </DrawerSection>
      <DrawerSection title="Billing summary">
        <p className="text-sm leading-6 text-text-secondary">{plan.cycle} plan, {plan.status === "Active" || plan.status === "Trial" ? `renews automatically on ${formatDate(plan.renewsAt)}` : `ends on ${formatDate(plan.renewsAt)}`}.</p>
      </DrawerSection>
      <DrawerSection title="Plan limits">
        <dl>
          <Row label="Storage">{limit(plan.limits.storageBytes, formatBytes)}</Row>
          <Row label="Galleries">{limit(plan.limits.galleries, String)}</Row>
          <Row label="AI credits per cycle">{limit(plan.limits.creditsPerCycle, (n) => n.toLocaleString())}</Row>
        </dl>
      </DrawerSection>
      <p className="text-xs text-text-muted">Plan changes aren’t available yet.</p>
    </>
  );
}

const GALLERY_PAGE = 10;

export function StorageDetails({ summary }: { summary: StorageSummary }) {
  const { projects } = useWorkspace();
  const [shown, setShown] = useState(GALLERY_PAGE);
  const level = storageLevel(summary.used, summary.limit);
  const nameOf = (id: string) => {
    const p = projects.find((project) => project.id === id);
    return p ? coupleName(p) : "Deleted event";
  };
  if (summary.files === 0) {
    return <p className="text-sm leading-6 text-text-secondary">No files yet. Upload photos to an event or add files to the Media Library, and the space they use shows here.</p>;
  }
  return (
    <>
      <DrawerSection title="Total">
        <p className="text-[28px] font-semibold leading-none text-foreground tabular-nums">{formatBytes(summary.used)}</p>
        {summary.limit ? (
          <div className="mt-3 grid gap-2">
            <Bar value={summary.used} max={summary.limit} tone={storageTone[level]} label="Storage used" />
            <p className="text-xs text-text-secondary">of {formatBytes(summary.limit)} · {formatBytes(Math.max(0, summary.limit - summary.used))} left</p>
          </div>
        ) : (
          <p className="mt-2 text-xs text-text-secondary">Storage limit not set · {summary.files.toLocaleString()} files</p>
        )}
      </DrawerSection>
      <DrawerSection title="By type">
        <div className="grid gap-3">
          {[["Photos", summary.photos], ["Videos", summary.videos], ["Other files", summary.other]].map(([label, bytes]) => (
            <div key={label as string} className="grid gap-1.5">
              <div className="flex justify-between text-sm"><span className="text-text-secondary">{label}</span><span className="text-foreground tabular-nums">{formatBytes(bytes as number)}</span></div>
              <Bar value={bytes as number} max={summary.used} tone="bg-primary" label={`${label as string} share of storage`} />
            </div>
          ))}
        </div>
      </DrawerSection>
      <DrawerSection title="Largest galleries">
        {summary.galleries.length ? (
          <>
            <ol className="grid">
              {summary.galleries.slice(0, shown).map((g, i) => (
                <li key={g.projectId} className="flex items-baseline justify-between gap-3 border-b border-border py-2.5 text-sm last:border-b-0">
                  <span className="min-w-0 truncate text-foreground"><span className="mr-2 text-text-muted tabular-nums">{i + 1}</span>{nameOf(g.projectId)}</span>
                  <span className="shrink-0 text-text-secondary tabular-nums">{formatBytes(g.bytes)} · {g.files} {g.files === 1 ? "file" : "files"}</span>
                </li>
              ))}
            </ol>
            {summary.galleries.length > shown ? <button type="button" onClick={() => setShown((n) => n + GALLERY_PAGE)} className="mt-2 min-h-11 text-sm text-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-ring">Show more</button> : null}
          </>
        ) : (
          <p className="text-sm text-text-secondary">No gallery uploads yet.</p>
        )}
        {summary.library > 0 ? <p className="mt-3 text-xs text-text-secondary">Media Library: {formatBytes(summary.library)}</p> : null}
      </DrawerSection>
    </>
  );
}

const TX_PAGE = 8;
const typeLabel: Record<CreditEntry["type"], string> = { purchase: "Purchase", consume: "Used", refund: "Refund", expire: "Expired", adjustment: "Adjustment" };

function DemoScenario() {
  const client = useQueryClient();
  const demo = repos.demoCredits;
  const current = useQuery({ queryKey: [...analyticsKey, "demo-credit-state"], queryFn: async () => (demo ? await demo.get() : null) });
  if (!demo) return null;
  const value = current.data ?? null;
  const pick = async (next: "healthy" | "low") => {
    await demo.set(next);
    await client.invalidateQueries({ queryKey: analyticsKey });
  };
  return (
    <div className="mb-5 rounded-xl border border-border bg-background p-3">
      <p className="text-xs text-text-secondary">Demo mode · sample state</p>
      <div className="mt-2 flex gap-2" role="group" aria-label="Sample credit state">
        {(["healthy", "low"] as const).map((s) => (
          <button key={s} type="button" aria-pressed={value === s} onClick={() => void pick(s)} className={cn("min-h-9 rounded-full border px-3.5 text-xs focus-visible:outline-2 focus-visible:outline-ring", value === s ? "border-primary bg-selected text-foreground" : "border-border text-text-secondary hover:border-border-strong")}>
            {s === "healthy" ? "Healthy balance" : "Low balance"}
          </button>
        ))}
      </div>
    </div>
  );
}

export function CreditDetails({ query }: { query: UseQueryResult<CreditSummary | null> }) {
  const [page, setPage] = useState(1);
  if (query.isPending) return <Loading />;
  if (query.isError) return <LoadError what="AI credits" onRetry={() => void query.refetch()} />;
  const summary = query.data;
  if (!summary) {
    return <Explain title="AI credit tracking isn’t connected yet, so there’s no balance to show." items={["Credits purchased, used, refunded, expired and remaining", "A Low balance warning before you run out", "Credits used by each AI feature, such as Face Search and Smart Selection", "Every transaction with its date, amount, balance after, feature, gallery and the operation that caused it"]} />;
  }
  const t = creditTotals(summary.entries);
  const low = isLowBalance(t.balance, t.latestPurchase);
  const features = usageByFeature(summary.entries);
  const { rows, pages } = pageOf(summary.entries, page, TX_PAGE);
  return (
    <>
      <DemoScenario />
      <DrawerSection title="Balance">
        <div className="flex items-center gap-3">
          <p className="text-[28px] font-semibold leading-none text-foreground tabular-nums">{t.balance.toLocaleString()}</p>
          <span className="text-sm text-text-secondary">credits left</span>
          {low ? <StatusChip tone="bg-status-warning">Low balance</StatusChip> : null}
        </div>
        <dl className="mt-3">
          <Row label="Purchased">{t.purchased.toLocaleString()}</Row>
          <Row label="Used">{t.consumed.toLocaleString()}</Row>
          <Row label="Refunded">{t.refunded.toLocaleString()}</Row>
          <Row label="Expired">{t.expired.toLocaleString()}</Row>
          <Row label="Remaining">{t.balance.toLocaleString()}</Row>
        </dl>
      </DrawerSection>
      <DrawerSection title="Used by feature">
        {features.length ? (
          <dl>{features.map((f) => <Row key={f.feature} label={f.feature}>{f.credits.toLocaleString()}</Row>)}</dl>
        ) : <p className="text-sm text-text-secondary">No credits used yet.</p>}
      </DrawerSection>
      <DrawerSection title="History">
        {rows.length ? (
          <ul className="grid">
            {rows.map((e) => (
              <li key={e.id} className="border-b border-border py-2.5 text-sm last:border-b-0">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-foreground">{typeLabel[e.type]}{e.feature ? ` · ${e.feature}` : ""}</span>
                  <span className={cn("shrink-0 tabular-nums", e.amount > 0 ? "text-status-complete" : "text-foreground")}>{e.amount > 0 ? "+" : "−"}{Math.abs(e.amount).toLocaleString()}</span>
                </div>
                <div className="mt-0.5 flex items-baseline justify-between gap-3 text-xs text-text-muted">
                  <span className="min-w-0 truncate">{formatDate(e.at)}{e.gallery ? ` · ${e.gallery}` : ""} · <span title="Operation reference">{e.operationId}</span></span>
                  <span className="shrink-0 tabular-nums">Balance {e.balanceAfter.toLocaleString()}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-text-secondary">No transactions yet.</p>}
        {pages > 1 ? (
          <div className="mt-3 flex items-center justify-between text-xs text-text-secondary">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="min-h-11 px-2 hover:text-foreground disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-ring">Newer</button>
            <span>Page {Math.min(page, pages)} of {pages}</span>
            <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="min-h-11 px-2 hover:text-foreground disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-ring">Older</button>
          </div>
        ) : null}
      </DrawerSection>
    </>
  );
}
