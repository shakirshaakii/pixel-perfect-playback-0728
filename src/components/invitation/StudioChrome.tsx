/** Shared Invitation Studio chrome: top bar, device toggle, fullscreen preview. Same for every format and step. */
import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, Expand, Monitor, Redo2, RotateCcw, Smartphone, Undo2, X } from "lucide-react";
import { HelpMenu } from "@/components/workspace/AppShell";

import { formatShortDate } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

import type { Device } from "./InvitePreview";

const ICON = { className: "size-5", strokeWidth: 1.5, "aria-hidden": true } as const;

export function IconBtn({ label, onClick, disabled, children, pressed, className }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode; pressed?: boolean; className?: string }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={pressed} disabled={disabled} onClick={onClick} className={cn("grid size-10 shrink-0 place-items-center rounded-md text-text-secondary hover:text-foreground disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-ring", pressed && "bg-selected text-foreground", className)}>
      {children}
    </button>
  );
}

export function StudioTopBar({ title, date, subtitle, status, step, stepLabel, onBack, backLabel, undo, redo, onPreview, onContinue, continueLabel = "Continue", continueDisabled, saveStatus, action }: {
  title: string;
  date?: string;
  /** Replaces the date line (products without an event date). */
  subtitle?: string;
  status: string;
  step?: 1 | 2 | 3;
  /** Replaces the centred "Invite · N of 3" label (other products). */
  stepLabel?: ReactNode;
  onBack: () => void;
  backLabel: string;
  undo?: { run: () => void; can: boolean };
  redo?: { run: () => void; can: boolean };
  onPreview?: () => void;
  onContinue?: () => void;
  continueLabel?: string;
  continueDisabled?: boolean;
  saveStatus?: ReactNode;
  /** Replaces the Continue button with a custom primary control. */
  action?: ReactNode;
}) {
  return (
    <header className="grid h-16 shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-panel px-2 sm:px-4 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
      <div className="flex min-w-0 items-center gap-2">
        <IconBtn label={backLabel} onClick={onBack}><ArrowLeft {...ICON} /></IconBtn>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-medium text-foreground">{title}</p>
          <p className="truncate text-xs text-text-secondary">{subtitle ?? formatShortDate(date ?? "")}{step ? <span className="md:hidden"> · Invite {step} of 3</span> : null}</p>
        </div>
        <span className="hidden shrink-0 rounded-full border border-border px-2 py-0.5 text-xs capitalize text-text-secondary sm:inline">{status}</span>
        <span className="hidden lg:inline">{saveStatus}</span>
      </div>
      <div className="hidden text-sm text-text-secondary md:block" aria-live="polite">
        {stepLabel ?? <>Invite · <span className="font-medium text-foreground">{step} of 3</span></>}
      </div>
      <div className="flex items-center justify-end gap-1">
        <HelpMenu />
        {undo ? <IconBtn label="Undo" onClick={undo.run} disabled={!undo.can}><Undo2 {...ICON} /></IconBtn> : null}
        {redo ? <IconBtn label="Redo" onClick={redo.run} disabled={!redo.can}><Redo2 {...ICON} /></IconBtn> : null}
        {onPreview ? (
          <button type="button" onClick={onPreview} className="hidden min-h-10 rounded-full px-3 text-sm text-text-secondary hover:bg-selected hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring sm:inline-flex sm:items-center">Preview</button>
        ) : null}
        {action}
        {onContinue && !action ? (
          <button type="button" onClick={onContinue} disabled={continueDisabled} className="ml-1 inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-accent-hover disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            {continueLabel}
          </button>
        ) : null}
      </div>
    </header>
  );
}

export function DeviceToggle({ device, onChange, onReplay, onFullscreen, showDevice = true }: { device: Device; onChange: (d: Device) => void; onReplay?: () => void; onFullscreen?: () => void; showDevice?: boolean }) {
  return (
    <div className="flex items-center gap-1 rounded-full border border-border bg-panel p-1">
      {showDevice ? (
        <>
          <IconBtn label="Desktop preview" pressed={device === "desktop"} onClick={() => onChange("desktop")} className="size-8 rounded-full"><Monitor className="size-4" strokeWidth={1.5} aria-hidden="true" /></IconBtn>
          <IconBtn label="Mobile preview" pressed={device === "mobile"} onClick={() => onChange("mobile")} className="size-8 rounded-full"><Smartphone className="size-4" strokeWidth={1.5} aria-hidden="true" /></IconBtn>
        </>
      ) : null}
      {onReplay ? <IconBtn label="Replay" onClick={onReplay} className="size-8 rounded-full"><RotateCcw className="size-4" strokeWidth={1.5} aria-hidden="true" /></IconBtn> : null}
      {onFullscreen ? <IconBtn label="Fullscreen preview" onClick={onFullscreen} className="size-8 rounded-full"><Expand className="size-4" strokeWidth={1.5} aria-hidden="true" /></IconBtn> : null}
    </div>
  );
}

/** Full-viewport preview, closed with Esc or the close button. */
export function FullscreenPreview({ open, onClose, render, title, showDevice = true }: { open: boolean; onClose: () => void; render: (device: Device, replayKey: number) => ReactNode; title: string; showDevice?: boolean }) {
  const [device, setDevice] = useState<Device>("desktop");
  const [replay, setReplay] = useState(0);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label={`${title} preview`} className="fixed inset-0 z-[70] flex flex-col bg-invite-canvas">
      <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-panel px-3">
        <p className="truncate text-sm text-text-secondary">Preview · <span className="text-foreground">{title}</span></p>
        <div className="flex items-center gap-2">
          <DeviceToggle device={device} onChange={setDevice} onReplay={() => setReplay((n) => n + 1)} showDevice={showDevice} />
          <IconBtn label="Close preview" onClick={onClose}><X {...ICON} /></IconBtn>
        </div>
      </div>
      <div className="min-h-0 flex-1 p-4 sm:p-8">{render(device, replay)}</div>
    </div>
  );
}
