import { useEffect, useRef, useState, type ReactNode } from "react";
import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import { useBuild } from "./BuildContext";
import { AlbumRender } from "./render";
import { tools, type ToolDef, type ToolId } from "./tools";

export function ToolRail({ active, onSelect }: { active: ToolId; onSelect: (id: ToolId) => void }) {
  return (
    <TooltipProvider delayDuration={200}>
      <nav aria-label="Build tools" className="flex w-[72px] shrink-0 flex-col items-center gap-1 overflow-y-auto border-r border-border bg-panel py-2">
        {tools.map((tool) => {
          const Icon = tool.icon;
          const current = tool.id === active;
          return (
            <Tooltip key={tool.id}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label={tool.label}
                  aria-current={current ? "page" : undefined}
                  onClick={() => onSelect(tool.id)}
                  className={cn(
                    "relative flex min-h-12 w-14 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] focus-visible:outline-2 focus-visible:outline-ring",
                    current ? "bg-selected font-semibold text-foreground" : "text-text-muted hover:bg-background hover:text-foreground",
                  )}
                >
                  {current ? <span aria-hidden="true" className="absolute -left-2 top-2 bottom-2 w-[3px] rounded-full bg-primary" /> : null}
                  <Icon aria-hidden="true" className={cn("size-5", current && "text-accent-text")} strokeWidth={1.5} />
                  <span className="max-w-full truncate px-0.5">{tool.short}</span>
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">{tool.label}</TooltipContent>
            </Tooltip>
          );
        })}
      </nav>
    </TooltipProvider>
  );
}

export function ReadyHint() {
  return <p className="text-[12px] leading-4 text-text-muted">Build is ready when you pick a cover and a template.</p>;
}

export function ToolPanel({ tool, collapsed, onToggle }: { tool: ToolDef; collapsed: boolean; onToggle: () => void }) {
  const Component = tool.Component;
  if (collapsed) {
    return (
      <div className="flex w-12 shrink-0 flex-col items-center border-r border-border bg-panel py-3">
        <button type="button" aria-label="Show tool panel" onClick={onToggle} className="flex size-11 items-center justify-center rounded-md text-text-secondary hover:bg-background">
          <PanelLeftOpen aria-hidden="true" className="size-5" strokeWidth={1.5} />
        </button>
      </div>
    );
  }
  return (
    <section aria-label={`${tool.label} tool`} className="flex w-[320px] shrink-0 flex-col border-r border-border bg-panel">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-foreground">{tool.label}</h2>
          <ReadyHint />
        </div>
        <button type="button" aria-label="Collapse tool panel" onClick={onToggle} className="flex size-11 items-center justify-center rounded-md text-text-secondary hover:bg-background">
          <PanelLeftClose aria-hidden="true" className="size-5" strokeWidth={1.5} />
        </button>
      </header>
      <div key={tool.id} className="flex-1 overflow-y-auto px-4 py-5">
        <Component />
      </div>
    </section>
  );
}

export function PreviewCanvas({ device, dark = false }: { device: "desktop" | "mobile"; dark?: boolean }) {
  const { state, names, draft, events } = useBuild();
  const album = <AlbumRender state={state} names={names} date={draft.date} events={events} narrow={device === "mobile"} />;
  return (
    <div className={cn("flex size-full items-start justify-center overflow-hidden", dark ? "bg-background p-3" : "bg-preview-canvas p-4 lg:p-6")}>
      {device === "desktop" ? (
        <div className="flex size-full max-w-[1040px] flex-col overflow-hidden rounded-xl border border-border bg-panel shadow-sm">
          <div aria-hidden="true" className="flex h-8 shrink-0 items-center gap-1.5 border-b border-border px-3">
            <span className="size-2.5 rounded-full bg-border" /><span className="size-2.5 rounded-full bg-border" /><span className="size-2.5 rounded-full bg-border" />
            <span className="mx-auto h-4 w-56 rounded-full bg-background" />
          </div>
          <div className="flex-1 overflow-y-auto" aria-label="Album preview" role="region" tabIndex={0}>{album}</div>
        </div>
      ) : (
        <div className="h-full max-h-[780px] w-full max-w-[390px] overflow-hidden rounded-[36px] border-[6px] border-[#1C1A18] bg-black shadow-md">
          <div className="h-full overflow-y-auto" aria-label="Album preview" role="region" tabIndex={0}>{album}</div>
        </div>
      )}
    </div>
  );
}

export function FullScreenPreview({ onClose }: { onClose: () => void }) {
  const { state, names, draft, events } = useBuild();
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label="Full screen preview" className="dark fixed inset-0 z-[60] overflow-y-auto bg-[#0D0C0B]">
      <button ref={closeRef} type="button" aria-label="Close full screen" onClick={onClose} className="fixed right-4 top-4 z-10 flex size-11 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-ring">
        <X aria-hidden="true" className="size-5" />
      </button>
      <div className="mx-auto max-w-[1100px]">
        <AlbumRender state={state} names={names} date={draft.date} events={events} narrow={typeof window !== "undefined" && window.innerWidth < 640} />
      </div>
    </div>
  );
}

/** Half-height sheet with a drag handle; drag up for full height, down to close. */
export function BottomSheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const [full, setFull] = useState(false);
  const [offset, setOffset] = useState(0);
  const start = useRef<number | null>(null);
  useEffect(() => {
    if (!open) setFull(false);
  }, [open]);
  if (!open) return null;

  const onDown = (event: React.PointerEvent) => {
    start.current = event.clientY;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  };
  const onMove = (event: React.PointerEvent) => {
    if (start.current !== null) setOffset(event.clientY - start.current);
  };
  const onUp = () => {
    if (offset < -50) setFull(true);
    else if (offset > 60) {
      if (full) setFull(false);
      else onClose();
    }
    start.current = null;
    setOffset(0);
  };

  return (
    <section
      aria-label={`${title} controls`}
      className="fixed inset-x-0 bottom-[56px] z-40 flex flex-col rounded-t-[20px] border-t border-border bg-panel shadow-[0_-8px_24px_rgba(0,0,0,0.4)] transition-[height] duration-200 motion-reduce:transition-none"
      style={{ height: `calc(${full ? "88dvh" : "45dvh"} - ${offset}px)` }}
    >
      <div onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} className="flex shrink-0 touch-none cursor-grab flex-col items-center gap-2 px-4 pb-2 pt-2.5">
        <button type="button" aria-label={full ? "Half height" : "Full height"} onClick={() => setFull((value) => !value)} className="flex h-5 w-16 items-center justify-center">
          <span className="h-1 w-10 rounded-full bg-border" />
        </button>
        <div className="flex w-full items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
          <button type="button" aria-label="Close tool" onClick={onClose} className="flex size-11 items-center justify-center rounded-full text-text-secondary"><X aria-hidden="true" className="size-5" /></button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-6">{children}</div>
    </section>
  );
}
