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
 * Slim storage meter. Usage is counted from real file sizes; the bar and "of …" appear only when a
 * live plan sets a storage limit, so nothing is invented. Opens Plan & Usage.
 */
function PlanIndicator({ expanded, onNavigate }: { expanded: boolean; onNavigate?: (() => void) | undefined }) {
  const plan = usePlan();
  const storage = useStorage();
  const limit = storage.limit;
  const pct = limit ? Math.min(100, Math.round((storage.used / limit) * 100)) : null;
  const line = limit ? `${formatBytes(storage.used)} of ${formatBytes(limit)}` : `${formatBytes(storage.used)} used`;
  return (
    <Link to="/plan" onClick={onNavigate} title={expanded ? undefined : `Storage · ${line}`} className={cn("block rounded-xl px-3 py-2.5 text-home-nav hover:bg-home-nav-hover hover:text-home-ink focus-visible:outline-2 focus-visible:outline-home-bronze", expanded ? "" : "max-xl:flex max-xl:h-11 max-xl:items-center max-xl:justify-center max-xl:p-0")}>
      <span className={cn("flex min-w-0 items-center gap-2 text-[13px]", expanded ? "" : "max-xl:hidden")}>
        <HardDrive aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.5} />
        <span className="truncate">Storage · {line}</span>
        {plan.data ? <DemoTag className="ml-auto h-5 px-1.5 text-[10px]" /> : null}
      </span>
      {pct !== null ? (
        <span aria-hidden="true" className={cn("mt-2 block h-1 overflow-hidden rounded-full bg-home-line", expanded ? "" : "max-xl:hidden")}>
          <span className="block h-full rounded-full bg-home-bronze" style={{ width: `${pct}%` }} />
        </span>
      ) : null}
      <HardDrive aria-hidden="true" className={cn("hidden size-5", expanded ? "" : "max-xl:block")} strokeWidth={1.5} />
      <span className="sr-only">Storage: {line}. Open Plan &amp; Usage</span>
    </Link>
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
