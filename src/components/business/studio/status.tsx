import { Check } from "lucide-react";

import { pickableStatuses, type BookingStatus } from "@/lib/business/model";
import { cn } from "@/lib/utils";

export const statusDot: Record<BookingStatus, string> = {
  Enquiry: "bg-status-draft",
  Tentative: "bg-status-warning",
  Booked: "bg-status-ready",
  Completed: "bg-status-published",
  Cancelled: "bg-status-archived",
};

/** Dot + word, so status is never shown by colour alone. */
export function StatusLabel({ status, className }: { status: BookingStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs text-text-secondary", className)}>
      {status === "Completed" ? <Check aria-hidden="true" className="size-3 text-accent-text" strokeWidth={2} /> : <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", statusDot[status], status === "Enquiry" || status === "Tentative" ? "ring-1 ring-offset-1 ring-offset-panel ring-border-strong" : "")} />}
      {status}
    </span>
  );
}

/** Inline status change. Cancelled is reached only through Cancel booking. */
export function StatusSelect({ status, onChange, disabled, label }: { status: BookingStatus; onChange: (status: BookingStatus) => void; disabled?: boolean; label: string }) {
  if (status === "Cancelled") return <StatusLabel status={status} />;
  return (
    <label className="relative inline-flex min-h-9 items-center">
      <span className="sr-only">{label}</span>
      <span aria-hidden="true" className={cn("pointer-events-none absolute left-3 size-1.5 rounded-full", statusDot[status])} />
      <select
        value={status}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as BookingStatus)}
        className="h-9 appearance-none rounded-full border border-border bg-panel pl-7 pr-7 text-xs font-medium text-foreground hover:border-border-strong focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60"
      >
        {pickableStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <span aria-hidden="true" className="pointer-events-none absolute right-3 text-[10px] text-text-muted">▾</span>
    </label>
  );
}
