import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CalendarDays } from "lucide-react";

import { StudioTopBar } from "@/components/invitation/StudioChrome";
import { TemplateLibrary } from "@/components/invitation/TemplateLibrary";
import { AppShell, crumbLink } from "@/components/workspace/AppShell";
import { Btn, EmptyState } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { filtersFromSearch, filtersToSearch, isFormat, templateById, type LibrarySearch } from "@/lib/invitation/catalogue";
import { newInvitation } from "@/lib/invitation/model";
import { compact, str } from "@/lib/search-params";
import { pageHead } from "@/lib/seo";
import { coupleName } from "@/lib/workspace-model";

export const Route = createFileRoute("/workspace/event/$id/invite/new")({
  validateSearch: (search: Record<string, unknown>): LibrarySearch =>
    compact({
      format: str(search["format"]),
      t: str(search["t"]),
      q: str(search["q"]),
      style: str(search["style"]),
      opening: str(search["opening"]),
      photo: str(search["photo"]),
      animation: str(search["animation"]),
      colour: str(search["colour"]),
      culture: str(search["culture"]),
      sort: str(search["sort"]),
    }),
  head: () => pageHead("Choose a template", "Pick an invitation template with a live preview using the couple’s names."),
  component: NewInvitation,
});

function NewInvitation() {
  const { id } = Route.useParams();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { project: find, saveInvitation } = useWorkspace();
  const project = find(id);
  const format = isFormat(search.format) ? search.format : "website";
  const selected = search.t && templateById(search.t)?.format === format ? search.t : null;

  if (!project) {
    return (
      <AppShell crumbs={[<Link key="w" to="/workspace" className={crumbLink}>Workspace</Link>, "Not found"]}>
        <EmptyState icon={CalendarDays} title="This event isn’t here" body="It may have been deleted, or the demo data was reset." action={<Btn asChild><Link to="/workspace/projects">See all projects</Link></Btn>} />
      </AppShell>
    );
  }

  const start = () => {
    const t = selected ? templateById(selected) : undefined;
    if (!t?.recipe) return;
    const inv = newInvitation(id, t, `inv-${Date.now().toString(36)}`, Date.now());
    saveInvitation(inv);
    void navigate({ to: "/workspace/event/$id/invite/$inviteId", params: { id, inviteId: inv.id } });
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-invite-canvas text-foreground">
      <StudioTopBar
        title={`${coupleName(project)} · New ${format}`}
        date={project.date}
        status="draft"
        step={1}
        onBack={() => void navigate({ to: "/workspace/event/$id/invite", params: { id } })}
        backLabel="Back to invitations"
        onContinue={start}
        continueDisabled={!selected}
      />
      <TemplateLibrary
        format={format}
        project={project}
        filters={filtersFromSearch(search)}
        onFilters={(f) => void navigate({ search: { format, ...(selected ? { t: selected } : {}), ...filtersToSearch(f) }, replace: true })}
        selectedId={selected}
        onSelect={(t) => void navigate({ search: (prev) => ({ ...prev, t }), replace: true })}
        weddingTags={project.tags}
      />
    </div>
  );
}
