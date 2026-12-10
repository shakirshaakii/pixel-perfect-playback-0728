/**
 * Business layout: a light 208px side menu at 1440px and wider, a 64px icon rail below
 * that, and on phones a horizontal scrolling tab row plus a floating "+". "N" opens Quick add.
 */
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarDays, Camera, ChevronsLeft, ChevronsRight, FileText, FolderOpen, LayoutDashboard, Megaphone, Plus, UserPlus, Users, UsersRound, Wallet } from "lucide-react";

import { useBusiness } from "@/components/business/BusinessStore";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { AppShell } from "@/components/workspace/AppShell";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { cn } from "@/lib/utils";

import { EnquiryForm } from "../clients/EnquiryForm";
import { BusinessUiContext, type FormRequest } from "./BusinessUi";

type Item = { label: string; to: "/business" | "/business/clients" | "/business/proposals" | "/business/projects" | "/business/calendar" | "/business/money" | "/business/team" | "/business/equipment" | "/business/marketing"; icon: ComponentType<{ className?: string; strokeWidth?: number }>; exact?: boolean; manage?: boolean };

/** The brief's nine sections in its order; sections not built yet open a calm "being set up" page. */
const ITEMS: Item[] = [
  { label: "Overview", to: "/business", icon: LayoutDashboard, exact: true },
  { label: "Enquiries & Clients", to: "/business/clients", icon: Users, manage: true },
  { label: "Proposals & Packages", to: "/business/proposals", icon: FileText, manage: true },
  { label: "Projects", to: "/business/projects", icon: FolderOpen },
  { label: "Calendar", to: "/business/calendar", icon: CalendarDays },
  { label: "Money", to: "/business/money", icon: Wallet, manage: true },
  { label: "Team", to: "/business/team", icon: UsersRound, manage: true },
  { label: "Equipment & Rentals", to: "/business/equipment", icon: Camera },
  { label: "Marketing", to: "/business/marketing", icon: Megaphone, manage: true },
];


function useWide(): boolean {
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 1440px)");
    const on = () => setWide(mql.matches);
    on();
    mql.addEventListener("change", on);
    return () => mql.removeEventListener("change", on);
  }, []);
  return wide;
}

const isActive = (path: string, item: Item) => (item.exact ? path === item.to || path === `${item.to}/` : path.startsWith(item.to));

