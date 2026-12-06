import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Expand, Monitor, PanelLeftClose, PanelLeftOpen, Redo2, Smartphone, Undo2, X } from "lucide-react";
import { HelpMenu } from "@/components/workspace/AppShell";

import { formatAlbumDate } from "@/lib/album-model";
import { findPhoto, isBuildReady } from "@/lib/build-model";
import { cn } from "@/lib/utils";

import { useBuild } from "./BuildContext";
import { EditorUiContext, useEditorUi } from "./editor-context";
import { AlbumRender } from "./render";
import { findTool, tabs, toolsFor, type PreviewFocus, type TabId, type ToolDef } from "./tools";

const ICON = { className: "size-5", strokeWidth: 1.5, "aria-hidden": true } as const;

function useWidth(): number {
  const [width, setWidth] = useState(1280);
  useEffect(() => {
    const update = () => setWidth(window.innerWidth);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return width;
}

function IconButton({ label, onClick, disabled, children, className, pressed }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode; className?: string | undefined; pressed?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={pressed} disabled={disabled} onClick={onClick} className={cn("flex size-10 shrink-0 items-center justify-center rounded-md text-text-secondary hover:text-foreground disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-ring", className)}>
      {children}
    </button>
  );
}

function ToastBar() {
  const { toast, undo, dismissToast } = useBuild();
  if (!toast) return null;
  return (
    <div role="status" className="fixed inset-x-4 bottom-6 z-[55] mx-auto flex max-w-sm items-center gap-3 rounded-lg bg-foreground px-4 py-2 text-sm text-background">
      <span className="min-w-0 flex-1">{toast.message}</span>
      {toast.undoable ? <button type="button" onClick={undo} className="min-h-9 rounded-md px-2 font-medium text-primary">Undo</button> : null}
      <button type="button" onClick={dismissToast} className="sr-only">Dismiss</button>
    </div>
  );
}

/* ---------------- Top bar ---------------- */

function TopBar({ onBack, onContinue, onPreview, compact }: { onBack: () => void; onContinue: () => void; onPreview: () => void; compact: boolean }) {
  const { state, draft, undo, redo, canUndo, canRedo } = useBuild();
  const ready = isBuildReady(state);
  return (
    <header className="grid h-16 shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-panel px-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:px-4">
      <div className="flex min-w-0 items-center gap-2">
        <IconButton label="Back to Upload" onClick={onBack}><ArrowLeft {...ICON} /></IconButton>
        <div className="min-w-0">
          <p className="truncate text-base font-medium text-foreground">{draft.title || "Untitled album"}</p>
          {draft.date ? <p className="truncate text-xs text-text-secondary">{formatAlbumDate(draft.date)}</p> : null}
        </div>
        <span className="hidden shrink-0 rounded-full border border-border px-2 py-0.5 text-xs text-text-secondary sm:inline">Draft</span>
      </div>
      <p className="hidden text-[13px] text-text-secondary md:block">Build · 3 of 5</p>
      <div className="flex shrink-0 items-center justify-end gap-1">
        <HelpMenu />
        <IconButton label="Undo" onClick={undo} disabled={!canUndo}><Undo2 {...ICON} /></IconButton>
        <IconButton label="Redo" onClick={redo} disabled={!canRedo}><Redo2 {...ICON} /></IconButton>
        {!compact ? (
          <button type="button" onClick={onPreview} className="min-h-10 px-3 text-sm text-foreground hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">Preview</button>
        ) : null}
        <button
          type="button"
          onClick={onContinue}
          disabled={!ready}
          title={ready ? undefined : "Pick a cover and a template first"}
          className="ml-1 h-10 shrink-0 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-accent-hover disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Continue
        </button>
      </div>
    </header>
  );
}

/* ---------------- Navigation column ---------------- */

function TabRow({ tab, onTab }: { tab: TabId; onTab: (id: TabId) => void }) {
  return (
    <div role="tablist" aria-label="Editor sections" className="grid grid-cols-4 border-b border-border">
      {tabs.map((entry) => {
        const Icon = entry.icon;
        const active = entry.id === tab;
        return (
          <button
            key={entry.id}
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={entry.label}
            title={entry.label}
            onClick={() => onTab(entry.id)}
            className={cn("-mb-px flex h-12 items-center justify-center border-b-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring", active ? "border-primary text-foreground" : "border-transparent text-text-secondary hover:text-foreground")}
          >
            <Icon {...ICON} />
          </button>
        );
      })}
    </div>
  );
}

function ToolList({ tab, tool, onTool, iconsOnly = false }: { tab: TabId; tool: string; onTool: (id: string) => void; iconsOnly?: boolean }) {
  const label = tabs.find((entry) => entry.id === tab)?.label ?? "";
  return (
    <nav aria-label={`${label} tools`} className={iconsOnly ? "py-2" : "py-4"}>
      {!iconsOnly ? <p className="px-6 pb-2 text-[11px] uppercase tracking-[0.08em] text-text-secondary">{label}</p> : null}
      <ul>
        {toolsFor(tab).map((entry) => {
          const Icon = entry.icon;
          const active = entry.id === tool;
          return (
            <li key={entry.id}>
              <button
                type="button"
                aria-current={active ? "page" : undefined}
                aria-label={iconsOnly ? entry.label : undefined}
                title={iconsOnly ? entry.label : undefined}
                onClick={() => onTool(entry.id)}
                className={cn("flex h-14 w-full items-center gap-3 text-[15px] text-foreground hover:bg-background focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring", iconsOnly ? "justify-center" : "px-6", active && "bg-background")}
              >
                <Icon {...ICON} className={cn("size-5", active ? "text-foreground" : "text-text-secondary")} />
                {!iconsOnly ? entry.label : null}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function NavColumn({ tab, tool, onTab, onTool, collapsed, onCollapse }: { tab: TabId; tool: string; onTab: (id: TabId) => void; onTool: (id: string) => void; collapsed: boolean; onCollapse: () => void }) {
  const { state, names } = useBuild();
  const cover = findPhoto(state, state.cover.photoId);
  if (collapsed) {
    return (
      <aside aria-label="Editor tools" className="flex w-16 shrink-0 flex-col border-r border-border bg-panel">
        <div className="flex flex-col border-b border-border">
          {tabs.map((entry) => {
            const Icon = entry.icon;
            return (
              <IconButton key={entry.id} label={entry.label} pressed={entry.id === tab} onClick={() => onTab(entry.id)} className={cn("h-12 w-full rounded-none", entry.id === tab && "text-foreground")}>
                <Icon {...ICON} />
              </IconButton>
            );
          })}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto"><ToolList tab={tab} tool={tool} onTool={onTool} iconsOnly /></div>
        <IconButton label="Expand panel" onClick={onCollapse} className="m-3"><PanelLeftOpen {...ICON} /></IconButton>
      </aside>
    );
  }
  return (
    <aside aria-label="Editor tools" className="flex w-80 shrink-0 flex-col border-r border-border bg-panel">
      <div className="aspect-[4/3] w-full shrink-0 overflow-hidden bg-background">
        {cover ? <img src={cover.url} alt={`${names.join(" & ")} cover`} className="size-full object-cover" style={{ objectPosition: `${state.cover.focalX}% ${state.cover.focalY}%` }} /> : null}
      </div>
      <TabRow tab={tab} onTab={onTab} />
      <div className="min-h-0 flex-1 overflow-y-auto"><ToolList tab={tab} tool={tool} onTool={onTool} /></div>
      <IconButton label="Collapse panel" onClick={onCollapse} className="m-3"><PanelLeftClose {...ICON} /></IconButton>
    </aside>
  );
}

/* ---------------- Preview ---------------- */

function AlbumPreview({ focus, device, className }: { focus: PreviewFocus; device: "desktop" | "mobile"; className?: string }) {
  const { state, names, draft, events, set } = useBuild();
  const scrollRef = useRef<HTMLDivElement>(null);
  const fadeRef = useRef<HTMLDivElement>(null);
  const { focalMode } = useEditorUi();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    fadeRef.current?.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
  }, [state]);

  useLayoutEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    const target = focus === "full" || focus === "cover" ? null : root.querySelector<HTMLElement>(`[data-section="${focus}"]`);
    const top = target ? target.offsetTop - 8 : 0;
    root.scrollTo({ top, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [focus, device]);

  return (
    <div
      ref={scrollRef}
      role="region"
      aria-label="Album preview"
      tabIndex={0}
      className={cn("h-full overflow-y-auto bg-panel shadow-[0_2px_24px_color-mix(in_oklab,var(--foreground)_6%,transparent)]", className)}
    >
      <div ref={fadeRef}>
        <AlbumRender
          state={state}
          names={names}
          date={draft.date}
          events={events}
          narrow={device === "mobile"}
          only={focus === "cover" ? "cover" : undefined}
          onCoverClick={focalMode ? (x, y) => set((s) => ({ ...s, cover: { ...s.cover, focalX: x, focalY: y } })) : undefined}
        />
      </div>
    </div>
  );
}

function Canvas({ focus, onFullscreen }: { focus: PreviewFocus; onFullscreen: () => void }) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  return (
    <main className="relative flex min-w-0 flex-1 flex-col bg-background p-10 pb-4">
      <IconButton label="Full screen" onClick={onFullscreen} className="absolute right-3 top-3"><Expand {...ICON} /></IconButton>
      <div className="flex min-h-0 flex-1 justify-center">
        <AlbumPreview focus={focus} device={device} className={cn(device === "desktop" ? "w-full max-w-[1100px]" : "w-[390px] max-w-full rounded-[28px]", focus === "cover" && "h-fit max-h-full self-start")} />
      </div>
      <div className="flex shrink-0 justify-center gap-1 pt-3" role="group" aria-label="Preview device">
        <IconButton label="Desktop" pressed={device === "desktop"} onClick={() => setDevice("desktop")} className={device === "desktop" ? "text-foreground" : undefined}><Monitor {...ICON} /></IconButton>
        <IconButton label="Mobile" pressed={device === "mobile"} onClick={() => setDevice("mobile")} className={device === "mobile" ? "text-foreground" : undefined}><Smartphone {...ICON} /></IconButton>
      </div>
    </main>
  );
}

function ToolPage({ tool }: { tool: ToolDef }) {
  const Component = tool.Component;
  return (
    <main className="min-w-0 flex-1 overflow-y-auto bg-background p-10">
      <div className="mx-auto max-w-[720px] rounded-lg border border-border bg-panel p-6">
        <h2 className="mb-6 text-lg font-medium text-foreground">{tool.label}</h2>
        <Component />
      </div>
    </main>
  );
}

function FullScreenPreview({ onClose }: { onClose: () => void }) {
  const { state, names, draft, events } = useBuild();
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label="Full screen preview" className="dark fixed inset-0 z-[60] overflow-y-auto bg-preview-canvas">
      <button ref={closeRef} type="button" aria-label="Close full screen" onClick={onClose} className="fixed right-4 top-4 z-10 flex size-11 items-center justify-center rounded-full bg-panel text-foreground focus-visible:outline-2 focus-visible:outline-ring">
        <X {...ICON} />
      </button>
      <div className="mx-auto max-w-[1100px]">
        <AlbumRender state={state} names={names} date={draft.date} events={events} narrow={window.innerWidth < 640} />
      </div>
    </div>
  );
}

/* ---------------- Workspace ---------------- */

export function BuildWorkspace({ onContinue, onBack }: { onContinue: () => void; onBack: () => void }) {
  const width = useWidth();
  const phone = width < 768;
  const [tab, setTab] = useState<TabId>("design");
  const [toolId, setToolId] = useState("templates");
  const [collapsed, setCollapsed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [focalMode, setFocalMode] = useState(false);
  const [sheet, setSheet] = useState<"closed" | "list" | "tool">("closed");
  const tool = findTool(toolId);
  const design = tool.tab === "design";
  const navCollapsed = collapsed || width < 1180;

  useEffect(() => {
    const html = document.documentElement;
    const previous = html.style.overflow;
    html.style.overflow = "hidden";
    return () => { html.style.overflow = previous; };
  }, []);

  const pickTab = (id: TabId) => {
    setTab(id);
    const firstTool = toolsFor(id)[0];
    if (firstTool) setToolId(firstTool.id);
    setFocalMode(false);
  };
  const pickTool = (id: string) => { setToolId(id); setFocalMode(false); };
  const Options = tool.Component;

  return (
    <EditorUiContext.Provider value={{ focalMode, setFocalMode }}>
      <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-panel font-sans text-foreground">
        <TopBar onBack={onBack} onContinue={onContinue} onPreview={() => setFullscreen(true)} compact={phone} />
        {phone ? (
          <>
            <div className="relative min-h-0 flex-1 bg-background p-3">
              <AlbumPreview focus={tool.focus} device="mobile" className="mx-auto w-full max-w-[420px]" />
              <IconButton label="Full screen" onClick={() => setFullscreen(true)} className="absolute right-4 top-4 bg-panel"><Expand {...ICON} /></IconButton>
            </div>
            {sheet !== "closed" ? (
              <div className="absolute inset-x-0 bottom-14 z-10 flex max-h-[65dvh] flex-col rounded-t-xl border-t border-border bg-panel">
                <div className="flex h-12 shrink-0 items-center gap-1 border-b border-border px-2">
                  {sheet === "tool" ? <IconButton label="All tools" onClick={() => setSheet("list")}><ChevronLeft {...ICON} /></IconButton> : null}
                  <p className="flex-1 px-2 text-sm font-medium">{sheet === "tool" ? tool.label : tabs.find((entry) => entry.id === tab)?.label}</p>
                  <IconButton label="Close" onClick={() => setSheet("closed")}><X {...ICON} /></IconButton>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto">
                  {sheet === "list" ? (
                    <ul className="py-2">
                      {toolsFor(tab).map((entry) => {
                        const Icon = entry.icon;
                        return (
                          <li key={entry.id}>
                            <button type="button" onClick={() => { pickTool(entry.id); setSheet("tool"); }} className="flex h-14 w-full items-center gap-3 px-6 text-[15px]">
                              <Icon {...ICON} className="size-5 text-text-secondary" /> <span className="flex-1 text-left">{entry.label}</span> <ChevronRight {...ICON} className="size-4 text-text-muted" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : <div className="p-6"><Options /></div>}
                </div>
              </div>
            ) : null}
            <nav aria-label="Editor sections" className="grid h-14 shrink-0 grid-cols-4 border-t border-border bg-panel">
              {tabs.map((entry) => {
                const Icon = entry.icon;
                const active = entry.id === tab && sheet !== "closed";
                return (
                  <button key={entry.id} type="button" aria-label={entry.label} aria-pressed={active} onClick={() => { setTab(entry.id); setSheet("list"); }} className={cn("flex items-center justify-center border-t-2", active ? "border-primary text-foreground" : "border-transparent text-text-secondary")}>
                    <Icon {...ICON} />
                  </button>
                );
              })}
            </nav>
          </>
        ) : (
          <div className="flex min-h-0 flex-1">
            <NavColumn tab={tab} tool={tool.id} onTab={pickTab} onTool={pickTool} collapsed={navCollapsed} onCollapse={() => setCollapsed((value) => !value)} />
            {design ? (
              <>
                <section aria-label={`${tool.label} options`} className="w-[400px] shrink-0 overflow-y-auto border-r border-border bg-panel p-6">
                  <Options key={tool.id} />
                </section>
                <Canvas focus={tool.focus} onFullscreen={() => setFullscreen(true)} />
              </>
            ) : (
              <ToolPage tool={tool} />
            )}
          </div>
        )}
        <ToastBar />
        {fullscreen ? <FullScreenPreview onClose={() => setFullscreen(false)} /> : null}
      </div>
    </EditorUiContext.Provider>
  );
}
