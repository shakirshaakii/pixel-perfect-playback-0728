import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { ExperienceFrame } from "./Player";
import type { ExperienceConfig, StudioContext, StudioPhoto } from "@/lib/experience-model";
export function ToolButton({ label, children, ...props }: ButtonProps & { label: string }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      title={label}
      aria-label={label}
      className="size-9 shrink-0 text-text-secondary"
      {...props}
    >
      {children}
    </Button>
  );
}
export function Chip({ active, children, ...props }: ButtonProps & { active: boolean }) {
  return (
    <Button
      variant="outline"
      aria-pressed={active}
      className={`h-7 rounded-md px-2 text-[11px] ${active ? "border-primary text-foreground" : "text-text-secondary"}`}
      {...props}
    >
      {children}
    </Button>
  );
}
export function Field({
  label,
  value,
  onChange,
  placeholder,
  dir = "auto",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  dir?: "auto" | "ltr";
}) {
  return (
    <label className="grid min-w-0 gap-1 text-[11px] text-text-secondary">
      <span>{label}</span>
      <input
        dir={dir}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-8 min-w-0 w-full rounded border border-border bg-panel px-2 text-xs text-foreground focus:outline-2 focus:outline-ring"
      />
    </label>
  );
}
export function Range({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="grid gap-2 text-[11px] text-text-secondary">
      <span className="flex justify-between gap-2">
        <span>{label}</span>
        <span className="tabular-nums">{Math.round(value * 10) / 10}</span>
      </span>
      <input
        aria-label={label}
        className="h-2 w-full accent-primary"
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}
/** Inline disclosure, like the Build screen's Fine-tune link. */
export function FineTune({
  label = "Fine-tune",
  children,
}: {
  label?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-t border-border pt-4">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="min-h-9 text-sm text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
      >
        {open ? `Hide ${label.toLowerCase()}` : label}
      </button>
      {open ? <div className="mt-4 grid gap-4">{children}</div> : null}
    </div>
  );
}
export function AnimatedTile({
  label,
  selected,
  config,
  photos,
  ctx,
  start = 0,
  onClick,
  disabled = false,
  description,
}: {
  label: string;
  selected: boolean;
  config: ExperienceConfig;
  photos: StudioPhoto[];
  ctx: StudioContext;
  start?: number;
  onClick: () => void;
  disabled?: boolean;
  description?: string;
}) {
  const tilePhotos = useMemo(() => {
    const result = photos.slice(0, 4);
    const cover = photos.find(
      (p) => p.id === config.overrides?.intro.coverId || p.id === config.opening.coverId,
    );
    return cover && !result.some((p) => p.id === cover.id) ? [...result, cover] : result;
  }, [photos, config.overrides?.intro.coverId, config.opening.coverId]);
  const [hover, setHover] = useState(false);
  const [time, setTime] = useState(start + 8);
  useEffect(() => {
    if (!hover || disabled || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const at = performance.now();
    const timer = window.setInterval(
      () => setTime(start + (((performance.now() - at) / 1000) % 3) * 3.3),
      80,
    );
    return () => window.clearInterval(timer);
  }, [hover, disabled, start]);
  return (
    <Button
      variant="outline"
      disabled={disabled}
      aria-label={label}
      aria-pressed={selected}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      title={description ?? label}
      className={`exp-editor-button group h-auto w-full flex-col items-stretch gap-0 overflow-hidden rounded-md p-0 text-left ${selected ? "ring-2 ring-primary ring-offset-2 ring-offset-panel" : ""}`}
    >
      <span aria-hidden="true" inert className="block aspect-[16/9] w-full overflow-hidden">
        <ExperienceFrame
          config={config}
          photos={tilePhotos}
          ctx={ctx}
          time={hover ? time : start + 8}
          className="size-full pointer-events-none"
        />
      </span>
      <span className="flex min-h-8 items-center px-2 py-1 text-[10px] leading-3 text-foreground">
        {label}
      </span>
    </Button>
  );
}
