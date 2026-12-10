/**
 * Website entry (minimal luxury): one calm page of templates stacked by category with a sticky
 * category index, or the photographer's own websites. Clicking a template slides the full
 * preview in from the right; "Use template" creates exactly one website and opens the editor.
 */
import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ChevronLeft, ChevronRight, Loader2, Monitor, Smartphone, Tablet, X } from "lucide-react";

import { IconBtn } from "@/components/invitation/StudioChrome";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { siteCategories, templatesInCategory, type SiteCategory, type SiteTemplate } from "@/lib/site/catalogue";
import type { SiteContent } from "@/lib/site/sample-content";
import { cn } from "@/lib/utils";

import { MyWebsites } from "./MyWebsites";
import { SiteDevicePreview, SiteThumb, useSampleContent, type SiteDevice } from "./SitePreview";
import { useCreateWebsite, websitesQuery } from "./website-data";

const reduceMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const sectionId = (c: SiteCategory) => `templates-${c}`;

/** Renders the real thumbnail only once it nears the screen; a quiet skeleton until then. */
function LazyThumb({ template, content }: { template: SiteTemplate; content: SiteContent }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) setNear(true); }, { rootMargin: "600px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  return (
    <span ref={ref} className="absolute inset-0 block">
      {near ? (
        <span className="block size-full origin-center transition-transform duration-[400ms] ease-out group-hover:scale-[1.02] group-has-[:focus-visible]:scale-[1.02] motion-reduce:transition-none">
          <SiteThumb template={template} content={content} sections={2} className="size-full" />
        </span>
      ) : <span className="block size-full animate-pulse bg-home-line/50 motion-reduce:animate-none" aria-hidden="true" />}
    </span>
  );
}

function TemplateCard({ template, content, onOpen }: { template: SiteTemplate; content: SiteContent; onOpen: () => void }) {
  return (
    <li data-tour="template-card" className="group relative">
      <span className="pointer-events-none relative block aspect-[4/3] overflow-hidden rounded-[14px] bg-home-surface">
        <LazyThumb template={template} content={content} />
        <span aria-hidden="true" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-home-scrim-strong px-4 py-1.5 text-[13px] uppercase tracking-[0.14em] text-home-on-bronze opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100 motion-reduce:transition-none">
          Preview
        </span>
      </span>
      {/* The button's ::before covers the card; the thumbnail stays outside it because renders hold their own links. */}
      <button type="button" onClick={onOpen} aria-haspopup="dialog" aria-label={`Preview ${template.name}`} className="mt-4 block w-full truncate text-left font-display text-[18px] leading-tight text-home-ink outline-hidden before:absolute before:inset-0 before:rounded-[14px] focus-visible:before:outline-2 focus-visible:before:outline-offset-4 focus-visible:before:outline-home-bronze">
        {template.name}
      </button>
    </li>
  );
}

