import type { ReactNode } from "react";

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { DemoTag } from "@/components/workspace/kit";
import { useIsMobile } from "@/hooks/use-mobile";
import type { PlanStatus, StorageLevel } from "@/lib/analytics/model";
import { cn } from "@/lib/utils";

export const cardBox = "rounded-[12px] border border-border bg-panel p-4";
export const valueText = "text-[28px] font-semibold leading-none tracking-tight text-foreground tabular-nums";
export const labelText = "text-xs text-text-secondary";

/** A compact card. With onOpen the whole card opens its drawer; inner buttons (Retry) sit above it. */
export function Tile({ label, demo, onOpen, openLabel, children, className, dense }: { label: string; demo?: boolean; onOpen?: () => void; openLabel?: string; children: ReactNode; className?: string; dense?: boolean }) {
  return (
    <section aria-label={label} className={cn(cardBox, "relative flex min-w-0 flex-col", onOpen && "transition-colors hover:border-border-strong", className)}>
      {onOpen ? <button type="button" onClick={onOpen} aria-haspopup="dialog" aria-label={openLabel ?? `${label} details`} className="absolute inset-0 z-0 rounded-[12px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" /> : null}
      <div className={cn("pointer-events-none relative flex items-center", !dense && "min-h-6", " justify-between gap-2")}>
        <h3 className={labelText}>{label}</h3>
        {demo ? <DemoTag /> : null}
      </div>
      <div className={cn("pointer-events-none relative flex", dense ? "mt-1.5" : "mt-3", " min-w-0 flex-1 flex-col [&_button]:pointer-events-auto")}>{children}</div>
    </section>
  );
}

/** "Not tracked yet": never a 0, always a reason. */
export function NotTracked({ reason, compact }: { reason: string; compact?: boolean }) {
  return (
    <div title={reason} className="min-w-0">
      <p className={cn("font-semibold text-text-secondary", compact ? "text-[15px]" : "text-[18px] leading-7")}>Not tracked yet</p>
      <p className={cn("mt-1 text-xs leading-5 text-text-muted", compact && "truncate")}>{reason}</p>
    </div>
  );
}

export function LoadError({ onRetry, what }: { onRetry: () => void; what: string }) {
  return (
    <div role="alert">
      <p className="text-sm text-foreground">Couldn’t load {what}.</p>
      <button type="button" onClick={onRetry} className="relative z-10 mt-2 inline-flex min-h-9 items-center rounded-full border border-border px-3.5 text-xs text-foreground hover:border-border-strong focus-visible:outline-2 focus-visible:outline-ring">Retry</button>
    </div>
  );
}

const planTone: Record<PlanStatus, string> = {
  Active: "bg-status-ready",
  Trial: "bg-status-sending",
  "Past due": "bg-status-warning",
  Cancelled: "bg-status-archived",
  Expired: "bg-status-failed",
};

/** Status chips always carry text, so meaning never depends on colour alone. */
export function StatusChip({ children, tone }: { children: ReactNode; tone: string }) {
  return (
    <span className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border border-border bg-background px-2.5 text-[11px] font-medium text-foreground">
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", tone)} />
      {children}
    </span>
  );
}

export function PlanChip({ status }: { status: PlanStatus }) {
  return <StatusChip tone={planTone[status]}>{status}</StatusChip>;
}

export const storageTone: Record<StorageLevel, string> = {
  ok: "bg-primary",
  warn: "bg-status-warning",
  danger: "bg-status-failed",
  full: "bg-status-failed",
};

export function Bar({ value, max, tone, label }: { value: number; max: number; tone: string; label: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-valuetext={`${pct}%`} className="h-1.5 w-full overflow-hidden rounded-full bg-selected">
      <div className={cn("h-full rounded-full motion-safe:transition-[width] motion-safe:duration-500", tone)} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Detail drawer: ~440px glass panel on the right, a bottom sheet (≤ 90% tall) on phones. Radix traps and restores focus; Esc and outside clicks close it. */
export function AnalyticsSheet({ open, onOpenChange, title, description, demo, children }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: string; demo?: boolean; children: ReactNode }) {
  const mobile = useIsMobile();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={mobile ? "bottom" : "right"}
        className={cn("ds-glass ds-glass-strong flex flex-col gap-0 overflow-y-auto p-0", mobile ? "max-h-[90vh] rounded-t-[20px] border-t border-border" : "w-full border-l border-border sm:max-w-[440px]")}
      >
        <div className="border-b border-border px-6 py-5 pr-12">
          <div className="flex items-center gap-2">
            <SheetTitle className="font-display text-[26px] font-normal leading-tight text-foreground">{title}</SheetTitle>
            {demo ? <DemoTag /> : null}
          </div>
          {description ? <SheetDescription className="mt-1 text-sm text-text-secondary">{description}</SheetDescription> : null}
        </div>
        <div className="flex-1 px-6 py-5">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border py-2.5 text-sm last:border-b-0">
      <dt className="text-text-secondary">{label}</dt>
      <dd className="min-w-0 text-right text-foreground tabular-nums">{children}</dd>
    </div>
  );
}

export function DrawerSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-6 last:mb-0">
      <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">{title}</h3>
      {children}
    </section>
  );
}
