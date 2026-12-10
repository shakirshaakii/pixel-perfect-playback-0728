/**
 * Website editor: the saved website in the shared SiteRenderer with an editor-only selection layer.
 * Click a section to select it (labelled action bar), edit it in the docked inspector (bottom sheet on
 * phones), and manage sections from the left rail. Edits autosave after 1.5 s, with undo/redo.
 * A new website first shows the one-time "Choose your colours" sheet; the same tiles stay in Colours.
 * Moving elements, in-place text, photo replacement and Publish are later steps and are not shown.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowLeft, ArrowUp, Brush, Check, Copy, EyeOff, Files, Loader2, Palette, PencilLine, Redo2, Rows3, Settings2, SlidersHorizontal, Trash2, Type, Undo2 } from "lucide-react";
import { toast } from "sonner";

import { IconBtn } from "@/components/invitation/StudioChrome";
import { Drawer as Sheet, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Btn, inputStyles, Skeleton } from "@/components/workspace/kit";
import { repos } from "@/lib/repos";
import type { WebsiteConfig } from "@/lib/site/config";
import type { SectionId } from "@/lib/site/dna";
import {
  addSection, amend, commit, deleteSection, duplicateSection, historyOf, lockedSections, moveSection, moveSectionTo, pageSectionsOf, redo, sameConfig,
  sectionLabel, tidyWebsiteName, toggleSection, undo, WEBSITE_NAME_MAX, type History, type Website,
} from "@/lib/site/websites";
import { cn } from "@/lib/utils";

import { originalColours, needsColourStep, finishColourStep, type SiteColours } from "@/lib/site/themes";

import { ColourStep, ColourTiles } from "./ColourChoices";
import { SiteRenderer } from "./render/SiteRender";
import { DeviceFrame, SiteDeviceToggle, type SiteDevice } from "./SitePreview";
import { AddSectionPicker } from "./editor/AddSectionPicker";
import { CanvasOverlay } from "./editor/CanvasOverlay";
import { firstFieldId, hasText, Inspector } from "./editor/Inspector";
import { SectionsPanel } from "./editor/SectionsPanel";
import { websiteQuery, websitesQuery } from "./website-data";

export const AUTOSAVE_MS = 1500;

/** Wide screens show the side panel; narrower ones the bottom sheet. Only one exists, so field ids stay unique. */
function useWide(): boolean {
  return useSyncExternalStore(
    (cb) => { const m = window.matchMedia("(min-width: 1024px)"); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => true,
  );
}
type SaveState = "saved" | "pending" | "saving" | "error";


function EditorFrame({ children }: { children: ReactNode }) {
  return <div className="fixed inset-0 z-50 flex flex-col bg-invite-canvas text-foreground">{children}</div>;
}

export function WebsiteEditor({ id }: { id: string }) {
  const q = useQuery(websiteQuery(id));
  if (q.isPending) {
    return (
      <EditorFrame>
        <div className="h-14 border-b border-border bg-panel" />
        <div className="grid flex-1 gap-4 p-4 lg:grid-cols-[340px_minmax(0,1fr)]" aria-busy="true" aria-label="Loading your website">
          <Skeleton className="hidden h-full rounded-xl lg:block" /><Skeleton className="h-full rounded-xl" />
        </div>
      </EditorFrame>
    );
  }
  if (q.isError || !q.data) {
    return (
      <EditorFrame>
        <div className="grid flex-1 place-items-center p-6 text-center">
          <div>
            <p className="font-display text-[28px]">{q.isError ? "Couldn't open this website" : "This website isn't available"}</p>
            <p className="mt-1 text-sm text-text-secondary">{q.isError ? "Check your connection and try again." : "It may have been deleted, or it belongs to another account."}</p>
            <div className="mt-5 flex justify-center gap-2">
              {q.isError ? <Btn onClick={() => void q.refetch()}>Retry</Btn> : null}
              <Link to="/website" search={{ view: "mine" }} className="inline-flex min-h-11 items-center rounded-full border border-border bg-panel px-5 text-sm">My websites</Link>
            </div>
          </div>
        </div>
      </EditorFrame>
    );
  }
  return <LoadedEditor key={q.data.id} site={q.data} />;
}

function LoadedEditor({ site }: { site: Website }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [history, setHistory] = useState<History<WebsiteConfig>>(() => historyOf(site.config));
  const [state, setState] = useState<SaveState>("saved");
  const [name, setName] = useState(site.name);
  const [renaming, setRenaming] = useState(false);
  const [device, setDevice] = useState<SiteDevice>(() => (typeof window !== "undefined" && window.innerWidth < 768 ? "mobile" : "desktop"));
  const [colourStep, setColourStep] = useState(() => needsColourStep(site.config));
  const original = useMemo<SiteColours>(() => originalColours(site.templateId, site.config.theme.colours), [site.templateId, site.config.theme.colours]);
  const saved = useRef(site.config);
  const stamp = useRef(site.updatedAt);
  const latest = useRef(history.present);
  const lastField = useRef<string | null>(null);
  const inflight = useRef<Promise<void> | null>(null);
  latest.current = history.present;
  const config = history.present;

  const save = useCallback(async () => {
    const cfg = latest.current;
    if (sameConfig(cfg, saved.current)) { setState("saved"); return; }
    setState("saving");
    try {
      const row = await repos.websites.update(site.id, { config: cfg });
      saved.current = cfg;
      stamp.current = row.updatedAt;
      qc.setQueryData(websiteQuery(site.id).queryKey, row);
      void qc.invalidateQueries({ queryKey: websitesQuery.queryKey, exact: true });
      setState(sameConfig(latest.current, cfg) ? "saved" : "pending");
    } catch {
      setState("error");
    }
  }, [qc, site.id]);

  const flush = useCallback(async () => {
    if (inflight.current) await inflight.current;
    if (!sameConfig(latest.current, saved.current)) {
      inflight.current = save();
      await inflight.current;
      inflight.current = null;
    }
  }, [save]);

  // Debounced autosave.
  useEffect(() => {
    if (sameConfig(config, saved.current)) {
      // Undo back to what is already saved: nothing left to save.
      setState((s) => (s === "pending" ? "saved" : s));
      return;
    }
    setState((s) => (s === "saving" ? s : "pending"));
    const t = window.setTimeout(() => void flush(), AUTOSAVE_MS);
    return () => window.clearTimeout(t);
  }, [config, flush]);

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    const dirty = state !== "saved";
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [state]);

  // Changes made in another tab.
  useEffect(() => {
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      const row = await repos.websites.get(site.id).catch(() => null);
      if (!row || row.updatedAt === stamp.current) return;
      stamp.current = row.updatedAt;
      setName(row.name);
      if (sameConfig(latest.current, saved.current)) {
        saved.current = row.config;
        setHistory(historyOf(row.config));
        toast.info("Updated with changes made in another tab.");
      } else {
        toast.warning("This website was changed in another tab. Your edits here will replace those changes when saved.");
      }
    };
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [site.id]);

  const change = (key: string, next: WebsiteConfig) => {
    // Decide before the state update: typing in the same field is one undo step.
    const same = lastField.current === key;
    lastField.current = key;
    setHistory((h) => (same ? amend(h, next) : commit(h, next)));
  };
  /** Continue keeps the chosen colours, Skip returns to the template's own; neither shows the step again. */
  const endColourStep = (keep: boolean) => {
    lastField.current = null;
    setHistory((h) => {
      const done = finishColourStep(keep ? h.present : { ...h.present, theme: { ...h.present.theme, colours: { ...original } } });
      const { palette: _p, ...theme } = done.theme;
      const present = keep ? done : { ...done, theme };
      return { past: h.past.map(finishColourStep), present, future: [] };
    });
    setColourStep(false);
  };
  const doUndo = () => { lastField.current = null; setHistory(undo); };
  const doRedo = () => { lastField.current = null; setHistory(redo); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) { e.preventDefault(); doUndo(); }
      else if ((k === "z" && e.shiftKey) || k === "y") { e.preventDefault(); doRedo(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const saveName = async () => {
    setRenaming(false);
    const clean = tidyWebsiteName(name);
    if (!clean || clean === site.name) { setName(site.name); return; }
    try {
      const row = await repos.websites.update(site.id, { name: clean });
      stamp.current = row.updatedAt;
      setName(row.name);
      const merged: Website = { ...row, config: latest.current };
      qc.setQueryData(websiteQuery(site.id).queryKey, merged);
      void qc.invalidateQueries({ queryKey: websitesQuery.queryKey, exact: true });
    } catch {
      setName(site.name);
      toast.error("Couldn't rename. Try again.");
    }
  };

  const back = async () => {
    await flush();
    void navigate({ to: "/website", search: { view: "mine" } });
  };
  const preview = async () => {
    const win = window.open("", "_blank");
    await flush();
    const url = `/website/${site.id}/preview`;
    if (win) win.location.href = url; else window.location.href = url;
  };

  const status = state === "error"
    ? <button type="button" onClick={() => void flush()} className="text-xs text-destructive underline-offset-2 hover:underline">Couldn't save · Retry</button>
    : <span className={cn("inline-flex items-center gap-1 text-xs", state === "saved" ? "text-[#4F7A52]" : "text-text-secondary")}>{state === "saved" ? <><Check aria-hidden="true" className="size-3.5" />Saved just now</> : <><Loader2 aria-hidden="true" className="size-3.5 animate-spin" />Saving…</>}</span>;

  const wide = useWide();
  const phone = !useMinWidth(768);
  const [rail, setRail] = useState<RailId | null>(() => (typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches ? "sections" : null));
  const [pageId, setPageId] = useState(config.pages[0]?.id ?? "home");
  const [selected, setSelected] = useState<string | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const onPage = pageSectionsOf(config, pageId);
  const visibleIds = new Set(onPage.filter((s) => s.visible).map((s) => s.id));
  // A selection that disappears (hidden, deleted, undone) clears itself.
  const sel = selected && config.sections.some((s) => s.id === selected) ? selected : null;
  const selSection = sel ? config.sections.find((s) => s.id === sel) : undefined;
  const labelOf = useCallback((id: string) => sectionName(config, id), [config]);

  const step = (next: WebsiteConfig) => { lastField.current = null; setHistory((h) => commit(h, next)); };
  const select = useCallback((id: string | null, opts?: { scroll?: boolean; inspect?: boolean }) => {
    setSelected(id);
    if (!id) { setInspecting(false); return; }
    if (opts?.inspect) setInspecting(true);
    if (opts?.scroll) requestAnimationFrame(() => scrollToSection(id));
  }, []);
  const canvasSelect = useCallback((id: string | null) => { select(id); if (!id) setInspecting(false); else if (wide) setInspecting(true); }, [select, wide]);

  const act = {
    edit: (id: string) => { setInspecting(true); if (!wide) requestAnimationFrame(() => scrollToSection(id)); },
    text: (id: string) => {
      setInspecting(true);
      const type = config.sections.find((s) => s.id === id)?.type ?? "";
      const fid = firstFieldId(type);
      if (fid) window.setTimeout(() => document.getElementById(fid)?.focus(), 120);
    },
    move: (id: string, dir: -1 | 1) => { step(moveSection(config, pageId, id, dir)); requestAnimationFrame(() => scrollToSection(id)); },
    moveTo: (id: string, to: number) => step(moveSectionTo(config, pageId, id, to)),
    duplicate: (id: string) => {
      const r = duplicateSection(config, id);
      if (!r.id) return;
      step(r.config);
      select(r.id, { scroll: true });
      toast.success(`${labelOf(id)} duplicated`);
    },
    hide: (id: string, visible: boolean) => {
      step(toggleSection(config, id, visible));
      if (!visible) {
        if (sel === id) select(null);
        toast(`${labelOf(id)} hidden`, { action: { label: "Undo", onClick: () => doUndo() } });
      }
    },
    remove: (id: string) => {
      const name = labelOf(id);
      step(deleteSection(config, id));
      select(null);
      setConfirmDelete(null);
      toast(`${name} deleted`, { action: { label: "Undo", onClick: () => doUndo() } });
    },
    add: (afterId: string, type: SectionId) => {
      const r = addSection(config, pageId, type, afterId);
      setAdding(null);
      if (!r.id) return;
      step(r.config);
      select(r.id, { scroll: true, inspect: wide });
    },
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || adding || confirmDelete) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) { t.blur(); return; }
      select(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [adding, confirmDelete, select]);

  const locked = sel ? lockedSections.has(sel) : true;
  const movable = onPage.filter((s) => !lockedSections.has(s.id));
  const mi = sel ? movable.findIndex((m) => m.id === sel) : -1;
  const actions = sel && selSection ? [
    { key: "edit", label: "Edit", icon: SlidersHorizontal, run: () => act.edit(sel) },
    ...(hasText(selSection.type) ? [{ key: "text", label: "Text", icon: Type, run: () => act.text(sel) }] : []),
    ...(locked ? [] : [
      { key: "up", label: "Move up", icon: ArrowUp, run: () => act.move(sel, -1), disabled: mi <= 0 },
      { key: "down", label: "Move down", icon: ArrowDown, run: () => act.move(sel, 1), disabled: mi >= movable.length - 1 },
      { key: "duplicate", label: "Duplicate", icon: Copy, run: () => act.duplicate(sel) },
      { key: "hide", label: "Hide", icon: EyeOff, run: () => act.hide(sel, false) },
      { key: "delete", label: "Delete", icon: Trash2, run: () => setConfirmDelete(sel), danger: true },
    ]),
  ] : [];
  const bar = actions.length && !phone ? (
    <div role="toolbar" aria-label={`${labelOf(sel ?? "")} actions`} className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1 rounded-2xl border border-[#E8E2D9] bg-white p-1 shadow-[0_8px_28px_rgba(43,38,34,0.16)]">
      {actions.map((a) => (
        <button key={a.key} type="button" onClick={a.run} disabled={a.disabled} className={cn("inline-flex h-11 items-center gap-1.5 rounded-xl px-2.5 text-[14px] font-medium hover:bg-[#F3EBDD] disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-ring", a.danger ? "text-[#B4533C]" : "text-[#2B2622]")}>
          <a.icon aria-hidden="true" className="size-4" strokeWidth={1.75} />{a.label}
        </button>
      ))}
    </div>
  ) : null;

  const sectionsPanel = (
    <SectionsPanel config={config} pageId={pageId} selected={sel} labelOf={labelOf}
      onSelect={(id) => { select(id, { scroll: true, inspect: wide }); if (!wide) setRail(null); }}
      onToggle={(id, v) => act.hide(id, v)} onMove={act.move} onMoveTo={act.moveTo} onDuplicate={act.duplicate}
      onDelete={(id) => setConfirmDelete(id)} onAdd={(after) => setAdding(after)} />
  );
  const railPanel = (id: RailId) => {
    if (id === "sections") return sectionsPanel;
    if (id === "brand") return <div className="p-4"><p className="mb-3 text-[11px] font-medium uppercase tracking-[0.14em] text-[#6E665F]">Colours</p><ColourTiles config={config} original={original} onChange={(next, key) => change(key, next)} className="flex-wrap overflow-visible" /></div>;
    if (id === "pages") {
      return (
        <ul className="space-y-1 p-3" aria-label="Pages">
          {config.pages.map((p) => (
            <li key={p.id}>
              <button type="button" aria-current={pageId === p.id ? "page" : undefined} onClick={() => { setPageId(p.id); select(null); if (!wide) setRail(null); }} className={cn("flex min-h-14 w-full items-center rounded-xl border px-3 text-left text-[15px] focus-visible:outline-2 focus-visible:outline-ring", pageId === p.id ? "border-[#B79A6B] bg-[#F3EBDD] font-medium" : "border-transparent hover:bg-[#F7F5F2]")}>{p.name}</button>
            </li>
          ))}
        </ul>
      );
    }
    return <div className="p-4"><p className="text-sm text-[#6E665F]">Coming soon.</p></div>;
  };

  const inspector = sel ? <Inspector key={sel} config={config} sectionId={sel} label={labelOf(sel)} onChange={change} onClose={() => select(null)} /> : null;

  return (
    <EditorFrame>
      <header className="grid h-16 shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-[#E8E2D9] bg-[#FBFAF8] px-2 sm:px-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <div className="flex min-w-0 items-center gap-1.5">
          <IconBtn label="Back to My websites" onClick={() => void back()}><ArrowLeft className="size-5" strokeWidth={1.5} aria-hidden="true" /></IconBtn>
          {renaming ? (
            <form onSubmit={(e) => { e.preventDefault(); void saveName(); }} className="min-w-0">
              <label htmlFor="editor-name" className="sr-only">Website name</label>
              <input id="editor-name" autoFocus value={name} maxLength={WEBSITE_NAME_MAX} onChange={(e) => setName(e.target.value)} onBlur={() => void saveName()} onKeyDown={(e) => { if (e.key === "Escape") { setName(site.name); setRenaming(false); } }} className={cn(inputStyles, "h-9 w-[220px] max-w-full")} />
            </form>
          ) : (
            <button type="button" onClick={() => setRenaming(true)} aria-label={`Rename website, currently ${name}`} className="group inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-lg px-2 text-left hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring">
              <span className="truncate text-[15px] font-medium">{name}</span>
              <PencilLine aria-hidden="true" className="size-3.5 shrink-0 text-text-muted" />
            </button>
          )}
          <span className="hidden shrink-0 sm:inline" aria-live="polite">{status}</span>
        </div>
        <div className="hidden md:block"><SiteDeviceToggle device={device} onChange={setDevice} /></div>
        <div className="flex items-center justify-end gap-1">
          <IconBtn label="Undo" onClick={doUndo} disabled={!history.past.length}><Undo2 className="size-5" strokeWidth={1.5} aria-hidden="true" /></IconBtn>
          <IconBtn label="Redo" onClick={doRedo} disabled={!history.future.length}><Redo2 className="size-5" strokeWidth={1.5} aria-hidden="true" /></IconBtn>
          <Btn variant="secondary" size="sm" className="min-h-11" onClick={() => void preview()}>Preview</Btn>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Left icon rail and its panel (tablet and desktop). */}
        {!phone ? (
          <nav aria-label="Editor tools" className="flex w-[88px] shrink-0 flex-col gap-1 border-r border-[#E8E2D9] bg-[#FBFAF8] p-2">
            {railItems.map((r) => (
              <button key={r.id} type="button" aria-pressed={rail === r.id} onClick={() => setRail((x) => (x === r.id ? null : r.id))} className={cn("flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl px-1 text-center text-[11px] leading-tight focus-visible:outline-2 focus-visible:outline-ring", rail === r.id ? "bg-[#F3EBDD] font-medium text-[#2B2622]" : "text-[#6E665F] hover:bg-[#F7F5F2]")}>
                <r.icon aria-hidden="true" className="size-5" strokeWidth={1.5} />{r.label}
              </button>
            ))}
          </nav>
        ) : null}
        {!phone && rail ? (
          <aside aria-label={railItems.find((r) => r.id === rail)?.label} className={cn("min-h-0 w-[320px] shrink-0 overflow-y-auto border-r border-[#E8E2D9] bg-white", !wide && "absolute bottom-0 left-[88px] top-16 z-20 shadow-[8px_0_24px_rgba(43,38,34,0.12)]")}>
            <h2 className="px-4 pb-1 pt-4 font-display text-[22px] text-[#2B2622]">{railItems.find((r) => r.id === rail)?.label}</h2>
            {railPanel(rail)}
          </aside>
        ) : null}

        <section aria-label="Live website" className={cn("flex min-h-0 min-w-0 flex-1 flex-col bg-[#F7F5F2] p-3 sm:p-5", phone && (sel ? "pb-40" : "pb-24"))}>
          {phone ? <div className="mb-2 flex shrink-0 items-center justify-between gap-2"><span aria-live="polite">{status}</span><SiteDeviceToggle device={device} onChange={setDevice} /></div> : null}
          <div className="min-h-0 flex-1">
            <DeviceFrame bare frameKey={site.id} scrollerId="editor-preview" name={name} device={device} label={`${name} · private draft`}
              overlay={<CanvasOverlay selected={sel && visibleIds.has(sel) ? sel : null} onSelect={canvasSelect} labelOf={labelOf} bar={bar} onAdd={(after) => setAdding(after)} revision={`${device}|${pageId}|${JSON.stringify(config.sections)}|${JSON.stringify(config.content)}|${JSON.stringify(config.theme)}`} />}>
              <SiteRenderer config={config} page={pageId} onPageChange={setPageId} />
            </DeviceFrame>
          </div>
        </section>

        {/* Docked inspector: pushes the canvas narrower so it never covers the selected section. */}
        {wide && inspecting && inspector ? <aside aria-label="Section settings" className="min-h-0 w-[340px] shrink-0 border-l border-[#E8E2D9] bg-white">{inspector}</aside> : null}
      </div>

      {/* Phones: labelled action row for the selection, above the tool tabs. */}
      {phone ? (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-[#E8E2D9] bg-white">
          {sel && actions.length ? (
            <div role="toolbar" aria-label={`${labelOf(sel)} actions`} className="flex gap-1 overflow-x-auto border-b border-[#E8E2D9] px-2 py-1.5 [scrollbar-width:none]">
              {actions.map((a) => (
                <button key={a.key} type="button" onClick={a.run} disabled={a.disabled} className={cn("flex min-h-12 min-w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-[12px] disabled:opacity-35", a.danger ? "text-[#B4533C]" : "text-[#2B2622]")}>
                  <a.icon aria-hidden="true" className="size-4" strokeWidth={1.75} />{a.label}
                </button>
              ))}
            </div>
          ) : null}
          <nav aria-label="Editor tools" className="grid grid-cols-5">
            {railItems.map((r) => (
              <button key={r.id} type="button" aria-pressed={rail === r.id} onClick={() => setRail((x) => (x === r.id ? null : r.id))} className={cn("flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px]", rail === r.id ? "bg-[#F3EBDD] font-medium text-[#2B2622]" : "text-[#6E665F]")}>
                <r.icon aria-hidden="true" className="size-5" strokeWidth={1.5} />{r.short}
              </button>
            ))}
          </nav>
        </div>
      ) : null}

      {colourStep ? <ColourStep config={config} original={original} onChange={(next, key) => change(key, next)} onContinue={() => endColourStep(true)} onSkip={() => endColourStep(false)} /> : null}
      {/* Phones: tool panels and the inspector open as bottom sheets; the canvas scrolls the selection above them. */}
      <Sheet open={phone && !!rail} onOpenChange={(o) => { if (!o) setRail(null); }}>
        <DrawerContent className="z-[80] max-h-[70vh]">
          <DrawerTitle className="px-4 pt-2 font-display text-[22px] font-normal">{railItems.find((r) => r.id === rail)?.label}</DrawerTitle>
          <div className="min-h-0 overflow-y-auto pb-6">{phone && rail ? railPanel(rail) : null}</div>
        </DrawerContent>
      </Sheet>
      <Sheet open={!wide && inspecting && !!sel} onOpenChange={(o) => { if (!o) setInspecting(false); }} modal={false}>
        <DrawerContent className="z-[80] h-[50vh] max-h-[50vh]">
          <DrawerTitle className="sr-only">Section settings</DrawerTitle>
          {!wide ? inspector : null}
        </DrawerContent>
      </Sheet>
      <AddSectionPicker open={!!adding} onOpenChange={(o) => { if (!o) setAdding(null); }} onPick={(t) => adding && act.add(adding, t)} />
      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => { if (!o) setConfirmDelete(null); }}>
        <AlertDialogContent className="z-[90]">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {confirmDelete ? labelOf(confirmDelete) : "section"}?</AlertDialogTitle>
            <AlertDialogDescription>You can undo this straight after.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction className="min-h-11 bg-[#B4533C] text-white hover:bg-[#9E4733]" onClick={() => confirmDelete && act.remove(confirmDelete)}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </EditorFrame>
  );
}

type RailId = "brand" | "pages" | "sections" | "design" | "settings";
const railItems: { id: RailId; label: string; short: string; icon: typeof Palette }[] = [
  { id: "brand", label: "Brand Style", short: "Brand", icon: Palette },
  { id: "pages", label: "Pages", short: "Pages", icon: Files },
  { id: "sections", label: "Sections", short: "Sections", icon: Rows3 },
  { id: "design", label: "Advanced Design", short: "Design", icon: Brush },
  { id: "settings", label: "Website Settings", short: "Settings", icon: Settings2 },
];

function useMinWidth(px: number): boolean {
  return useSyncExternalStore(
    (cb) => { const m = window.matchMedia(`(min-width: ${px}px)`); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => window.matchMedia(`(min-width: ${px}px)`).matches,
    () => true,
  );
}

/** "About", or "About 2" when a page has more than one of the same kind. */
function sectionName(config: WebsiteConfig, id: string): string {
  const s = config.sections.find((x) => x.id === id);
  if (!s) return id === "page-top" ? "Page top" : id;
  const base = sectionLabel[s.type] ?? s.type;
  const same = config.sections.filter((x) => x.type === s.type);
  const n = same.findIndex((x) => x.id === id);
  return same.length > 1 && n > 0 ? `${base} ${n + 1}` : base;
}

function scrollToSection(sectionId: string, again = true) {
  const root = document.getElementById("editor-preview");
  const el = root?.querySelector<HTMLElement>(`[data-site-section="${CSS.escape(sectionId)}"]`);
  if (!root || !el) return;
  const top = el.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - 12;
  root.scrollTo({ top: Math.max(0, top), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  // Panels opening or the layout settling can interrupt a smooth scroll; check once more.
  if (again) window.setTimeout(() => scrollToSection(sectionId, false), 450);
}
