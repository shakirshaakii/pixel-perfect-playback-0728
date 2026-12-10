import { useState, type ReactNode } from "react";

import { HelpIcon } from "@/components/assistant/HelpIcon";
import type { HelpKey } from "@/lib/tutorials.config";
import { cn } from "@/lib/utils";

/** Options-column header: tool name, an optional tutorial "?" (helpKey), plus up to two quiet gold text links. */
export function PanelHeader({ title, links, helpKey }: { title: string; links?: ReactNode; helpKey?: HelpKey }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <h2 className="flex min-w-0 items-center gap-1 text-lg font-medium text-foreground"><span className="truncate">{title}</span>{helpKey ? <HelpIcon helpKey={helpKey} /> : null}</h2>
      {links ? <div className="flex items-center gap-4">{links}</div> : null}
    </div>
  );
}

export function TextLink({ children, onClick, active, className }: { children: ReactNode; onClick: () => void; active?: boolean; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn("min-h-9 text-[13px] text-accent-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring", active && "underline", className)}
    >
      {children}
    </button>
  );
}

/** Card = picture with a 1px border; the name sits under it. Selected = 2px gold outline with a 2px white gap. */
export function OptionCard({ name, selected, onClick, children, aspect = "aspect-[4/3]" }: { name: string; selected: boolean; onClick: () => void; children: ReactNode; aspect?: string }) {
  return (
    <button type="button" aria-pressed={selected} aria-label={name} onClick={onClick} className="group flex min-w-0 flex-col gap-2 text-center focus-visible:outline-none">
      <span
        className={cn(
          "relative block w-full overflow-hidden rounded-lg border bg-panel transition-colors motion-reduce:transition-none group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ring",
          aspect,
          selected ? "border-border ring-2 ring-primary ring-offset-2 ring-offset-panel" : "border-border group-hover:border-border-strong",
        )}
      >
        {children}
      </span>
      <span className="block truncate text-[13px] text-foreground">{name}</span>
    </button>
  );
}

export function OptionGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-4">{children}</div>;
}

/** Shows the first `initial` items, then a "Show more" text link. */
export function useShowMore<T>(items: T[], initial = 8): { shown: T[]; more: ReactNode } {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, initial);
  const more = !all && items.length > initial ? <TextLink onClick={() => setAll(true)}>Show more</TextLink> : null;
  return { shown, more };
}

/** Pro options, collapsed by default behind one text link. */
export function FineTune({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-t border-border pt-6">
      <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="min-h-9 text-sm text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
        {open ? "Hide fine-tune" : "Fine-tune"}
      </button>
      {open ? <div className="mt-6 space-y-6">{children}</div> : null}
    </div>
  );
}

export function TextTabs<T extends string>({ options, value, onChange, label }: { options: { id: T; name: string }[]; value: T; onChange: (id: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-6 border-b border-border">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="tab"
          aria-selected={value === option.id}
          onClick={() => onChange(option.id)}
          className={cn("-mb-px min-h-10 border-b-2 text-sm focus-visible:outline-2 focus-visible:outline-ring", value === option.id ? "border-primary text-foreground" : "border-transparent text-text-secondary hover:text-foreground")}
        >
          {option.name}
        </button>
      ))}
    </div>
  );
}

export function ChipRow<T extends string>({ options, value, onChange, label }: { options: { id: T; name: string }[]; value: T; onChange: (id: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
          className={cn("min-h-9 shrink-0 rounded-full border px-3 text-[13px] focus-visible:outline-2 focus-visible:outline-ring", value === option.id ? "border-foreground text-foreground" : "border-border text-text-secondary hover:border-border-strong")}
        >
          {option.name}
        </button>
      ))}
    </div>
  );
}

export function Helper({ children }: { children: ReactNode }) {
  return <p className="text-[13px] text-text-secondary">{children}</p>;
}
