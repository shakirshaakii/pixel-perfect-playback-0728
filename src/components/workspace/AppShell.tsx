import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Bell, BookOpen, Bug, ChevronRight, CircleHelp, MessageCircle, MessageCircleQuestion, FlaskConical, Lightbulb, LifeBuoy, Loader2, Menu, PlayCircle, RotateCcw, Search, Sparkles } from "lucide-react";
import { directionOf } from "@/lib/i18n";
import { chatDestination, helpFor, HELP } from "@/lib/help.config";
import { resolveTheme } from "@/lib/preferences";

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { isEnabled } from "@/lib/features";
import { initialsOf, relativeTime } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";
import { repos } from "@/lib/repos";
import { switchBackend } from "@/lib/repos/backend-choice";

import { useBusiness } from "@/components/business/BusinessStore";
import { formatDay } from "@/lib/business/dates";

import { SidebarNav, navTitle } from "./AppSidebar";
import { CommandPalette } from "./CommandPalette";
import { Chip, demoBadgeStyles } from "./kit";
import { useWorkspace } from "./WorkspaceStore";
import { InstallButton } from "./PwaInstall";


const iconButton = "grid size-11 shrink-0 place-items-center rounded-full text-text-secondary transition-colors hover:bg-selected hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring";
const glassPopover = "ds-glass w-72 rounded-2xl border-border p-2 text-foreground";

export function SaveStatus() {
  const { saving, savedAt, now, mode } = useWorkspace();
  return (
    <span className="hidden items-center gap-2 text-[13px] text-text-secondary lg:flex" role="status" aria-live="polite" title={mode === "demo" ? "Demo data — saved in this browser" : undefined}>
      {saving ? <Loader2 aria-hidden="true" className="size-3.5 animate-spin motion-reduce:animate-none" /> : <span aria-hidden="true" className="size-2 rounded-full bg-status-ready" />}
      {saving ? "Saving…" : `Saved ${relativeTime(savedAt, Math.max(now, savedAt))}`}
    </span>
  );
}

