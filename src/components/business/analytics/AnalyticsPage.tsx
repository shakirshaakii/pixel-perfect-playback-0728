import { Link } from "@tanstack/react-router";
import { useIsFetching } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";

import { AppShell, crumbLink } from "@/components/workspace/AppShell";
import { Skeleton } from "@/components/workspace/kit";
import { ACTIVITY_RANGES, creditTotals, isLowBalance, planDateLabel, storageLevel, type ActivityRange, type Panel } from "@/lib/analytics/model";
import { formatBytes } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

import { BusinessNav } from "../BusinessNav";
import { analyticsKey, formatDate, formatTime, isDemo, useCredits, usePlan, useRefreshAnalytics, useStorage } from "./data";
import { CreditDetails, PlanDetails, StorageDetails } from "./Drawers";
import { AnalyticsSheet, Bar, LoadError, NotTracked, PlanChip, StatusChip, Tile, cardBox, labelText, storageTone, valueText } from "./parts";

const sectionTitle = "mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted";

function TileSkeleton() {
  return <div className="grid gap-2" aria-label="Loading"><Skeleton className="h-7 w-2/3 rounded-md" /><Skeleton className="h-4 w-1/2 rounded-md" /></div>;
}

function PlanTile({ onOpen }: { onOpen: () => void }) {
  const q = usePlan();
  const plan = q.data;
  return (
    <Tile label="Plan" demo={Boolean(plan) && isDemo()} onOpen={onOpen} openLabel="Plan details">
      {q.isPending ? <TileSkeleton /> : q.isError ? <LoadError what="your plan" onRetry={() => void q.refetch()} /> : !plan ? (
        <NotTracked reason="Billing isn’t connected yet." />
      ) : (
        <>
          <div className="flex min-w-0 items-center gap-2.5">
            <p className={cn(valueText, "truncate")}>{plan.name}</p>
            <PlanChip status={plan.status} />
          </div>
          <p className={cn(labelText, "mt-2.5")}>{plan.cycle} · {planDateLabel(plan)} {formatDate(plan.renewsAt)}</p>
        </>
      )}
    </Tile>
  );
}

function StorageTile({ onOpen }: { onOpen: () => void }) {
  const s = useStorage();
  const level = storageLevel(s.used, s.limit);
  return (
    <Tile label="Storage" onOpen={onOpen} openLabel="Storage details">
      <div className="flex items-baseline gap-2">
        <p className={valueText}>{formatBytes(s.used)}</p>
        {s.limit ? <span className="text-sm text-text-secondary">of {formatBytes(s.limit)}</span> : null}
        {level === "full" ? <StatusChip tone={storageTone.full}>Storage full</StatusChip> : level === "danger" ? <StatusChip tone={storageTone.danger}>Almost full</StatusChip> : level === "warn" ? <StatusChip tone={storageTone.warn}>Running low</StatusChip> : null}
      </div>
      {s.limit ? (
        <div className="mt-3 grid gap-1.5">
          <Bar value={s.used} max={s.limit} tone={storageTone[level]} label="Storage used" />
          <p className={labelText}>{formatBytes(Math.max(0, s.limit - s.used))} remaining</p>
        </div>
      ) : (
        <p className={cn(labelText, "mt-2.5")}>Storage limit not set · {s.files.toLocaleString()} {s.files === 1 ? "file" : "files"}</p>
      )}
    </Tile>
  );
}

function CreditsTile({ onOpen }: { onOpen: () => void }) {
  const q = useCredits();
  const summary = q.data;
  const t = summary ? creditTotals(summary.entries) : null;
  return (
    <Tile label="AI Credits" demo={Boolean(summary) && isDemo()} onOpen={onOpen} openLabel="AI Credits details">
      {q.isPending ? <TileSkeleton /> : q.isError ? <LoadError what="AI credits" onRetry={() => void q.refetch()} /> : !t ? (
        <NotTracked reason="AI credit tracking isn’t connected yet." />
      ) : (
        <>
          <div className="flex items-baseline gap-2">
            <p className={valueText}>{t.balance.toLocaleString()}</p>
            <span className="text-sm text-text-secondary">credits left</span>
            {isLowBalance(t.balance, t.latestPurchase) ? <StatusChip tone="bg-status-warning">Low balance</StatusChip> : null}
          </div>
          <p className={cn(labelText, "mt-2.5")}>{t.consumed.toLocaleString()} used of {t.purchased.toLocaleString()} purchased</p>
        </>
      )}
    </Tile>
  );
}

const activity = [
  { label: "Gallery views", reason: "No guest gallery page yet." },
  { label: "Photo downloads", reason: "Guest downloads aren’t built yet." },
  { label: "AI Face Search", reason: "Face Search isn’t built yet." },
  { label: "Guest QR scans", reason: "QR codes don’t record scans yet." },
];
const website = [
  { label: "Website visitors", reason: "Your website isn’t published yet." },
  { label: "Website enquiries", reason: "No enquiry form yet." },
];

