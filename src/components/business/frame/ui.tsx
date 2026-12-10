/**
 * Business look (Minimal Luxury brief): bronze primary button, quiet text buttons,
 * one card style, a quiet empty line and an initials circle. Colours are --home-* tokens.
 */
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** The one bronze action on a page. */
export const bizPrimary =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-home-bronze px-5 text-sm font-medium text-home-on-bronze transition-[filter] duration-200 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-bronze disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none [&_svg]:size-4";

/** Secondary actions: plain text, a soft beige wash on hover. */
export const bizQuiet =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-sm text-home-ink transition-colors duration-200 hover:bg-home-nav-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-bronze motion-reduce:transition-none [&_svg]:size-4";

/** Small bronze text action inside a row or card header ("Open", "View all"). */
export const bizLink =
  "group/link inline-flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 text-[13px] font-medium text-home-bronze focus-visible:outline-2 focus-visible:outline-home-bronze";

/** White card, 20px radius, hairline border, faint shadow. */
export function BizCard({ id, title, action, children, className }: { id: string; title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={`${id}-title`} className={cn("min-w-0 rounded-[20px] border border-home-line bg-home-surface px-6 pt-5 pb-3 shadow-home-card max-sm:px-4", className)}>
      <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h2 id={`${id}-title`} className="truncate font-display text-[24px] leading-tight text-home-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Empty block: one quiet serif line and at most one text button. */
export function QuietEmpty({ line, action }: { line: string; action?: ReactNode }) {
  return (
    <div className="flex min-h-32 flex-col items-start justify-center gap-2 py-4">
      <p className="font-display text-[20px] leading-snug text-home-ink-muted">{line}</p>
      {action}
    </div>
  );
}

export function Initials({ text, className }: { text: string; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-home-bronze-soft text-[12px] font-medium tracking-wide text-home-bronze", className)}>
      {text || "·"}
    </span>
  );
}