/** Shown only while the app runs on demo repositories; a real backend reports mode "live" and it disappears. */
function DemoModeBadge() {
  const { mode, resetDemo } = useWorkspace();
  const [confirming, setConfirming] = useState(false);
  const [resetting, setResetting] = useState(false);
  if (mode !== "demo") return null;
  return (
    <Popover onOpenChange={(open) => !open && setConfirming(false)}>
      <PopoverTrigger className={cn(demoBadgeStyles, "hover:border-border-strong focus-visible:outline-2 focus-visible:outline-ring")}>
        <FlaskConical aria-hidden="true" className="size-3.5 text-accent-text" strokeWidth={1.7} />
        <span className="max-sm:sr-only">Demo mode</span>
      </PopoverTrigger>
      <PopoverContent align="start" className={cn(glassPopover, "w-80 p-4")}>
        <p className="text-sm font-medium text-foreground">You’re using demo data</p>
        <ul className="mt-2 grid gap-1.5 text-xs leading-relaxed text-text-secondary">
          <li>Projects, studio profile and settings are saved in this browser only.</li>
          <li>Uploads are simulated. Files never leave this device.</li>
          <li>The plan and AI credits on Analytics are samples, never saved.</li>
          <li>This badge disappears when you sign in to Lovable Cloud.</li>
        </ul>
        <div className="mt-4 border-t border-border pt-3">
          {confirming ? (
            <div className="grid gap-2">
              <p className="text-xs text-foreground">Delete everything saved in this browser and start again with sample data?</p>
              <div className="flex gap-2">
                <button type="button" disabled={resetting} onClick={() => { setResetting(true); void resetDemo(); }} className="inline-flex h-9 items-center rounded-full bg-destructive px-4 text-xs font-medium text-destructive-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60">
                  {resetting ? "Resetting…" : "Yes, reset"}
                </button>
                <button type="button" onClick={() => setConfirming(false)} className="inline-flex h-9 items-center rounded-full border border-border px-4 text-xs text-text-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">Cancel</button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="inline-flex h-9 items-center gap-2 rounded-full border border-border px-4 text-xs text-text-secondary hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
              <RotateCcw aria-hidden="true" className="size-3.5" strokeWidth={1.7} />
              Reset demo data
            </button>
          )}
          <button type="button" onClick={() => switchBackend("cloud")} className="mt-2 block text-xs text-text-secondary underline underline-offset-4 hover:text-foreground">Leave Demo mode and sign in</button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Header Help panel. Every item opens a real destination; unconfigured ones say "Coming soon". */
export function HelpMenu() {
  const row = "flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 text-sm";
  const live = cn(row, "text-foreground hover:bg-selected/60 focus-visible:outline-2 focus-visible:outline-ring");
  const chat = chatDestination(HELP.chatUrl);
  return (
    <Popover>
      <PopoverTrigger className={iconButton} aria-label="Help">
        <CircleHelp aria-hidden="true" className="size-5" strokeWidth={1.6} />
      </PopoverTrigger>
      <PopoverContent align="end" className={cn(glassPopover, "w-64")}>
        <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Help</p>
        {HELP.helpCentreUrl ? (
          <a href={HELP.helpCentreUrl} target="_blank" rel="noreferrer" className={live}><span className="flex items-center gap-3"><BookOpen aria-hidden="true" className="size-4" />Help Centre</span></a>
        ) : (
          <div className={cn(row, "text-text-secondary")}><span className="flex items-center gap-3"><BookOpen aria-hidden="true" className="size-4" />Help Centre</span><Chip tone="soon">Coming soon</Chip></div>
        )}
        <Link to="/tutorials" className={live}><span className="flex items-center gap-3"><PlayCircle aria-hidden="true" className="size-4" />Tutorials</span></Link>
        <Link to="/help" search={{ form: "support" }} className={live}><span className="flex items-center gap-3"><LifeBuoy aria-hidden="true" className="size-4" />Contact Support</span></Link>
        <Link to="/help" search={{ form: "question" }} className={live}><span className="flex items-center gap-3"><MessageCircleQuestion aria-hidden="true" className="size-4" />Ask a Question</span></Link>
        <Link to="/help" search={{ form: "problem" }} className={live}><span className="flex items-center gap-3"><Bug aria-hidden="true" className="size-4" />Report a Problem</span></Link>
        {chat.kind === "external" ? (
          <a href={chat.url} target="_blank" rel="noreferrer" className={live}><span className="flex items-center gap-3"><MessageCircle aria-hidden="true" className="size-4" />Chat</span></a>
        ) : (
          <Link to="/help" search={{ form: "support" }} className={live}><span className="flex items-center gap-3"><MessageCircle aria-hidden="true" className="size-4" />Chat</span></Link>
        )}
        <Link to="/help" hash="voice" className={live}><span className="flex items-center gap-3"><Lightbulb aria-hidden="true" className="size-4" />Dreamshooter Voice</span></Link>
      </PopoverContent>
    </Popover>
  );
}

/** The one contextual "?" for the current page, fed by helpContent in help.config.ts. */
export function PageHelp() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const entry = helpFor(path);
  if (!entry) return null;
  return (
    <Popover>
      <PopoverTrigger className="grid size-7 shrink-0 place-items-center rounded-full text-text-muted hover:bg-selected/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring" aria-label={`About ${entry.title}`}>
        <CircleHelp aria-hidden="true" className="size-4" strokeWidth={1.6} />
      </PopoverTrigger>
      <PopoverContent align="start" className={cn(glassPopover, "w-72 p-4")}>
        <p className="text-sm font-medium text-foreground">{entry.title}</p>
        <p className="mt-1 text-xs leading-5 text-text-secondary">{entry.body}</p>
        <Link to="/tutorials" className="mt-3 inline-flex text-xs text-accent-text hover:underline">Tutorials</Link>
      </PopoverContent>
    </Popover>
  );
}

function Notifications() {
  const { activity, now } = useWorkspace();
  const { due, dismissReminder } = useBusiness();
  const items = activity.slice(0, 5);
  return (
    <Popover>
      <PopoverTrigger className={cn(iconButton, "relative")} aria-label={due.length ? `Notifications, ${due.length} due` : "Notifications"}>
        <Bell aria-hidden="true" className="size-5" strokeWidth={1.6} />
        {due.length ? <span aria-hidden="true" className="absolute right-1.5 top-1.5 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-4 text-primary-foreground">{due.length}</span> : null}
      </PopoverTrigger>
      <PopoverContent align="end" className={cn(glassPopover, "w-80")}>
        {due.length ? (
          <>
            <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Due</p>
            <ul>
              {due.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-2 rounded-xl px-3 py-2">
                  <Link to="/business/calendar" search={{ view: "day", date: r.dueDate }} className="min-w-0">
                    <p className="truncate text-sm text-foreground">Shoot · {r.title}</p>
                    <p className="text-xs text-text-muted">{formatDay(r.dueDate, { weekday: "short", day: "numeric", month: "short" })}</p>
                  </Link>
                  <button type="button" onClick={() => dismissReminder(r.id)} className="min-h-9 shrink-0 rounded-full px-2 text-xs text-text-secondary hover:bg-selected hover:text-foreground">Done</button>
                </li>
              ))}
            </ul>
          </>
        ) : null}
        {!due.length && !items.length ? <p className="px-3 py-6 text-center text-sm text-text-secondary">Nothing new</p> : null}
        {items.length ? <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Notifications</p> : null}
        {items.length ? (
          <ul>
            {items.map((item) => (
              <li key={item.id} className="rounded-xl px-3 py-2.5">
                <p className="text-sm text-foreground">{item.text}</p>
                <p className="mt-0.5 text-xs text-text-muted">{relativeTime(item.at, now)}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

function AvatarMenu({ inSidebar, expanded }: { inSidebar?: boolean; expanded?: boolean }) {
  const { profile, mode } = useWorkspace();
  const item = "min-h-11 cursor-pointer rounded-xl px-3 text-sm focus:bg-selected";
  const initials = <span className="grid size-9 shrink-0 place-items-center rounded-full border border-border bg-panel text-xs font-semibold text-foreground">{initialsOf(profile.name)}</span>;
  return (
    <DropdownMenu>
      {inSidebar ? (
        <DropdownMenuTrigger className={cn("flex min-h-11 w-full min-w-0 items-center gap-2.5 rounded-xl px-1.5 text-left hover:bg-selected/60 focus-visible:outline-2 focus-visible:outline-ring", expanded ? "" : "max-xl:justify-center max-xl:px-0")} aria-label="Studio menu">
          {initials}
          <span className={cn("min-w-0", expanded ? "" : "max-xl:hidden")}>
            <span className="block truncate text-[13px] font-medium text-foreground">{profile.name}</span>
            <span className="block truncate text-[11px] text-text-secondary">{profile.email}</span>
          </span>
        </DropdownMenuTrigger>
      ) : (
        <DropdownMenuTrigger className="grid size-11 shrink-0 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-ring" aria-label="User menu">
          {initials}
        </DropdownMenuTrigger>
      )}
      <DropdownMenuContent align={inSidebar ? "start" : "end"} side={inSidebar ? "top" : "bottom"} className={cn(glassPopover, "w-60")}>
        <DropdownMenuLabel className="px-3 py-2">
          <span className="block truncate text-sm font-medium text-foreground">{profile.name}</span>
          <span className="block truncate text-xs font-normal text-text-secondary">{profile.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-border" />
        <DropdownMenuItem asChild className={item}><Link to="/studio">My Studio Profile</Link></DropdownMenuItem>
        <DropdownMenuItem asChild className={item}><Link to="/plan">Plan &amp; Usage</Link></DropdownMenuItem>
        <DropdownMenuItem asChild className={item}><Link to="/settings">Settings</Link></DropdownMenuItem>
        <DropdownMenuSeparator className="bg-border" />
        <DropdownMenuItem asChild className={item}><Link to="/media">Media Library</Link></DropdownMenuItem>
        <DropdownMenuItem asChild className={item}><Link to="/studio" search={{ tab: "integrations" }}>Integrations</Link></DropdownMenuItem>
        <DropdownMenuSeparator className="bg-border" />
        <DropdownMenuItem disabled={mode === "demo"} onSelect={() => void repos.auth.signOut()} className={cn(item, "justify-between")}>Sign out <span className="text-[11px] text-text-muted">{mode === "demo" ? "Demo account" : ""}</span></DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Applies the Settings theme to the html element only while a workspace screen (AppShell) is
 * mounted, so builders and guest pages, which don't use AppShell, always stay light.
 */
function useShellAppearance() {
  const { preferences } = useWorkspace();
  const [systemDark, setSystemDark] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const on = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const dark = resolveTheme(preferences.theme, systemDark) === "dark";
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", dark);
    return () => root.classList.remove("dark");
  }, [dark]);
  return { lang: preferences.language, dir: directionOf(preferences.language) };
}

export const crumbLink = "rounded-sm hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring";

/** items: links for the parents (styled with crumbLink), then the current page's name as text. */
export function Breadcrumbs({ items }: { items: ReactNode[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 min-w-0">
      <ol className="flex min-w-0 items-center gap-1.5 text-xs text-text-secondary">
        {items.map((crumb, index) => {
          const last = index === items.length - 1;
          return (
            <li key={index} className={cn("flex min-w-0 items-center gap-1.5", last ? "" : "shrink-0")}>
              {last ? <span aria-current="page" className="truncate text-foreground">{crumb}</span> : crumb}
              {!last ? <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-text-muted" /> : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Extension slot: future announcements, tips or tutorials. Renders nothing while empty. */
export function HighlightsStrip({ items }: { items: { id: string; title: string; body: string }[] }) {
  if (!items.length) return null;
  return (
    <div className="mb-8 flex gap-3 overflow-x-auto pb-1">
      {items.map((item) => (
        <div key={item.id} className="min-w-[260px] rounded-card border border-border bg-panel px-4 py-3">
          <p className="text-sm font-medium text-foreground">{item.title}</p>
          <p className="mt-0.5 text-xs text-text-secondary">{item.body}</p>
        </div>
      ))}
    </div>
  );
}

/** Extension slot: a quiet footer row that can hold future links. */
export function WorkspaceFooter({ links }: { links?: ReactNode }) {
  const { mode } = useWorkspace();
  return (
    <footer className="mx-auto mt-16 flex max-w-[1200px] flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-6 text-xs text-text-muted sm:px-8">
      <span>{mode === "demo" ? "Dreamshooter · demo data saved in this browser" : "Dreamshooter"}</span>
      {links ? <nav aria-label="Workspace links" className="flex gap-4">{links}</nav> : null}
    </footer>
  );
}

function useSearchShortcut(setOpen: (fn: (open: boolean) => boolean) => void) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
        return;
      }
      // "/" opens search unless the person is typing in a field.
      const t = event.target as HTMLElement | null;
      const typing = t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));
      if (event.key === "/" && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        setOpen(() => true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);
}

/** The older full-width header, kept for full-screen tools (the Gallery Builder) that don't sit in the sidebar shell. */
export function AppHeader() {
  const [open, setOpen] = useState(false);
  useSearchShortcut(setOpen);

  return (
    <>
      <header className="ds-glass sticky top-0 z-40 rounded-none border-x-0 border-t-0">
        <div className="mx-auto grid h-16 max-w-[1200px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
          <Link to="/workspace" className="flex min-w-0 items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-ring" aria-label="Dreamshooter workspace home">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-selected text-accent-text">
              <Sparkles aria-hidden="true" className="size-[18px]" strokeWidth={1.6} />
            </span>
            <span className="hidden font-display text-[24px] leading-none text-foreground sm:inline">Dreamshooter</span>
          </Link>
          <DemoModeBadge />
          </div>
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="hidden h-11 w-full max-w-[440px] items-center gap-3 rounded-full border border-border bg-panel/80 px-4 text-left text-sm text-text-muted transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-ring md:flex"
            >
              <Search aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.7} />
              <span className="min-w-0 flex-1 truncate">Search projects, couples, files…</span>
              <kbd className="shrink-0 rounded-md border border-border px-1.5 py-0.5 font-sans text-[11px] text-text-secondary">⌘K</kbd>
            </button>
          </div>
          <div className="flex items-center gap-1">
            <SaveStatus />
            <button type="button" onClick={() => setOpen(true)} className={cn(iconButton, "md:hidden")} aria-label="Search">
              <Search aria-hidden="true" className="size-5" strokeWidth={1.6} />
            </button>
            <Notifications />
            <HelpMenu />
            <AvatarMenu />
          </div>
        </div>
      </header>
      <CommandPalette open={open} onOpenChange={setOpen} />
    </>
  );
}

/** 56px header inside the shell: page title, Demo badge, search, notifications, help, user menu. */
function ShellHeader({ title, onMenu, onSearch }: { title: string; onMenu: () => void; onSearch: () => void }) {
  return (
    <header className="ds-glass sticky top-0 z-40 rounded-none border-x-0 border-t-0">
      <div className="grid h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <button type="button" onClick={onMenu} className={cn(iconButton, "md:hidden")} aria-label="Open menu">
            <Menu aria-hidden="true" className="size-5" strokeWidth={1.6} />
          </button>
          <p className="min-w-0 truncate text-[15px] font-medium text-foreground">{title}</p>
          <PageHelp />
          <DemoModeBadge />
        </div>
        <div className="flex items-center gap-1">
          <SaveStatus />
          <button type="button" onClick={onSearch} className="hidden h-10 w-56 items-center gap-2.5 rounded-full border border-border bg-panel/80 px-3.5 text-left text-sm text-text-muted transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-ring lg:flex">
            <Search aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.7} />
            <span className="min-w-0 flex-1 truncate">Search projects</span>
            <kbd className="shrink-0 rounded-md border border-border px-1.5 py-0.5 font-sans text-[11px] text-text-secondary">⌘K</kbd>
          </button>
          <button type="button" onClick={onSearch} className={cn(iconButton, "lg:hidden")} aria-label="Search">
            <Search aria-hidden="true" className="size-5" strokeWidth={1.6} />
          </button>
          <InstallButton />
          <Notifications />
          <HelpMenu />
          <AvatarMenu />
        </div>
      </div>
    </header>
  );
}

/**
 * Shared page frame: left sidebar (232px, 64px icon rail under 1280px, a drawer on phones),
 * 56px header, breadcrumb and content column. fit: no footer, for screens that must fit one view.
 */
export function AppShell({ crumbs, children, wide, fit, title, contentClassName }: { crumbs?: ReactNode[]; children: ReactNode; wide?: boolean; fit?: boolean; title?: string; contentClassName?: string }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  useSearchShortcut(setSearchOpen);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { lang, dir } = useShellAppearance();
  return (
    <div lang={lang} dir={dir} className="ds-page min-h-screen text-foreground md:grid md:grid-cols-[64px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)]">
      <aside aria-label="App navigation" className="sticky top-0 hidden h-screen overflow-y-auto border-r border-home-line bg-home-sidebar md:block">
        <SidebarNav account={<AvatarMenu inSidebar />} />
      </aside>
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-[280px] border-border bg-panel p-0">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SidebarNav expanded onNavigate={() => setMenuOpen(false)} account={<AvatarMenu inSidebar expanded />} />
        </SheetContent>
      </Sheet>
      <div className="flex min-w-0 flex-col">
        <ShellHeader title={title ?? navTitle(path)} onMenu={() => setMenuOpen(true)} onSearch={() => setSearchOpen(true)} />
        <main className={cn("ds-enter mx-auto w-full px-4 pt-6 sm:px-8", fit ? "pb-6 sm:pt-5" : "pb-28 sm:pt-8", wide ? "max-w-[1400px]" : "max-w-[1200px]", contentClassName)}>
          {crumbs?.length ? <Breadcrumbs items={crumbs} /> : null}
          {children}
        </main>
        {fit ? null : <WorkspaceFooter />}
      </div>
      <CommandPalette open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}
