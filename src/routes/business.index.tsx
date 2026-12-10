import { createFileRoute, redirect } from "@tanstack/react-router";

import { OverviewPage } from "@/components/business/overview/OverviewPage";
import { isDay } from "@/lib/business/dates";
import { pageHead } from "@/lib/seo";

/** Old links used /business?tab=… and /business?view=…&date=… for the calendar. */
type Legacy = { tab?: string; view?: string; date?: string; cancelled?: string; q?: string };

export const Route = createFileRoute("/business/")({
  validateSearch: (search: Record<string, unknown>): Legacy => {
    const out: Legacy = {};
    for (const key of ["tab", "view", "date", "cancelled", "q"] as const) {
      const v = search[key];
      if (typeof v === "string" || typeof v === "number") out[key] = String(v);
    }
    return out;
  },
  beforeLoad: ({ search }) => {
    if (search.tab === "clients") throw redirect({ to: "/business/clients", replace: true });
    const view = search.view === "week" || search.view === "day" ? search.view : undefined;
    const calendar = search.tab === "calendar" || view || isDay(search.date) || search.cancelled || search.q;
    if (calendar) {
      throw redirect({
        to: "/business/calendar",
        replace: true,
        search: { ...(view ? { view } : {}), ...(isDay(search.date) ? { date: search.date } : {}), ...(search.cancelled === "1" ? { cancelled: 1 as const } : {}), ...(search.q ? { q: search.q } : {}) },
      });
    }
    if (search.tab) throw redirect({ to: "/business", replace: true });
  },
  head: () => pageHead("Overview · Business", "Open enquiries, shoots this week, what needs your attention and recent activity."),
  component: OverviewPage,
});
