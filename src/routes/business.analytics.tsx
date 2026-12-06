import { createFileRoute, redirect } from "@tanstack/react-router";

import { analyticsSearch } from "@/lib/analytics/search";

/** Old address. Analytics moved to /analytics; keep links and bookmarks working. */
export const Route = createFileRoute("/business/analytics")({
  validateSearch: analyticsSearch,
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/analytics", search, replace: true });
  },
});
