import { createFileRoute } from "@tanstack/react-router";

import { AnalyticsPage } from "@/components/business/analytics/AnalyticsPage";
import { DEFAULT_RANGE } from "@/lib/analytics/model";
import { analyticsSearch } from "@/lib/analytics/search";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/analytics")({
  validateSearch: analyticsSearch,
  head: () => pageHead("Analytics", "Your studio's plan, storage, AI credits, gallery expiry and activity at a glance."),
  component: AnalyticsRoute,
});

function AnalyticsRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <AnalyticsPage
      range={search.range ?? DEFAULT_RANGE}
      panel={search.panel}
      onRange={(range) => void navigate({ to: ".", search: ({ range: _old, ...rest }) => (range === DEFAULT_RANGE ? rest : { ...rest, range }), replace: true })}
      onPanel={(panel) => void navigate({ to: ".", search: ({ panel: _old, ...rest }) => (panel ? { ...rest, panel } : rest) })}
    />
  );
}
