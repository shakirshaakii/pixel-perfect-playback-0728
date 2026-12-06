import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { BarChart3, Briefcase, CalendarHeart, Globe, HardDrive, Home, Image as ImageIcon, Radio, Settings, Sparkles, UserRound } from "lucide-react";

import { usePlan, useStorage } from "@/components/business/analytics/data";
import { formatBytes } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

import { DemoTag } from "./kit";

type NavTo = "/workspace" | "/workspace/projects" | "/invitations" | "/live-event" | "/website" | "/business" | "/analytics" | "/studio-profile" | "/settings";
type NavItem = { label: string; to: NavTo; icon: typeof Home; match: (path: string) => boolean };

export const mainNav: NavItem[] = [
  { label: "Home", to: "/workspace", icon: Home, match: (p) => p === "/workspace" || p === "/workspace/" },
  { label: "Albums", to: "/workspace/projects", icon: ImageIcon, match: (p) => p.startsWith("/workspace/projects") || (p.startsWith("/workspace/event") && !p.includes("/invite")) },
  { label: "Invitation Studio", to: "/invitations", icon: CalendarHeart, match: (p) => p.startsWith("/invitations") || p.includes("/invite") },
  { label: "Live Event", to: "/live-event", icon: Radio, match: (p) => p.startsWith("/live-event") },
  { label: "Website Builder", to: "/website", icon: Globe, match: (p) => p.startsWith("/website") },
  { label: "Business", to: "/business", icon: Briefcase, match: (p) => p === "/business" || p === "/business/" },
  { label: "Analytics", to: "/analytics", icon: BarChart3, match: (p) => p.startsWith("/analytics") || p.startsWith("/business/analytics") },
];

const footerNav: NavItem[] = [
  { label: "My Studio Profile", to: "/studio-profile", icon: UserRound, match: (p) => p.startsWith("/studio-profile") },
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
        "relative flex min-h-10 items-center gap-3 rounded-xl px-3 text-[13.5px] transition-colors focus-visible:outline-2 focus-visible:outline-ring",
        expanded ? "" : "max-xl:justify-center max-xl:px-0",
        active ? "bg-selected font-medium text-foreground before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-primary" : "text-text-secondary hover:bg-selected/60 hover:text-foreground",
      )}
    >
      <Icon aria-hidden="true" className={cn("size-[18px] shrink-0", active ? "text-accent-text" : "")} strokeWidth={1.6} />
      <span className={cn("truncate", expanded ? "" : "max-xl:sr-only")}>{item.label}</span>
    </Link>
  );
}

/** Plan name and storage counted from real file sizes. Without billing it says so; it never invents a plan. */
function PlanIndicator({ expanded, onNavigate }: { expanded: boolean; onNavigate?: (() => void) | undefined }) {
  const plan = usePlan();
  const storage = useStorage();
  const name = plan.isPending ? "Checking plan…" : plan.data ? plan.data.name : "Plan not set up yet";
  return (
    <div className={cn("rounded-xl border border-border bg-panel px-3 py-2.5", expanded ? "" : "max-xl:border-0 max-xl:bg-transparent max-xl:p-0")}>
      <div className={cn(expanded ? "" : "max-xl:hidden")}>
        <div className="flex min-w-0 items-center justify-between gap-2">
          <p className="truncate text-[13px] font-medium text-foreground">{name}</p>
          {plan.data ? <DemoTag className="h-5 px-1.5 text-[10px]" /> : null}
        </div>
        <p className="mt-0.5 text-xs text-text-secondary">{formatBytes(storage.used)} used</p>
        <Link to="/analytics" search={{ panel: "storage" }} onClick={onNavigate} className="mt-1 inline-flex min-h-8 items-center text-xs text-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-ring">View usage</Link>
      </div>
      {expanded ? null : (
        <Link to="/analytics" search={{ panel: "storage" }} title={`${name} · ${formatBytes(storage.used)} used`} className="hidden min-h-10 items-center justify-center rounded-xl text-text-secondary hover:bg-selected/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring max-xl:flex">
          <HardDrive aria-hidden="true" className="size-[18px]" strokeWidth={1.6} />
          <span className="sr-only">View usage: {name}, {formatBytes(storage.used)} used</span>
        </Link>
      )}
    </div>
  );
}

/** The app navigation. expanded=false: 64px icon rail under 1280px, 232px with labels above. */
export function SidebarNav({ expanded = false, onNavigate, account }: { expanded?: boolean; onNavigate?: (() => void) | undefined; account: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="flex h-full flex-col gap-4 px-3 py-4">
      <Link to="/workspace" onClick={onNavigate} className={cn("flex min-h-10 items-center gap-2.5 rounded-full px-1 focus-visible:outline-2 focus-visible:outline-ring", expanded ? "" : "max-xl:justify-center max-xl:px-0")} aria-label="Dreamshooter home">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-selected text-accent-text"><Sparkles aria-hidden="true" className="size-[18px]" strokeWidth={1.6} /></span>
        <span className={cn("font-display text-[22px] leading-none text-foreground", expanded ? "" : "max-xl:hidden")}>Dreamshooter</span>
      </Link>
      <nav aria-label="Main" className="grid gap-0.5">
        {mainNav.map((item) => <NavLink key={item.to} item={item} expanded={expanded} active={item.match(path)} onNavigate={onNavigate} />)}
      </nav>
      <div className="mt-auto grid gap-2">
        <PlanIndicator expanded={expanded} onNavigate={onNavigate} />
        <nav aria-label="Studio" className="grid gap-0.5">
          {footerNav.map((item) => <NavLink key={item.to} item={item} expanded={expanded} active={item.match(path)} onNavigate={onNavigate} />)}
        </nav>
        {account}
      </div>
    </div>
  );
}
