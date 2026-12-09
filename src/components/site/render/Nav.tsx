/** The eight navigation variants. Navigation is scoped to the current renderer, including scaled previews. */
import { Menu } from "lucide-react";

import { cn } from "@/lib/utils";

import { Logo, useSite } from "./context";

function Links({ items, className, light, numbered }: { items: string[]; className?: string; light?: boolean; numbered?: boolean }) {
  const { navigate, navigation, pageId } = useSite();
  return (
    <ul className={cn("site-label flex items-center gap-7 text-[12px] uppercase tracking-[0.2em]", className)} style={light ? { color: "#fff" } : undefined}>
      {items.map((item, i) => (
        <li key={item} className="whitespace-nowrap">
          {numbered ? <span className="mr-1.5" style={{ color: "var(--s-accent)" }}>{String(i + 1).padStart(2, "0")}</span> : null}
          <a href={`#${navigation.find((n) => n.label === item)?.pageId ?? "home"}`} aria-current={navigation.find((n) => n.label === item)?.pageId === pageId ? "page" : undefined} onClick={(e) => { e.preventDefault(); navigate(item); e.currentTarget.closest("details")?.removeAttribute("open"); }} className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">{item}</a>
        </li>
      ))}
    </ul>
  );
}

function Burger({ light, label = true }: { light?: boolean; label?: boolean }) {
  const { template } = useSite();
  return (
    <details className="relative z-20">
      <summary aria-label="Open site menu" className="site-label flex cursor-pointer list-none items-center gap-2 text-[12px] uppercase" style={{ color: light ? "var(--panel)" : "var(--s-ink)" }}>
        {label ? <span className="hidden @3xl:inline">Menu</span> : null}<Menu aria-hidden="true" className="size-5" strokeWidth={1.4} />
      </summary>
      <div className="absolute right-0 top-8 min-w-52 border p-6" style={{ background: "var(--s-bg)", color: "var(--s-ink)", borderColor: "var(--s-soft)" }}><Links items={template.pages} className="flex-col items-start gap-5" /></div>
    </details>
  );
}

const desk = "hidden @5xl:flex";
const mob = "@5xl:hidden";

export function SiteNav() {
  const { template, pageId } = useSite();
  const pages = template.pages;
  const line = { borderColor: "color-mix(in oklab, var(--s-ink) 12%, transparent)" };

  switch (template.dna.nav) {
    case "classic":
      return (
        <nav aria-label="Site" className="flex h-20 items-center justify-between border-b px-6 @3xl:px-12" style={line}>
          <Logo />
          <Links items={pages} className={desk} />
          <span className={mob}><Burger /></span>
        </nav>
      );
    case "centered": {
      const half = Math.ceil(pages.length / 2);
      return (
        <nav aria-label="Site" className="grid h-24 grid-cols-[1fr_auto_1fr] items-center px-6 @3xl:px-12">
          <Links items={pages.slice(0, half)} className={cn(desk, "justify-start")} />
          <span className={cn(mob, "justify-self-start")} aria-hidden="true" />
          <Logo className="text-[26px] @3xl:text-[30px]" />
          <Links items={pages.slice(half)} className={cn(desk, "justify-end")} />
          <span className={cn(mob, "justify-self-end")}><Burger label={false} /></span>
        </nav>
      );
    }
    case "stacked":
      return (
        <nav aria-label="Site" className="px-6 pt-8 @3xl:px-12">
          <div className="flex items-center justify-between @5xl:justify-center">
            <Logo className="text-[26px] @5xl:text-[38px]" />
            <span className={mob}><Burger /></span>
          </div>
          <div className={cn(desk, "mt-6 justify-center border-y py-4")} style={line}><Links items={pages} /></div>
          <div className={cn(mob, "mt-6 border-b")} style={line} />
        </nav>
      );
    case "burger":
      return (
        <nav aria-label="Site" className="flex h-20 items-center justify-between px-6 @3xl:px-12">
          <Logo />
          <span className="flex items-center gap-8">
            <span className="site-label hidden text-[12px] uppercase tracking-[0.2em] @3xl:inline">Enquire</span>
            <Burger />
          </span>
        </nav>
      );
    case "sidebar":
      // Desktop sidebar is drawn by SiteRender's layout; this is the top bar below desktop width.
      return (
        <nav aria-label="Site" className="flex h-16 items-center justify-between border-b px-5 @5xl:hidden" style={line}>
          <Logo />
          <Burger />
        </nav>
      );
    case "overlay":
      if (pageId !== "home") return <nav aria-label="Site" className="flex h-24 items-center justify-between px-6 @3xl:px-12"><Logo /><Links items={pages} className={desk} /><span className={mob}><Burger /></span></nav>;
      return (
        <nav aria-label="Site" className="absolute inset-x-0 top-0 z-10 flex h-24 items-center justify-between px-6 @3xl:px-12">
          <Logo light />
          <Links items={pages} className={desk} light />
          <span className={mob}><Burger light /></span>
        </nav>
      );
    case "pill":
      return (
        <div className="px-4 pt-5 @3xl:px-8">
          <nav aria-label="Site" className="mx-auto flex h-14 max-w-[960px] items-center justify-between rounded-full border px-6" style={{ ...line, background: "var(--s-surface)" }}>
            <Logo className="text-[20px] @3xl:text-[22px]" />
            <Links items={pages} className={cn(desk, "gap-6")} />
            <span className={mob}><Burger label={false} /></span>
          </nav>
        </div>
      );
    case "anchor":
      return (
        <nav aria-label="Site" className="flex h-16 items-center justify-between border-b px-6 @3xl:px-10" style={line}>
          <Logo className="text-[20px] @3xl:text-[22px]" />
          <Links items={pages} className={cn(desk, "gap-6 text-[11px]")} numbered />
          <span className={mob}><Burger /></span>
        </nav>
      );
  }
}

/** Desktop side column for the sidebar navigation variant. */
export function SidebarColumn() {
  const { template, content } = useSite();
  return (
    <aside className="hidden border-r px-8 py-10 @5xl:flex @5xl:flex-col" style={{ borderColor: "color-mix(in oklab, var(--s-ink) 12%, transparent)" }}>
      <Logo className="whitespace-normal text-[28px] leading-[1.1]" />
      <Links items={template.pages} className="mt-14 flex-col items-start gap-5" />
      <div className="mt-auto space-y-2 pt-16 text-[12px]" style={{ color: "var(--s-soft)" }}>
        <p>{content.instagram}</p>
        <p>{content.email}</p>
      </div>
    </aside>
  );
}
