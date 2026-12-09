/**
 * Business layout: the app shell, a slim side menu grouped by the job's journey, and on
 * phones a bottom bar with a floating "+" for quick actions. Only built sections appear.
 */
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarDays, ChevronsLeft, ChevronsRight, LayoutDashboard, Plus, UserPlus, Users } from "lucide-react";

import { useBusiness } from "@/components/business/BusinessStore";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { AppShell } from "@/components/workspace/AppShell";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { cn } from "@/lib/utils";

import { EnquiryForm } from "../clients/EnquiryForm";
import { BusinessUiContext, type FormRequest } from "./BusinessUi";

type Item = { label: string; short: string; to: "/business" | "/business/clients" | "/business/calendar"; icon: ComponentType<{ className?: string; strokeWidth?: number }>; exact?: boolean; manage?: boolean };
type Group = { label?: string; items: Item[] };

const GROUPS: Group[] = [
  { items: [{ label: "Overview", short: "Overview", to: "/business", icon: LayoutDashboard, exact: true }] },
  { label: "Sales", items: [{ label: "Enquiries & Clients", short: "Clients", to: "/business/clients", icon: Users, manage: true }] },
  { label: "Work", items: [{ label: "Calendar", short: "Calendar", to: "/business/calendar", icon: CalendarDays }] },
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
  const groups = GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !i.manage || biz.canManage) })).filter((g) => g.items.length);
  const flat = groups.flatMap((g) => g.items);

  // Lift the upload pop-up above the phone bottom bar while Business is open.
  useEffect(() => {
    document.documentElement.setAttribute("data-upload-bar", "");
    return () => document.documentElement.removeAttribute("data-upload-bar");
  }, []);

  return (
    <BusinessUiContext.Provider value={{ openForm: setForm }}>
      <TooltipProvider delayDuration={200}>
        <AppShell wide contentClassName="max-md:pb-32">
          <div className={cn("md:grid md:items-start md:gap-6", expanded ? "md:grid-cols-[192px_minmax(0,1fr)]" : "md:grid-cols-[56px_minmax(0,1fr)]")}>
            <nav aria-label="Business sections" className="sticky top-20 hidden md:block">
              <ul className="space-y-4">
                {groups.map((g, gi) => (
                  <li key={g.label ?? gi}>
                    {g.label ? <p className={cn("mb-1 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-text-muted", !expanded && "sr-only")}>{g.label}</p> : null}
                    <ul className="space-y-0.5">
                      {g.items.map((item) => {
                        const active = isActive(path, item);
                        const link = (
                          <Link to={item.to} aria-current={active ? "page" : undefined} onClick={() => setPeek(false)} className={cn("flex h-10 items-center gap-2.5 rounded-xl text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-ring", expanded ? "px-3" : "justify-center", active ? "bg-home-bronze-soft font-medium text-home-ink" : "text-text-secondary hover:bg-selected hover:text-foreground")}>
                            <item.icon aria-hidden="true" className={cn("size-[18px] shrink-0", active && "text-home-bronze")} strokeWidth={1.6} />
                            <span className={cn("truncate", !expanded && "sr-only")}>{item.label}</span>
                          </Link>
                        );
                        return (
                          <li key={item.to}>
                            {expanded ? link : (
                              <Tooltip>
                                <TooltipTrigger asChild>{link}</TooltipTrigger>
                                <TooltipContent side="right">{item.label}</TooltipContent>
                              </Tooltip>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={toggle} aria-expanded={expanded} className={cn("mt-4 flex h-9 w-full items-center gap-2 rounded-xl text-xs text-text-muted hover:bg-selected hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring", expanded ? "px-3" : "justify-center")}>
                {expanded ? <ChevronsLeft aria-hidden="true" className="size-4" /> : <ChevronsRight aria-hidden="true" className="size-4" />}
                <span className={cn(!expanded && "sr-only")}>{expanded ? "Collapse menu" : "Expand menu"}</span>
              </button>
            </nav>
            <div className="min-w-0">{children}</div>
          </div>
        </AppShell>
      </TooltipProvider>

      {/* Phones: bottom bar + floating quick actions */}
      <nav aria-label="Business sections" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-panel pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid h-16" style={{ gridTemplateColumns: `repeat(${flat.length}, minmax(0, 1fr))` }}>
          {flat.map((item) => {
            const active = isActive(path, item);
            return (
              <li key={item.to}>
                <Link to={item.to} aria-current={active ? "page" : undefined} className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px] focus-visible:outline-2 focus-visible:outline-ring", active ? "font-medium text-foreground" : "text-text-secondary")}>
                  <item.icon aria-hidden="true" className={cn("size-5", active && "text-home-bronze")} strokeWidth={1.6} />
                  {item.short}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {biz.canManage ? (
        <button type="button" onClick={() => setQuick(true)} aria-label="Quick actions" className="fixed right-4 bottom-[calc(76px+env(safe-area-inset-bottom))] z-40 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:hidden">
          <Plus aria-hidden="true" className="size-6" />
        </button>
      ) : null}
      <Sheet open={quick} onOpenChange={setQuick}>
        <SheetContent side="bottom" className="rounded-t-[20px] border-border bg-panel px-4 pt-5 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <SheetTitle className="text-base font-semibold text-foreground">Quick actions</SheetTitle>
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
          <button type="button" onClick={() => onPick(a.request)} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm text-foreground hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring">
            <a.icon aria-hidden="true" className="size-5 text-accent-text" strokeWidth={1.6} />{a.label}
          </button>
        </li>
      ))}
    </ul>
  );
}
