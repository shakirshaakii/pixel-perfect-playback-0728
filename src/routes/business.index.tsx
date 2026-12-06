import { createFileRoute } from "@tanstack/react-router";

import { useBusiness } from "@/components/business/BusinessStore";
import { BusinessPage } from "@/components/business/studio/BusinessPage";
import { isDay } from "@/lib/business/dates";
import { studioTabs, type CalendarView, type StudioTab } from "@/lib/business/model";
import { pageHead } from "@/lib/seo";

type Search = { tab?: StudioTab; view?: CalendarView; date?: string; cancelled?: 1; q?: string };

export const Route = createFileRoute("/business/")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const tab = studioTabs.find((t) => t === search["tab"]);
    const view = (["week", "day"] as const).find((v) => v === search["view"]);
    const date = search["date"];
    const q = typeof search["q"] === "string" ? search["q"] : "";
    return {
      ...(tab && tab !== "calendar" ? { tab } : {}),
      ...(view ? { view } : {}),
      ...(isDay(date) ? { date } : {}),
      ...(search["cancelled"] === 1 || search["cancelled"] === "1" ? { cancelled: 1 as const } : {}),
      ...(q ? { q } : {}),
    };
  },
  head: () => pageHead("Business", "See what’s booked and which dates are free, add bookings in seconds and keep every wedding’s shoot days in one calendar."),
  component: BusinessRoute,
});

function BusinessRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { today } = useBusiness();
  return (
    <BusinessPage
      tab={search.tab ?? "calendar"}
      calendar={{ view: search.view ?? "month", date: search.date ?? today, cancelled: search.cancelled === 1, q: search.q ?? "" }}
      onCalendar={(patch) =>
        void navigate({
          to: ".",
          replace: patch.q !== undefined,
          search: (prev) => {
            const next = { ...prev };
            if (patch.view !== undefined) { if (patch.view === "month") delete next.view; else next.view = patch.view; }
            if (patch.date !== undefined) { if (patch.date === today) delete next.date; else next.date = patch.date; }
            if (patch.cancelled !== undefined) { if (patch.cancelled) next.cancelled = 1; else delete next.cancelled; }
            if (patch.q !== undefined) { if (patch.q) next.q = patch.q; else delete next.q; }
            return next;
          },
        })
      }
    />
  );
}
