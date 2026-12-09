/**
 * Website editor (simple mode): the saved website in the shared SiteRenderer, with a Content
 * panel and a Sections panel. Edits autosave after 1.5 s, with undo/redo.
 * A new website first shows the one-time "Choose your colours" sheet; the same tiles stay in Colours.
 * Photos, Professional Customisation and Publish are later phases and are not shown.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Loader2, PencilLine, Redo2, Undo2 } from "lucide-react";
import { toast } from "sonner";

import { IconBtn } from "@/components/invitation/StudioChrome";
import { Drawer as Sheet, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { Switch } from "@/components/ui/switch";
import { Btn, inputStyles, Skeleton, textareaStyles } from "@/components/workspace/kit";
import { repos } from "@/lib/repos";
import type { WebsiteConfig } from "@/lib/site/config";
import { sampleSiteContent } from "@/lib/site/sample-content";
import {
  amend, commit, contentFields, historyOf, lockedSections, redo, sameConfig, sectionLabel, templateNameOf, tidyWebsiteName,
  toggleSection, undo, WEBSITE_NAME_MAX, withContent, type History, type Website,
} from "@/lib/site/websites";
import { cn } from "@/lib/utils";

import { originalColours, needsColourStep, finishColourStep, type SiteColours } from "@/lib/site/themes";

import { ColourStep, ColourTiles } from "./ColourChoices";
import { SiteRenderer } from "./render/SiteRender";
import { DeviceFrame, SiteDeviceToggle, type SiteDevice } from "./SitePreview";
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

const groups: { title: string; keys: string[] }[] = [
  { title: "Studio", keys: ["studio", "photographer", "location"] },
  { title: "Opening", keys: ["hero.heading", "hero.subtitle", "hero.button", "intro"] },
  { title: "About", keys: ["bio"] },
  { title: "Contact and social", keys: ["email", "phone", "whatsapp", "address", "instagram"] },
];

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
  const [device, setDevice] = useState<SiteDevice>("desktop");
  const [sheet, setSheet] = useState(false);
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
    ? <button type="button" onClick={() => void flush()} className="text-xs text-destructive underline-offset-2 hover:underline">Couldn't save. Retry</button>
    : <span className="inline-flex items-center gap-1 text-xs text-text-secondary">{state === "saved" ? <><Check aria-hidden="true" className="size-3.5" />Saved</> : <><Loader2 aria-hidden="true" className="size-3.5 animate-spin" />Saving…</>}</span>;

  const wide = useWide();
  const panel = <EditorPanel config={config} original={original} onChange={change} onJump={(id) => { setSheet(false); jumpTo(id); }} />;

  return (
    <EditorFrame>
      <header className="grid h-14 shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border bg-panel px-2 sm:px-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <div className="flex min-w-0 items-center gap-1.5">
          <IconBtn label="Back to My websites" onClick={() => void back()}><ArrowLeft className="size-5" strokeWidth={1.5} aria-hidden="true" /></IconBtn>
          {renaming ? (
            <form onSubmit={(e) => { e.preventDefault(); void saveName(); }} className="min-w-0">
              <label htmlFor="editor-name" className="sr-only">Website name</label>
              <input id="editor-name" autoFocus value={name} maxLength={WEBSITE_NAME_MAX} onChange={(e) => setName(e.target.value)} onBlur={() => void saveName()} onKeyDown={(e) => { if (e.key === "Escape") { setName(site.name); setRenaming(false); } }} className={cn(inputStyles, "h-9 w-[220px] max-w-full")} />
            </form>
          ) : (
            <button type="button" onClick={() => setRenaming(true)} aria-label={`Rename website, currently ${name}`} className="group inline-flex min-h-10 min-w-0 items-center gap-1.5 rounded-lg px-2 text-left hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring">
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
          <Btn variant="secondary" size="sm" onClick={() => void preview()}>Preview</Btn>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[340px_minmax(0,1fr)]">
        {wide ? <aside aria-label="Edit website" className="hidden min-h-0 overflow-y-auto border-r border-border bg-panel lg:block">{panel}</aside> : null}
        <section aria-label="Live website" className="flex min-h-0 flex-col p-3 pb-20 sm:p-5 lg:pb-5">
          <p className="mb-2 shrink-0 truncate text-xs text-text-secondary">{templateNameOf(site)} · Your changes appear here as you type</p>
          <div className="min-h-0 flex-1">
            <DeviceFrame frameKey={site.id} scrollerId="editor-preview" name={name} device={device} label={`${name} · private draft`}>
              <SiteRenderer config={config} />
            </DeviceFrame>
          </div>
        </section>
      </div>

      {/* Phones and tablets: preview fills the screen, editing opens from the bottom. */}
      <div className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-between gap-2 border-t border-border bg-panel px-3 py-2 lg:hidden">
        <span className="sm:hidden">{status}</span>
        <div className="md:hidden"><SiteDeviceToggle device={device} onChange={setDevice} /></div>
        <Btn className="min-h-12" onClick={() => setSheet(true)}>Edit content</Btn>
      </div>
      {colourStep ? <ColourStep config={config} original={original} onChange={(next, key) => change(key, next)} onContinue={() => endColourStep(true)} onSkip={() => endColourStep(false)} /> : null}
      <Sheet open={sheet && !wide} onOpenChange={setSheet}>
        <DrawerContent className="z-[80] max-h-[85vh]">
          <DrawerTitle className="px-4 pt-2 text-base font-medium">Edit website</DrawerTitle>
          <div className="min-h-0 overflow-y-auto pb-6">{wide ? null : panel}</div>
        </DrawerContent>
      </Sheet>
    </EditorFrame>
  );
}

