/** Shared Business pieces: stage pill, Sample tag, page title, record header and the form panel. */
import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import type { EnquiryStage } from "@/lib/business/crm";
import { cn } from "@/lib/utils";

const stageDot: Record<EnquiryStage, string> = {
  "New Enquiry": "bg-primary",
  Contacted: "bg-status-warning",
  "Follow-up": "bg-status-warning",
  Discussion: "bg-status-warning",
  "Proposal Sent": "bg-status-published",
  Negotiation: "bg-status-published",
  Booked: "bg-status-ready",
  "Not Converted": "bg-status-archived",
  Archived: "bg-status-archived",
};

/** Dot + word, so a stage is never shown by colour alone. */
export function StagePill({ stage, className }: { stage: EnquiryStage; className?: string }) {
  return (
    <span className={cn("inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border border-border bg-panel px-2.5 text-[11px] font-medium text-foreground", className)}>
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", stageDot[stage])} />
      {stage}
    </span>
  );
}

export function SampleTag({ className }: { className?: string }) {
  return <span className={cn("inline-flex h-5 shrink-0 items-center rounded-full border border-border bg-background px-2 text-[10px] font-medium uppercase tracking-[0.1em] text-text-secondary", className)} title="Sample data — remove it in Settings → Business">Sample</span>;
}

/** Serif page title with one primary action on the right. */
export function PageTitle({ title, sub, action }: { title: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
      <div className="min-w-0">
        <h1 className="truncate font-display text-[30px] leading-tight text-foreground sm:text-[34px]">{title}</h1>
        {sub ? <p className="mt-1 text-sm text-text-secondary">{sub}</p> : null}
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </div>
  );
}

/** Top of a record page: back link, name, facts and the record's quick actions. */
export function RecordHeader({ back, title, tags, facts, actions }: { back: { to: "/business/clients"; label: string }; title: string; tags?: ReactNode; facts?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-6 border-b border-border pb-5">
      <Link to={back.to} className="inline-flex min-h-9 items-center gap-1.5 text-xs text-text-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
        <ArrowLeft aria-hidden="true" className="size-3.5" />{back.label}
      </Link>
      <div className="mt-2 flex min-w-0 flex-wrap items-center gap-2.5">
        <h1 className="min-w-0 truncate font-display text-[30px] leading-tight text-foreground sm:text-[34px]">{title}</h1>
        {tags}
      </div>
      {facts ? <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-text-secondary">{facts}</div> : null}
      {actions ? <div className="mt-4 flex flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}

/** Focused form: a side panel on desktop, full screen on phones. */
export function FormPanel({ open, onOpenChange, title, description, children, footer }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: string | undefined; children: ReactNode; footer?: ReactNode }) {
  const mobile = useIsMobile();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side={mobile ? "bottom" : "right"} className={cn("flex flex-col gap-0 border-border bg-panel p-0", mobile ? "h-[100dvh] max-h-[100dvh] rounded-none" : "w-full sm:max-w-[480px]")}>
        <div className="border-b border-border px-5 py-4 pr-12">
          <SheetTitle className="text-base font-semibold text-foreground">{title}</SheetTitle>
          <SheetDescription className={description ? "mt-0.5 text-xs text-text-secondary" : "sr-only"}>{description ?? title}</SheetDescription>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? <div className="flex gap-2 border-t border-border px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div> : null}
      </SheetContent>
    </Sheet>
  );
}

/** A labelled block inside a record page; renders nothing when it has nothing to show. */
export function RecordSection({ id, title, action, children }: { id: string; title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 border-b border-border py-6 last:border-b-0">
      <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h2 id={`${id}-title`} className="text-[15px] font-semibold text-foreground">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
