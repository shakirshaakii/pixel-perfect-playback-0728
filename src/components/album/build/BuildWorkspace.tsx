import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Expand, Monitor, Redo2, Smartphone, Undo2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { isBuildReady } from "@/lib/build-model";
import { cn } from "@/lib/utils";

import { useBuild } from "./BuildContext";
import { BottomSheet, FullScreenPreview, PreviewCanvas, ReadyHint, ToolPanel, ToolRail } from "./shell";
import { findTool, tools, type ToolId } from "./tools";

function useIsPhone(): boolean {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 599px)");
    const update = () => setPhone(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return phone;
}

function SavedLabel() {
  const { savedAt } = useBuild();
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => tick((value) => value + 1), 30000);
    return () => window.clearInterval(timer);
  }, []);
  let text = "All changes saved";
  if (savedAt) {
    const minutes = Math.floor((Date.now() - savedAt) / 60000);
    text = minutes < 1 ? "Saved just now" : `Saved ${minutes} min ago`;
  }
  return (
    <span role="status" className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
      <Check aria-hidden="true" className="size-3.5 text-status-complete" /> {text}
    </span>
  );
}

function ToastBar() {
  const { toast, undo, dismissToast } = useBuild();
  if (!toast) return null;
  return (
    <div role="status" className="fixed inset-x-4 bottom-20 z-[55] mx-auto flex max-w-sm items-center gap-3 rounded-xl bg-foreground px-4 py-2 text-sm text-background shadow-md">
      <span className="min-w-0 flex-1">{toast.message}</span>
      {toast.undoable ? (
        <button type="button" onClick={undo} className="min-h-9 rounded-md px-2 font-semibold text-primary hover:bg-background/10">Undo</button>
      ) : null}
      <button type="button" onClick={dismissToast} className="sr-only">Dismiss</button>
    </div>
  );
}

function IconButton({ label, onClick, disabled, children, className }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className={cn("flex size-11 items-center justify-center rounded-md text-text-secondary hover:bg-background hover:text-foreground disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-ring", className)}>
      {children}
    </button>
  );
}