/** Text-only category index: smooth-scrolls to a category and follows the scroll. */
function CategoryIndex({ active, scrolled }: { active: SiteCategory; scrolled: boolean }) {
  const go = (c: SiteCategory) => document.getElementById(sectionId(c))?.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" });
  return (
    <div className={cn("sticky top-0 z-20 -mx-6 bg-home-sidebar px-6 transition-[border-color] duration-200 md:-mx-14 md:px-14", scrolled ? "border-b border-home-line" : "border-b border-transparent")}>
      <nav data-tour="website-index" aria-label="Template categories" className="mx-auto max-w-[1240px]">
        <ul className="-mx-1 flex gap-8 overflow-x-auto px-1 py-4 [scrollbar-width:none]">
          {siteCategories.map((c) => {
            const on = c.id === active;
            return (
              <li key={c.id} className="shrink-0">
                <a
                  href={`#${sectionId(c.id)}`}
                  onClick={(e) => { e.preventDefault(); go(c.id); }}
                  aria-current={on ? "true" : undefined}
                  className={cn("inline-block whitespace-nowrap border-b pb-1 text-[13px] uppercase tracking-[0.14em] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-home-bronze", on ? "border-home-ink text-home-ink" : "border-transparent text-home-ink-muted hover:text-home-ink")}
                >
                  {c.name}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

const devices: { id: SiteDevice; label: string; Icon: typeof Monitor }[] = [
  { id: "desktop", label: "Desktop", Icon: Monitor },
  { id: "tablet", label: "Tablet", Icon: Tablet },
  { id: "mobile", label: "Mobile", Icon: Smartphone },
];

export function DeviceIcons({ device, onChange }: { device: SiteDevice; onChange: (d: SiteDevice) => void }) {
  return (
    <div role="group" aria-label="Preview size" className="flex items-center gap-0.5">
      {devices.map(({ id, label, Icon }) => (
        <IconBtn key={id} label={`${label} preview`} pressed={device === id} onClick={() => onChange(id)} className="size-10 rounded-full">
          <Icon className={cn("size-[18px]", device === id ? "text-home-ink" : "text-home-ink-muted")} strokeWidth={1.4} aria-hidden="true" />
        </IconBtn>
      ))}
    </div>
  );
}

/** Full template preview sliding in from the right, with device sizes, ‹ › browsing and "Use template". */
function PreviewPanel({ list, index, onIndex, onClose, content }: { list: SiteTemplate[]; index: number | null; onIndex: (i: number) => void; onClose: () => void; content: SiteContent }) {
  const { profile } = useWorkspace();
  const { create, pending, error } = useCreateWebsite();
  const [device, setDevice] = useState<SiteDevice>("desktop");
  const template = index === null ? null : list[index] ?? null;
  const category = template ? siteCategories.find((c) => c.id === template.category)?.name : "";
  const arrow = "grid size-10 place-items-center rounded-full border border-home-line text-home-ink transition-colors hover:border-home-line-hover disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-home-bronze";
  return (
    <Dialog.Root open={!!template} onOpenChange={(o) => { if (!o && !pending) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-home-scrim duration-[280ms] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none" />
        {template ? (
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 right-0 z-[71] flex w-full flex-col bg-home-sidebar shadow-[var(--home-shadow-lift)] outline-hidden duration-[280ms] ease-out data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:animate-in data-[state=open]:slide-in-from-right motion-reduce:animate-none md:w-[min(920px,64vw)] md:min-w-[640px]"
          >
            <header className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-home-line px-5 py-3 md:px-8">
              <div className="min-w-0">
                <Dialog.Title className="truncate font-display text-[24px] leading-tight text-home-ink">{template.name}</Dialog.Title>
                <p className="text-[11px] uppercase tracking-[0.14em] text-home-ink-muted">{category}</p>
              </div>
              <div className="flex items-center gap-1">
                <span className="hidden sm:block"><DeviceIcons device={device} onChange={setDevice} /></span>
                <Dialog.Close asChild>
                  <button type="button" aria-label="Close preview" className="ml-1 grid size-10 place-items-center rounded-full text-home-ink hover:bg-home-nav-hover focus-visible:outline-2 focus-visible:outline-home-bronze"><X className="size-5" strokeWidth={1.4} aria-hidden="true" /></button>
                </Dialog.Close>
              </div>
            </header>
            <div className="min-h-0 flex-1 p-4 md:p-6">
              <SiteDevicePreview template={template} content={content} device={device} label={template.name} bare />
            </div>
            <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-home-line px-5 py-3 md:px-8">
              <div className="flex items-center gap-2">
                <button type="button" aria-label="Previous template" disabled={index === 0 || pending} onClick={() => index !== null && onIndex(index - 1)} className={arrow}><ChevronLeft className="size-4" strokeWidth={1.5} aria-hidden="true" /></button>
                <button type="button" aria-label="Next template" disabled={index === list.length - 1 || pending} onClick={() => index !== null && onIndex(index + 1)} className={arrow}><ChevronRight className="size-4" strokeWidth={1.5} aria-hidden="true" /></button>
              </div>
              <div className="flex min-w-0 items-center gap-3">
                {error ? <p role="alert" className="hidden min-w-0 truncate text-[13px] text-destructive sm:block">{error}</p> : null}
                <button
                  type="button"
                  onClick={() => void create(template, profile.name, content)}
                  disabled={pending}
                  aria-busy={pending}
                  className="inline-flex h-12 shrink-0 items-center gap-2 rounded-[14px] bg-home-bronze px-7 text-[15px] font-medium text-home-on-bronze transition-opacity hover:opacity-90 disabled:cursor-wait focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-bronze"
                >
                  {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
                  Use template
                </button>
              </div>
            </footer>
            {error ? <p role="alert" className="px-5 pb-3 text-[13px] text-destructive sm:hidden">{error}</p> : null}
          </Dialog.Content>
        ) : null}
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function TemplatesView({ content }: { content: SiteContent }) {
  const [active, setActive] = useState<SiteCategory>("business");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState<{ category: SiteCategory; index: number } | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);

  // Scroll-spy: the category whose section crosses the upper third of the screen is active.
  useEffect(() => {
    const els = siteCategories.map((c) => document.getElementById(sectionId(c.id))).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver((entries) => {
      const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      const id = hit?.target.getAttribute("data-category") as SiteCategory | null | undefined;
      if (id) setActive(id);
    }, { rootMargin: "-25% 0px -65% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setScrolled(!e?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const list = open ? templatesInCategory(open.category) : [];
  return (
    <>
      <div ref={sentinel} aria-hidden="true" />
      <CategoryIndex active={active} scrolled={scrolled} />
      <div className="mx-auto max-w-[1240px] pb-24">
        {siteCategories.map((c) => {
          const templates = templatesInCategory(c.id);
          if (!templates.length) return null;
          const few = templates.length <= 4;
          return (
            <section key={c.id} id={sectionId(c.id)} data-category={c.id} aria-labelledby={`${sectionId(c.id)}-title`} className="scroll-mt-16 pt-16 md:pt-24">
              <h2 id={`${sectionId(c.id)}-title`} className="flex items-baseline gap-3 font-display text-[32px] leading-none text-home-ink">
                {c.name}<span className="font-sans text-[12px] tabular-nums text-home-ink-muted" aria-label={`${templates.length} templates`}>{templates.length}</span>
              </h2>
              <ul className={cn("mt-8 grid grid-cols-1 gap-x-10 gap-y-14 sm:grid-cols-2", !few && "lg:grid-cols-3")}>
                {templates.map((t, i) => <TemplateCard key={t.id} template={t} content={content} onOpen={() => setOpen({ category: c.id, index: i })} />)}
              </ul>
            </section>
          );
        })}
      </div>
      <PreviewPanel list={list} index={open?.index ?? null} onIndex={(index) => setOpen((o) => (o ? { ...o, index } : o))} onClose={() => setOpen(null)} content={content} />
    </>
  );
}

export function WebsiteLibrary({ view, onView, onBack }: { view: "templates" | "mine"; onView: (v: "templates" | "mine") => void; onBack: () => void }) {
  const content = useSampleContent();
  const websites = useQuery(websitesQuery);
  const tab = (id: "templates" | "mine", label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={view === id}
      onClick={() => onView(id)}
      className={cn("border-b pb-1 text-[14px] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-home-bronze", view === id ? "border-home-bronze text-home-ink" : "border-transparent text-home-ink-muted hover:text-home-ink")}
    >
      {label}
    </button>
  );
  return (
    <div className="min-h-dvh bg-home-sidebar px-6 pt-10 text-home-ink md:px-14 md:pt-16">
      <header className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-6 gap-y-4 pb-6">
        <div className="flex min-w-0 items-center gap-2">
          <IconBtn label="Back to Home" onClick={onBack} className="-ml-2 size-10 rounded-full"><ArrowLeft className="size-[18px]" strokeWidth={1.4} aria-hidden="true" /></IconBtn>
          <h1 className="font-display text-[40px] leading-none">Website</h1>
        </div>
        <div data-tour="website-tabs" role="tablist" aria-label="Website views" className="flex items-center gap-6">
          {tab("templates", "Templates")}
          {tab("mine", "My websites")}
        </div>
      </header>
      {view === "templates"
        ? <TemplatesView content={content} />
        : <div className="mx-auto max-w-[1240px] pb-24 pt-10"><MyWebsites query={websites} onChooseTemplate={() => onView("templates")} /></div>}
    </div>
  );
}
