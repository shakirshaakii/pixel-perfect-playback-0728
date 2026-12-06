import { Link } from "@tanstack/react-router";

import { BusinessNav } from "@/components/business/BusinessNav";
import { useBusiness } from "@/components/business/BusinessStore";
import { AppShell, crumbLink } from "@/components/workspace/AppShell";
import { Btn, DemoTag, Skeleton } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import type { StudioTab } from "@/lib/business/model";

import { CalendarTab, type CalendarState } from "./CalendarTab";
import { ComingLater, StudioTabs } from "./StudioTabs";

export function BusinessPage({ tab, calendar, onCalendar }: { tab: StudioTab; calendar: CalendarState; onCalendar: (patch: Partial<CalendarState>) => void }) {
  const biz = useBusiness();
  const { mode } = useWorkspace();
  return (
    <AppShell wide crumbs={[<Link key="w" to="/workspace" className={crumbLink}>Workspace</Link>, "Business"]}>
      <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-4">
          <h1 className="font-display text-[30px] leading-none text-foreground">Business</h1>
          <BusinessNav />
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary">
          <span>Times in {biz.timezone.replace("_", " ")} · {biz.currency} · <Link to="/studio-profile" className="underline underline-offset-2 hover:text-foreground">Change</Link></span>
          {mode === "demo" && biz.status === "ready" ? (
            <label className="flex items-center gap-2">
              <DemoTag />
              <span>Viewing as</span>
              <select value={biz.viewer.memberId} onChange={(e) => biz.viewAs(e.target.value)} className="h-9 rounded-full border border-border bg-panel px-3 text-xs text-foreground focus-visible:outline-2 focus-visible:outline-ring">
                {biz.team.map((m) => <option key={m.id} value={m.id}>{m.name} · {m.role === "member" ? "Member" : m.role === "admin" ? "Admin" : "Owner"}</option>)}
              </select>
            </label>
          ) : null}
        </div>
      </div>
      <StudioTabs active={tab} />
      {tab !== "calendar" ? (
        <ComingLater tab={tab} />
      ) : biz.status === "loading" ? (
        <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_280px]" aria-busy="true" aria-label="Loading calendar">
          <Skeleton className="h-[560px]" />
          <Skeleton className="hidden h-[420px] md:block" />
        </div>
      ) : biz.status === "error" ? (
        <div role="alert" className="mx-auto max-w-sm py-16 text-center">
          <p className="text-sm font-medium text-foreground">The calendar couldn’t load.</p>
          <p className="mt-1 text-xs text-text-secondary">Nothing was lost. Try again.</p>
          <Btn className="mt-4" variant="secondary" onClick={biz.retry}>Retry</Btn>
        </div>
      ) : (
        <>
          {biz.viewer.role === "member" ? <p className="mt-3 text-xs text-text-secondary">You’re seeing only the shoots you’re assigned to.</p> : null}
          <CalendarTab state={calendar} onChange={onCalendar} />
        </>
      )}
    </AppShell>
  );
}