export function BuildWorkspace({ onContinue, onBack }: { onContinue: () => void; onBack: () => void }) {
  const { state, undo, redo, canUndo, canRedo } = useBuild();
  const phone = useIsPhone();
  const [tool, setTool] = useState<ToolId>("cover");
  const [collapsed, setCollapsed] = useState(false);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [fullscreen, setFullscreen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const ready = isBuildReady(state);
  const active = findTool(tool);

  if (phone) {
    const Component = active.Component;
    return (
      <div className="dark fixed inset-0 z-50 flex flex-col bg-background text-foreground">
        <header className="flex h-14 shrink-0 items-center gap-1 border-b border-border bg-panel px-1">
          <IconButton label="Back to Upload" onClick={onBack}><ArrowLeft aria-hidden="true" className="size-5" /></IconButton>
          <h1 className="flex-1 text-base font-semibold">Build</h1>
          <IconButton label="Undo" onClick={undo} disabled={!canUndo}><Undo2 aria-hidden="true" className="size-5" strokeWidth={1.6} /></IconButton>
          <IconButton label="Redo" onClick={redo} disabled={!canRedo}><Redo2 aria-hidden="true" className="size-5" strokeWidth={1.6} /></IconButton>
          <IconButton label="Full screen" onClick={() => setFullscreen(true)}><Expand aria-hidden="true" className="size-5" strokeWidth={1.6} /></IconButton>
          <Button type="button" onClick={onContinue} disabled={!ready} className="ml-1 h-10 rounded-md px-4 text-sm font-semibold shadow-none">Next</Button>
        </header>
        {!ready ? <p className="bg-panel px-4 pb-2 text-xs text-text-secondary">Pick a cover and a template to continue.</p> : null}
        <div className="min-h-0 flex-1" onClick={() => sheetOpen && setSheetOpen(false)}>
          <div className="h-[55dvh]"><PreviewCanvas device="mobile" dark /></div>
        </div>
        <BottomSheet open={sheetOpen} title={active.label} onClose={() => setSheetOpen(false)}>
          <div className="pt-1"><ReadyHint /></div>
          <div className="pt-4"><Component /></div>
        </BottomSheet>
        <nav aria-label="Build tools" className="flex h-14 shrink-0 gap-1 overflow-x-auto border-t border-border bg-secondary px-1">
          {tools.map((entry) => {
            const Icon = entry.icon;
            const current = entry.id === tool && sheetOpen;
            return (
              <button
                key={entry.id}
                type="button"
                aria-label={entry.label}
                aria-current={current ? "page" : undefined}
                onClick={() => { setTool(entry.id); setSheetOpen(true); }}
                className={cn("flex min-w-14 shrink-0 flex-col items-center justify-center gap-0.5 px-1 text-[10px] focus-visible:outline-2 focus-visible:outline-ring", current ? "text-primary" : "text-text-secondary")}
              >
                <Icon aria-hidden="true" className="size-5" strokeWidth={1.5} />
                {entry.short}
              </button>
            );
          })}
        </nav>
        <ToastBar />
        {fullscreen ? <FullScreenPreview onClose={() => setFullscreen(false)} /> : null}
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100dvh-150px)] min-h-[600px] flex-col overflow-hidden border-y border-border bg-background">
      <div className="flex h-14 shrink-0 items-center gap-1 border-b border-border bg-panel px-2 sm:px-3">
        <IconButton label="Undo" onClick={undo} disabled={!canUndo}><Undo2 aria-hidden="true" className="size-5" strokeWidth={1.6} /></IconButton>
        <IconButton label="Redo" onClick={redo} disabled={!canRedo}><Redo2 aria-hidden="true" className="size-5" strokeWidth={1.6} /></IconButton>
        <span className="ml-2 hidden md:inline-flex"><SavedLabel /></span>
        <div className="mx-auto flex rounded-lg bg-background p-1" role="group" aria-label="Preview device">
          {(["desktop", "mobile"] as const).map((value) => {
            const Icon = value === "desktop" ? Monitor : Smartphone;
            return (
              <button key={value} type="button" aria-pressed={device === value} onClick={() => setDevice(value)} className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium focus-visible:outline-2 focus-visible:outline-ring", device === value ? "bg-panel text-foreground shadow-xs" : "text-text-secondary")}>
                <Icon aria-hidden="true" className="size-4" strokeWidth={1.6} />
                <span className="hidden sm:inline">{value === "desktop" ? "Desktop" : "Mobile"}</span>
              </button>
            );
          })}
        </div>
        <Button type="button" variant="ghost" onClick={() => setFullscreen(true)} className="h-11 gap-2 px-3 text-sm text-text-secondary">
          <Expand aria-hidden="true" className="size-4" strokeWidth={1.6} /> <span className="hidden md:inline">Full screen</span>
        </Button>
        <div className="flex flex-col items-end">
          <Button type="button" onClick={onContinue} disabled={!ready} className="h-11 gap-2 rounded-md px-4 text-sm font-semibold shadow-none lg:px-5">
            Continue to Experience <ArrowRight aria-hidden="true" className="size-4" />
          </Button>
        </div>
      </div>
      {!ready ? <p className="border-b border-border bg-panel px-4 py-1.5 text-right text-xs text-status-warning">Pick a cover and a template to continue.</p> : null}
      <div className="flex min-h-0 flex-1">
        <ToolRail active={tool} onSelect={(id) => { setTool(id); setCollapsed(false); }} />
        <ToolPanel tool={active} collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} />
        <main className="min-w-0 flex-1">
          <PreviewCanvas device={device} />
        </main>
      </div>
      <ToastBar />
      {fullscreen ? <FullScreenPreview onClose={() => setFullscreen(false)} /> : null}
    </div>
  );
}
