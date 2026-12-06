import { createFileRoute, redirect } from "@tanstack/react-router";

import { str } from "@/lib/search-params";

/** Old Project Library address. The library now lives at /albums (and /projects for all types). */
export const Route = createFileRoute("/workspace/projects")({
  validateSearch: (s: Record<string, unknown>): { q?: string; status?: string } => {
    const q = str(s["q"]); const status = str(s["status"]);
    return { ...(q ? { q } : {}), ...(status ? { status } : {}) };
  },
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/albums", search, replace: true });
  },
});