export function BusinessFrame({ children }: { children: ReactNode }) {
  const biz = useBusiness();
  const ws = useWorkspace();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const wide = useWide();
  const [peek, setPeek] = useState(false);
  const [form, setForm] = useState<FormRequest | null>(null);
  const [quick, setQuick] = useState(false);
  const saved = ws.preferences.businessNav ?? "expanded";
  const expanded = wide ? saved === "expanded" : peek;
  const toggle = () => (wide ? ws.updatePreferences({ businessNav: expanded ? "collapsed" : "expanded" }) : setPeek((p) => !p));
  const items = ITEMS.filter((i) => !i.manage || biz.canManage);

  // Lift the upload pop-up above the floating "+" while Business is open.
  useEffect(() => {
    document.documentElement.setAttribute("data-upload-bar", "");
    return () => document.documentElement.removeAttribute("data-upload-bar");
  }, []);

  // "N" opens Quick add anywhere in Business, unless the user is typing or a window is open.
  useEffect(() => {
    if (!biz.canManage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "n" && e.key !== "N") return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return;
      if (document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      setQuick(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [biz.canManage]);

  const navLink = (item: Item) => {
    const active = isActive(path, item);
    const showLabel = expanded;
    return (
      <Link
        to={item.to}
        aria-current={active ? "page" : undefined}
        onClick={() => setPeek(false)}
        className={cn(
          "flex min-h-11 items-center gap-3 rounded-xl text-[15px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-home-bronze motion-reduce:transition-none",
          showLabel ? "px-3" : "justify-center",
          active ? "bg-home-bronze-soft font-medium text-home-ink" : "text-home-nav hover:bg-home-nav-hover hover:text-home-ink",
        )}
      >
        <item.icon aria-hidden="true" className={cn("size-5 shrink-0", active && "text-home-bronze")} strokeWidth={1.5} />
        <span className={cn("truncate", !showLabel && "sr-only")}>{item.label}</span>
      </Link>
    );
  };

  return (
    <BusinessUiContext.Provider value={{ openForm: setForm }}>
      <TooltipProvider delayDuration={200}>
        <AppShell wide contentClassName="max-md:pb-28">
          {/* Phones: the sections as one horizontal scrolling tab row */}
          <nav aria-label="Business sections" className="-mx-4 -mt-2 mb-6 overflow-x-auto px-4 [scrollbar-width:none] md:hidden">
            <ul className="flex w-max gap-2">
              {items.map((item) => {
                const active = isActive(path, item);
                return (
                  <li key={item.to}>
                    <Link to={item.to} aria-current={active ? "page" : undefined} className={cn("inline-flex min-h-12 items-center whitespace-nowrap rounded-full px-4 text-[14px] focus-visible:outline-2 focus-visible:outline-home-bronze", active ? "bg-home-bronze-soft font-medium text-home-ink" : "text-home-nav hover:bg-home-nav-hover")}>
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className={cn("md:grid md:items-start md:gap-10", expanded ? "md:grid-cols-[208px_minmax(0,1fr)]" : "md:grid-cols-[64px_minmax(0,1fr)]")}>
            <nav aria-label="Business sections" className="sticky top-20 hidden min-h-[calc(100vh-7rem)] border-r border-home-line pr-3 md:block">
              <p className={cn("mb-4 px-3 font-display text-[22px] leading-none text-home-ink", !expanded && "sr-only")}>Business</p>
              <ul className="space-y-1">
                {items.map((item) => (
                  <li key={item.to}>
                    {expanded ? navLink(item) : (
                      <Tooltip>
                        <TooltipTrigger asChild>{navLink(item)}</TooltipTrigger>
                        <TooltipContent side="right">{item.label}</TooltipContent>
                      </Tooltip>
                    )}
                  </li>
                ))}
              </ul>
              <button type="button" onClick={toggle} aria-expanded={expanded} aria-label={expanded ? "Collapse menu" : "Expand menu"} className={cn("mt-6 flex min-h-11 w-full items-center gap-2 rounded-xl text-[13px] text-home-ink-muted hover:bg-home-nav-hover hover:text-home-ink focus-visible:outline-2 focus-visible:outline-home-bronze", expanded ? "px-3" : "justify-center")}>
                {expanded ? <ChevronsLeft aria-hidden="true" className="size-4" strokeWidth={1.5} /> : <ChevronsRight aria-hidden="true" className="size-4" strokeWidth={1.5} />}
                <span className={cn(!expanded && "sr-only")}>Collapse</span>
              </button>
            </nav>
            <div className="min-w-0">{children}</div>
          </div>
        </AppShell>
      </TooltipProvider>


      {biz.canManage ? (
        <button type="button" onClick={() => setQuick(true)} aria-label="Quick add" className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 grid size-14 place-items-center rounded-full bg-home-bronze text-home-on-bronze shadow-home-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-bronze md:hidden">
          <Plus aria-hidden="true" className="size-6" strokeWidth={1.5} />
        </button>
      ) : null}
      <Sheet open={quick} onOpenChange={setQuick}>
        <SheetContent side="bottom" className="rounded-t-[20px] border-home-line bg-home-surface px-4 pt-5 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <SheetTitle className="px-3 font-display text-[22px] font-normal text-home-ink">Quick add</SheetTitle>
          <SheetDescription className="sr-only">Add an enquiry or a client</SheetDescription>
          <QuickActionList onPick={(req) => { setQuick(false); setForm(req); }} />
        </SheetContent>
      </Sheet>
      <EnquiryForm request={form} onClose={() => setForm(null)} />
    </BusinessUiContext.Provider>
  );
}

export const quickActions = [
  { id: "enquiry", label: "Add enquiry", icon: Plus, request: { mode: "enquiry" } as FormRequest, primary: true },
  { id: "client", label: "Add client", icon: UserPlus, request: { mode: "client" } as FormRequest, primary: false },
] as const;

function QuickActionList({ onPick }: { onPick: (req: FormRequest) => void }) {
  return (
    <ul className="mt-3 space-y-1">
      {quickActions.map((a) => (
        <li key={a.id}>
          <button type="button" onClick={() => onPick(a.request)} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-[15px] text-home-ink hover:bg-home-nav-hover focus-visible:outline-2 focus-visible:outline-home-bronze">
            <a.icon aria-hidden="true" className="size-5 text-home-bronze" strokeWidth={1.5} />{a.label}
          </button>
        </li>
      ))}
    </ul>
  );
}