function jumpTo(sectionId: string) {
  const root = document.getElementById("editor-preview");
  if (!root) return;
  const el = root.querySelector<HTMLElement>(`[data-section="${sectionId}"]`);
  if (sectionId === "hero" || !el) { root.scrollTo({ top: 0, behavior: "smooth" }); return; }
  el.scrollIntoView({ block: "start", behavior: "smooth" });
  el.animate([{ outline: "3px solid var(--home-bronze)", outlineOffset: "-3px" }, { outline: "3px solid transparent", outlineOffset: "-3px" }], { duration: 1400 });
}

function EditorPanel({ config, original, onChange, onJump }: { config: WebsiteConfig; original: SiteColours; onChange: (key: string, next: WebsiteConfig) => void; onJump: (sectionId: string) => void }) {
  const sample = useMemo(() => sampleSiteContent(), []);
  const [tab, setTab] = useState<"content" | "colours" | "sections">("content");
  const home = config.pages[0];
  const sections = config.sections.filter((s) => home?.sections.includes(s.id) ?? true);
  return (
    <div>
      <div role="tablist" aria-label="Editor panels" className="sticky top-0 z-[1] flex gap-1 border-b border-border bg-panel px-3 py-2">
        {([["content", "Content"], ["colours", "Colours"], ["sections", "Sections"]] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("min-h-10 flex-1 rounded-full px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring", tab === id ? "bg-home-bronze-soft font-medium text-home-ink" : "text-text-secondary hover:bg-selected")}>{label}</button>
        ))}
      </div>
      {tab === "content" ? (
        <div className="space-y-6 p-4">
          {groups.map((g) => (
            <fieldset key={g.title}>
              <legend className="mb-2 text-[11px] font-medium uppercase tracking-[0.14em] text-text-secondary">{g.title}</legend>
              <div className="space-y-3">
                {g.keys.map((key) => {
                  const f = contentFields.find((x) => x.key === key);
                  if (!f) return null;
                  const value = f.get(config.content);
                  const isSample = !!value && value === f.get(sample);
                  const id = `field-${key.replace(".", "-")}`;
                  const set = (v: string) => onChange(key, withContent(config, f.set(config.content, v)));
                  return (
                    <div key={key}>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <label htmlFor={id} className="text-[13px] text-foreground">{f.label}</label>
                        {isSample ? <span className="rounded-full bg-home-pill-draft px-2 py-0.5 text-[10px] text-home-pill-draft-ink">Sample content</span> : null}
                      </div>
                      {f.multiline
                        ? <textarea id={id} value={value} onChange={(e) => set(e.target.value)} rows={3} className={textareaStyles} />
                        : <input id={id} value={value} onChange={(e) => set(e.target.value)} className={cn(inputStyles, "min-h-12 sm:min-h-11")} />}
                    </div>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>
      ) : tab === "colours" ? (
        <div className="p-4">
          <ColourTiles config={config} original={original} onChange={(next, key) => onChange(key, next)} className="flex-wrap overflow-visible" />
        </div>
      ) : (
        <div className="p-4">
          {config.pages.length > 1 ? <p className="mb-3 text-xs text-text-secondary">Pages: {config.pages.map((p) => p.name).join(", ")}. Sections hidden here disappear from every page.</p> : <p className="mb-3 text-xs text-text-secondary">One page that scrolls through these sections.</p>}
          <ul className="divide-y divide-home-divider rounded-xl border border-home-line">
            {sections.map((s) => {
              const locked = lockedSections.has(s.id);
              const label = sectionLabel[s.type] ?? s.type;
              return (
                <li key={s.id} className="flex min-h-12 items-center justify-between gap-3 px-3">
                  <button type="button" onClick={() => onJump(s.id)} className={cn("min-h-11 flex-1 text-left text-sm focus-visible:outline-2 focus-visible:outline-ring", s.visible ? "text-foreground" : "text-text-muted")}>{label}</button>
                  {locked
                    ? <span className="text-xs text-text-muted">Always shown</span>
                    : <Switch checked={s.visible} onCheckedChange={(v) => onChange(`section-${s.id}`, toggleSection(config, s.id, v))} aria-label={`Show ${label}`} />}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
