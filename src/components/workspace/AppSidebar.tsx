import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { BarChart3, Briefcase, CalendarHeart, Globe, HardDrive, Home, Image as ImageIcon, Radio, Settings, Sparkles, UserRound } from "lucide-react";

import { usePlan, useStorage } from "@/components/business/analytics/data";
import { formatBytes } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

import { DemoTag } from "./kit";

type NavTo = "/plan" | "/workspace" | "/albums" | "/invitations" | "/live-event" | "/website" | "/business" | "/analytics" | "/studio" | "/settings";
type NavItem = { label: string; to: NavTo; icon: typeof Home; match: (path: string) => boolean };

export const mainNav: NavItem[] = [
  { label: "Home", to: "/workspace", icon: Home, match: (p) => p === "/workspace" || p === "/workspace/" },
  { label: "Albums", to: "/albums", icon: ImageIcon, match: (p) => p.startsWith("/albums") || (p.startsWith("/workspace/event") && !p.includes("/invite")) },
  { label: "Invitations", to: "/invitations", icon: CalendarHeart, match: (p) => p.startsWith("/invitations") || p.includes("/invite") },
  { label: "Live Share", to: "/live-event", icon: Radio, match: (p) => p.startsWith("/live-event") },
  { label: "Website", to: "/website", icon: Globe, match: (p) => p.startsWith("/website") },
  { label: "Business", to: "/business", icon: Briefcase, match: (p) => p.startsWith("/business") && !p.startsWith("/business/analytics") },
  { label: "Analytics", to: "/analytics", icon: BarChart3, match: (p) => p.startsWith("/analytics") || p.startsWith("/business/analytics") },
];

const footerNav: NavItem[] = [
  { label: "My Studio Profile", to: "/studio", icon: UserRound, match: (p) => p.startsWith("/studio") },
  { label: "Settings", to: "/settings", icon: Settings, match: (p) => p.startsWith("/settings") },
];

/** Page title for the header, from the nav item that owns the current page. */
export function navTitle(path: string): string {
  return [...mainNav, ...footerNav].find((item) => item.match(path))?.label ?? "Dreamshooter";
}

function NavLink({ item, expanded, active, onNavigate }: { item: NavItem; expanded: boolean; active: boolean; onNavigate?: (() => void) | undefined }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      title={expanded ? undefined : item.label}
      className={cn(
        "relative flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-home-bronze",
        expanded ? "" : "max-xl:justify-center max-xl:px-0",
        active ? "bg-home-bronze-soft font-medium text-home-ink" : "text-home-nav hover:bg-home-nav-hover hover:text-home-ink",
      )}
    >
      <Icon aria-hidden="true" className={cn("size-5 shrink-0", active ? "text-home-bronze" : "")} strokeWidth={1.5} />
      <span className={cn("truncate", expanded ? "" : "max-xl:sr-only")}>{item.label}</span>
    </Link>
  );
}

/**
 * Compact plan card. Without a plan: "Choose a plan" + "Unlock storage and credits". With one (demo or
 * real billing) it names that plan and its storage counted from real file sizes; it never invents a plan.
 */
function PlanIndicator({ expanded, onNavigate }: { expanded: boolean; onNavigate?: (() => void) | undefined }) {
  const plan = usePlan();
  const storage = useStorage();
  const title = plan.isPending ? "Checking plan…" : plan.data ? plan.data.name : "Choose a plan";
  const line = plan.data ? `${formatBytes(storage.used)} used` : "Unlock storage and credits";
  return (
    <div className={cn("rounded-xl border border-home-line bg-home-surface p-4", expanded ? "" : "max-xl:border-0 max-xl:bg-transparent max-xl:p-0")}>
      <div className={cn(expanded ? "" : "max-xl:hidden")}>
        <div className="flex min-w-0 items-center justify-between gap-2">
          <p className="truncate text-sm font-semibold text-home-ink">{title}</p>
          {plan.data ? <DemoTag className="h-5 px-1.5 text-[10px]" /> : null}
        </div>
        <p className="mt-0.5 truncate text-[13px] text-home-ink-muted">{line}</p>
        <Link to="/plan" onClick={onNavigate} className="mt-3 inline-flex h-8 items-center rounded-full bg-home-bronze px-3.5 text-[13px] font-medium text-home-on-bronze transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-bronze">View plans</Link>
      </div>
      {expanded ? null : (
        <Link to="/plan" title={`${title} · ${line}`} className="hidden h-11 items-center justify-center rounded-xl text-home-nav hover:bg-home-nav-hover hover:text-home-ink focus-visible:outline-2 focus-visible:outline-home-bronze max-xl:flex">
          <HardDrive aria-hidden="true" className="size-5" strokeWidth={1.5} />
          <span className="sr-only">View plans: {title}, {line}</span>
        </Link>
      )}
    </div>
  );
}

/** The app navigation. expanded=false: 64px icon rail under 1280px, 260px with labels above. */
export function SidebarNav({ expanded = false, onNavigate, account }: { expanded?: boolean; onNavigate?: (() => void) | undefined; account: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="flex h-full flex-col gap-6 px-4 py-4 max-xl:px-3">
      <Link to="/workspace" onClick={onNavigate} className={cn("flex min-h-10 items-center gap-2.5 rounded-full px-1 focus-visible:outline-2 focus-visible:outline-ring", expanded ? "" : "max-xl:justify-center max-xl:px-0")} aria-label="Dreamshooter home">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-selected text-accent-text"><Sparkles aria-hidden="true" className="size-[18px]" strokeWidth={1.6} /></span>
        <span className={cn("font-display text-[22px] leading-none text-foreground", expanded ? "" : "max-xl:hidden")}>Dreamshooter</span>
      </Link>
      <nav aria-label="Main" className="grid gap-1">
        {mainNav.map((item) => <NavLink key={item.to} item={item} expanded={expanded} active={item.match(path)} onNavigate={onNavigate} />)}
      </nav>
      <div className="mt-auto grid gap-4">
        <PlanIndicator expanded={expanded} onNavigate={onNavigate} />
        <nav aria-label="Studio" className="grid gap-1">
          {footerNav.map((item) => <NavLink key={item.to} item={item} expanded={expanded} active={item.match(path)} onNavigate={onNavigate} />)}
        </nav>
        {account}
      </div>
    </div>
  );
}
