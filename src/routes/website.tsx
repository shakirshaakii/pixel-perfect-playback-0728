import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { WebsiteLibrary } from "@/components/site/WebsiteLibrary";
import { compact, str } from "@/lib/search-params";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/website")({
  // Older links may still carry cat/t/q/filters; they are accepted and ignored.
  validateSearch: (search: Record<string, unknown>): { view?: string } => compact({ view: str(search["view"]) }),
  head: () => pageHead("Website templates", "Choose a template for your photography studio website: business, portfolio, one-page or personal brand."),
  component: WebsitePage,
});

function WebsitePage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const view = search.view === "mine" ? "mine" : "templates";
  return (
    <WebsiteLibrary
      view={view}
      onView={(v) => void navigate({ search: v === "mine" ? { view: v } : {}, replace: true })}
      onBack={() => void navigate({ to: "/workspace" })}
    />
  );
}
