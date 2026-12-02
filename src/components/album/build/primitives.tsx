import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export function Section({ title, helper, children, action }: { title: string; helper?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
          {helper ? <p className="mt-0.5 text-[13px] leading-5 text-text-secondary">{helper}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** One-click choice card. Selected = gold ring + warm tint. */
export function PresetCard({
  selected,
  onClick,
  label,
  children,
  className,
  ariaLabel,
}: {
  selected: boolean;
  onClick: () => void;
  label?: string;
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={ariaLabel}
      onClick={onClick}
      className={cn(
        "group flex min-h-11 flex-col overflow-hidden rounded-xl border text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none",
        selected ? "border-primary bg-selected ring-2 ring-primary" : "border-border bg-panel hover:border-primary/60",
        className,
      )}
    >
      {children}
      {label ? (
        <span className={cn("block truncate px-2 py-1.5 text-xs", selected ? "font-semibold text-foreground" : "text-text-secondary")}>
          {label}
        </span>
      ) : null}
    </button>
  );
}

/** Image with a shimmer skeleton and blur-up reveal; never a flat grey box. */
export function SmartImage({ src, alt, className, style, draggable }: { src: string; alt: string; className?: string; style?: React.CSSProperties; draggable?: boolean }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <span className={cn("relative block overflow-hidden", !loaded && "ds-skeleton", className)}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        draggable={draggable}
        onLoad={() => setLoaded(true)}
        ref={(node) => {
          if (node?.complete && node.naturalWidth && !loaded) setLoaded(true);
        }}
        style={style}
        className={cn("ds-blurup size-full object-cover", loaded ? "opacity-100 blur-0" : "opacity-60 blur-md")}
      />
    </span>
  );
}

export function Advanced({ children, label = "Advanced" }: { children: ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-border">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-11 w-full items-center justify-between px-3 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        {label}
        <ChevronDown aria-hidden="true" className={cn("size-4 text-text-muted transition-transform motion-reduce:transition-none", open && "rotate-180")} strokeWidth={1.6} />
      </button>
      {open ? <div className="space-y-4 border-t border-border p-3">{children}</div> : null}
    </div>
  );
}

export function ToggleRow({ label, helper, checked, onChange }: { label: string; helper?: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="grid min-h-11 cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-1">
      <span className="min-w-0">
        <span className="block text-sm font-medium text-foreground">{label}</span>
        {helper ? <span className="block text-[13px] leading-5 text-text-secondary">{helper}</span> : null}
      </span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </label>
  );
}

export function SliderRow({ label, value, min, max, step = 1, onChange, suffix = "" }: { label: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void; suffix?: string }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[13px]">
        <span className="font-medium text-foreground">{label}</span>
        <span className="tabular-nums text-text-secondary">{Math.round(value * 100) / 100}{suffix}</span>
      </div>
      <Slider value={[value]} min={min} max={max} step={step} onValueChange={([next]) => next !== undefined && onChange(next)} aria-label={label} />
    </div>
  );
}

export function Chips<T extends string>({ options, value, onChange, label }: { options: { id: T; name: string }[]; value: T; onChange: (id: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
          className={cn(
            "min-h-9 rounded-full border px-3 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            value === option.id ? "border-primary bg-selected text-foreground" : "border-border text-text-secondary hover:text-foreground",
          )}
        >
          {option.name}
        </button>
      ))}
    </div>
  );
}

export function Tabs<T extends string>({ options, value, onChange, label }: { options: { id: T; name: string }[]; value: T; onChange: (id: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 rounded-xl bg-background p-1">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="tab"
          aria-selected={value === option.id}
          onClick={() => onChange(option.id)}
          className={cn(
            "min-h-9 flex-1 rounded-lg px-2 text-xs font-medium focus-visible:outline-2 focus-visible:outline-ring",
            value === option.id ? "bg-panel text-foreground shadow-xs" : "text-text-secondary",
          )}
        >
          {option.name}
        </button>
      ))}
    </div>
  );
}

/** Floating bar for actions on a multi-selection. */
export function SelectionBar({ count, children, onClear }: { count: number; children: ReactNode; onClear: () => void }) {
  if (!count) return null;
  return (
    <div role="toolbar" aria-label="Selected photos" className="sticky bottom-2 z-10 flex flex-wrap items-center gap-1 rounded-xl border border-border bg-foreground p-1.5 text-background shadow-md">
      <span className="px-2 text-xs font-semibold">{count} selected</span>
      {children}
      <button type="button" onClick={onClear} className="ml-auto min-h-9 rounded-lg px-2 text-xs underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
        Clear
      </button>
    </div>
  );
}

export function BarButton({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-medium hover:bg-background/15 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-ring"
    >
      {children}
    </button>
  );
}

export function FieldLabel({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-medium text-foreground">
      {children}
    </label>
  );
}