export function AnalyticsPage({ range, panel, onRange, onPanel }: { range: ActivityRange; panel: Panel | undefined; onRange: (range: ActivityRange) => void; onPanel: (panel: Panel | undefined) => void }) {
  const plan = usePlan();
  const credits = useCredits();
  const storage = useStorage();
  const refresh = useRefreshAnalytics();
  const fetching = useIsFetching({ queryKey: analyticsKey }) > 0;
  const updatedAt = Math.max(plan.dataUpdatedAt, credits.dataUpdatedAt);
  const close = (open: boolean) => { if (!open) onPanel(undefined); };

  return (
    <AppShell fit crumbs={[<Link key="w" to="/workspace" className={crumbLink}>Workspace</Link>, <Link key="b" to="/business" className={crumbLink}>Business</Link>, "Analytics"]}>
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-4">
          <h1 className="font-display text-[30px] leading-none text-foreground">Analytics</h1>
          <BusinessNav />
        </div>
        <div className="flex flex-wrap items-center gap-3 max-md:sticky max-md:top-16 max-md:z-30 max-md:-mx-4 max-md:bg-background/95 max-md:px-4 max-md:py-2">
          <div role="group" aria-label="Activity range" className="inline-flex items-center gap-1 rounded-full border border-border bg-panel p-1">
            <span className="px-2 text-[11px] text-text-muted">Activity</span>
            {ACTIVITY_RANGES.map((r) => (
              <button key={r} type="button" aria-pressed={range === r} onClick={() => onRange(r)} className={cn("min-h-9 rounded-full px-3 text-[13px] focus-visible:outline-2 focus-visible:outline-ring max-md:min-h-11", range === r ? "bg-selected text-foreground" : "text-text-secondary hover:text-foreground")}>
                <span className="md:hidden">{r} days</span><span className="max-md:hidden">Last {r} days</span>
              </button>
            ))}
          </div>
          <span className="text-xs text-text-muted" aria-live="polite">{updatedAt ? `Updated ${formatTime(updatedAt)}` : "Updating…"}</span>
          <button type="button" onClick={() => void refresh()} aria-label="Refresh analytics" className="grid size-11 place-items-center rounded-full border border-border bg-panel text-text-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
            <RefreshCw aria-hidden="true" className={cn("size-4", fetching && "animate-spin motion-reduce:animate-none")} strokeWidth={1.7} />
          </button>
        </div>
      </div>

      <section aria-labelledby="ar-title" className="mb-5">
        <h2 id="ar-title" className={sectionTitle}>Account &amp; Resources</h2>
        <div className="grid gap-3 md:grid-cols-3">
          <PlanTile onOpen={() => onPanel("plan")} />
          <StorageTile onOpen={() => onPanel("storage")} />
          <CreditsTile onOpen={() => onPanel("credits")} />
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-12">
        <section aria-labelledby="ge-title" className="flex flex-col lg:col-span-7">
          <h2 id="ge-title" className={sectionTitle}>Gallery Expiry</h2>
          <div className={cn(cardBox, "flex flex-1 flex-col justify-center")}>
            <NotTracked reason="Galleries don’t save an exact expiry time yet, so nothing can be listed here." />
          </div>
        </section>
        <div className="grid gap-4 lg:col-span-5">
          <section aria-labelledby="ga-title">
            <h2 id="ga-title" className={sectionTitle}>Gallery &amp; AI Activity · Last {range} days</h2>
            <div className="grid grid-cols-2 gap-3">
              {activity.map((a) => <Tile dense key={a.label} label={a.label}><NotTracked compact reason={a.reason} /></Tile>)}
            </div>
          </section>
          <section aria-labelledby="wa-title">
            <h2 id="wa-title" className={sectionTitle}>Website Activity · Last {range} days</h2>
            <div className="grid grid-cols-2 gap-3">
              {website.map((a) => <Tile dense key={a.label} label={a.label}><NotTracked compact reason={a.reason} /></Tile>)}
            </div>
          </section>
        </div>
      </div>

      <AnalyticsSheet open={panel === "plan"} onOpenChange={close} title="Plan" demo={Boolean(plan.data) && isDemo()}>
        <PlanDetails query={plan} />
      </AnalyticsSheet>
      <AnalyticsSheet open={panel === "storage"} onOpenChange={close} title="Storage" description="Counted from the files you’ve added.">
        <StorageDetails summary={storage} />
      </AnalyticsSheet>
      <AnalyticsSheet open={panel === "credits"} onOpenChange={close} title="AI Credits" demo={Boolean(credits.data) && isDemo()}>
        <CreditDetails query={credits} />
      </AnalyticsSheet>
    </AppShell>
  );
}
