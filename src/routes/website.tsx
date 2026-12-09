import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { WebsiteLibrary } from "@/components/site/WebsiteLibrary";
import { isSiteCategory, siteFiltersFromSearch, siteFiltersToSearch, siteTemplateById, type SiteLibrarySearch } from "@/lib/site/catalogue";
import { compact, str } from "@/lib/search-params";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/website")({
  validateSearch: (search: Record<string, unknown>): SiteLibrarySearch =>
    compact({
      view: str(search["view"]),
      cat: str(search["cat"]),
      t: str(search["t"]),
      q: str(search["q"]),
      style: str(search["style"]),
      hero: str(search["hero"]),
      gallery: str(search["gallery"]),
      colour: str(search["colour"]),
      sort: str(search["sort"]),
    }),
  head: () => pageHead("Website templates", "Choose a template for your photography studio website: business, portfolio, one-page or personal brand."),
  component: WebsitePage,
});

function WebsitePage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const category = isSiteCategory(search.cat) ? search.cat : "business";
  const selected = siteTemplateById(search.t)?.category === category ? search.t ?? null : null;
  const filters = siteFiltersFromSearch(search);
  const view = search.view === "mine" ? "mine" : "templates";
  const keep = { ...(view === "mine" ? { view } : {}), ...(category !== "business" ? { cat: category } : {}) };

  return (
    <WebsiteLibrary
      view={view}
      onView={(v) => void navigate({ search: (prev) => { const { view: _old, ...rest } = prev; return v === "mine" ? { ...rest, view: v } : rest; }, replace: true })}
      category={category}
      filters={filters}
      selectedId={selected}
      onCategory={(c) => void navigate({ search: { ...(c !== "business" ? { cat: c } : {}), ...siteFiltersToSearch(filters) }, replace: true })}
      onFilters={(f) => void navigate({ search: { ...keep, ...(selected ? { t: selected } : {}), ...siteFiltersToSearch(f) }, replace: true })}
      onSelect={(t) => void navigate({ search: (prev) => { const { t: _old, ...rest } = prev; return t ? { ...rest, t } : rest; }, replace: true })}
      onBack={() => void navigate({ to: "/workspace" })}
    />
  );
}
