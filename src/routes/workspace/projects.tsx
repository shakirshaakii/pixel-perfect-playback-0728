import { createFileRoute, Link } from "@tanstack/react-router";
import { LayoutGrid, List, Plus, SearchX } from "lucide-react";

import { AppShell, crumbLink } from "@/components/workspace/AppShell";
import { Btn, Chip, EmptyState, SearchField } from "@/components/workspace/kit";
import { ProjectCard, ProjectRow } from "@/components/workspace/ProjectCard";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { compact, str } from "@/lib/search-params";
import { pageHead } from "@/lib/seo";
import { allTags, filterProjects, projectCategories, projectStatuses, sortProjects, type ProjectSort } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

type LibrarySearch = { q?: string; category?: string; status?: string; tag?: string; sort?: string; view?: string };

export const Route = createFileRoute("/workspace/projects")({
  validateSearch: (search: Record<string, unknown>): LibrarySearch =>
    compact({
      q: str(search["q"]),
      category: str(search["category"]),
      status: str(search["status"]),
      tag: str(search["tag"]),
      sort: str(search["sort"], "edited"),
      view: str(search["view"], "grid"),
    }),
  head: () => pageHead("Projects", "Every event your studio is working on, with search, filters and sorting."),
  component: Library,
});

const sorts: { id: ProjectSort; name: string }[] = [
  { id: "edited", name: "Last edited" },
  { id: "created", name: "Created" },
  { id: "az", name: "A–Z" },
];

function FilterMenu({ label, value, options, onChange }: { label: string; value: string; options: readonly string[]; onChange: (value: string) => void }) {
  const item = "min-h-11 cursor-pointer rounded-xl px-3 text-sm focus:bg-selected";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn("inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-[13px] focus-visible:outline-2 focus-visible:outline-ring", value ? "border-primary bg-selected text-foreground" : "border-border bg-panel text-text-secondary hover:border-border-strong")}>
        {value ? `${label}: ${value}` : label}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="ds-glass w-52 rounded-2xl border-border p-2 text-foreground">
        <DropdownMenuItem className={item} onSelect={() => onChange("")}>Any {label.toLowerCase()}</DropdownMenuItem>
        {options.map((option) => (
          <DropdownMenuItem key={option} className={cn(item, value === option && "font-medium text-accent-text")} onSelect={() => onChange(option)}>{option}</DropdownMenuItem>
        ))}
        {!options.length ? <p className="px-3 py-2 text-xs text-text-muted">No {label.toLowerCase()} yet</p> : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Library() {
  const raw = Route.useSearch();
  const search = { q: raw.q ?? "", category: raw.category ?? "", status: raw.status ?? "", tag: raw.tag ?? "", sort: raw.sort ?? "edited", view: raw.view ?? "grid" };
  const navigate = Route.useNavigate();
  const { projects } = useWorkspace();
  const sort: ProjectSort = search.sort === "created" || search.sort === "az" ? search.sort : "edited";
  const view = search.view === "list" ? "list" : "grid";
  const set = (patch: LibrarySearch) => void navigate({ to: ".", search: (prev) => compact({ ...search, ...prev, ...patch } as Required<LibrarySearch>), replace: true });
  const shown = sortProjects(filterProjects(projects, search), sort);
  const filtered = Boolean(search.q || search.category || search.status || search.tag);

  return (
    <AppShell crumbs={[<Link key="w" to="/workspace" className={crumbLink}>Workspace</Link>, "Projects"]}>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[40px] leading-tight text-foreground sm:text-[44px]">Projects</h1>
          <p className="mt-1 text-sm text-text-secondary">{shown.length} {shown.length === 1 ? "project" : "projects"}{search.status === "Archived" ? " in the archive" : ""}</p>
        </div>
        <Btn asChild className="w-full sm:w-auto"><Link to="/workspace/event/new"><Plus aria-hidden="true" />New Event</Link></Btn>
      </div>

      <div className="mb-6 space-y-3">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <SearchField value={search.q} onChange={(q) => set({ q })} placeholder="Search couples, venues, tags" label="Search projects" />
          <div role="group" aria-label="Layout" className="flex rounded-full border border-border bg-panel p-0.5">
            {(["grid", "list"] as const).map((mode) => {
              const Icon = mode === "grid" ? LayoutGrid : List;
              return (
                <button key={mode} type="button" aria-pressed={view === mode} aria-label={mode === "grid" ? "Grid view" : "List view"} onClick={() => set({ view: mode })} className={cn("grid size-10 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-ring", view === mode ? "bg-selected text-foreground" : "text-text-secondary")}>
                  <Icon aria-hidden="true" className="size-4" />
                </button>
              );
            })}
          </div>
        </div>
        <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          <FilterMenu label="Category" value={search.category} options={projectCategories} onChange={(category) => set({ category })} />
          <FilterMenu label="Status" value={search.status} options={projectStatuses} onChange={(status) => set({ status })} />
          <FilterMenu label="Tags" value={search.tag} options={allTags(projects)} onChange={(tag) => set({ tag })} />
          <span aria-hidden="true" className="mx-1 h-6 w-px shrink-0 bg-border" />
          {sorts.map((option) => <Chip key={option.id} active={sort === option.id} onClick={() => set({ sort: option.id })}>{option.name}</Chip>)}
          {filtered ? <button type="button" onClick={() => set({ q: "", category: "", status: "", tag: "" })} className="min-h-11 shrink-0 px-2 text-[13px] text-accent-text hover:underline">Clear filters</button> : null}
        </div>
      </div>

      {shown.length ? (
        view === "grid" ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{shown.map((project) => <ProjectCard key={project.id} project={project} />)}</div>
        ) : (
          <div className="grid gap-3">{shown.map((project) => <ProjectRow key={project.id} project={project} />)}</div>
        )
      ) : filtered ? (
        <EmptyState icon={SearchX} title="Nothing matches" body="Try a different search, or clear the filters to see every project." action={<Btn variant="secondary" onClick={() => set({ q: "", category: "", status: "", tag: "" })}>Clear filters</Btn>} />
      ) : (
        <EmptyState icon={Plus} title="Create your first wedding" body="Add the couple’s names and date to start. Everything else can wait." action={<Btn asChild><Link to="/workspace/event/new">Create your first wedding</Link></Btn>} />
      )}
      <p className="mt-8 text-xs text-text-muted">Archived projects are hidden unless you filter by Status: Archived.</p>
    </AppShell>
  );
}
