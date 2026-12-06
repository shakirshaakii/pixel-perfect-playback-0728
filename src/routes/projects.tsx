import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";

import { AppShell } from "@/components/workspace/AppShell";
import { Btn } from "@/components/workspace/kit";
import { ProjectLibrary } from "@/components/workspace/ProjectLibrary";
import { librarySearch, type LibrarySearch } from "@/lib/library-search";
import { compact } from "@/lib/search-params";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/projects")({
  validateSearch: librarySearch,
  head: () => pageHead("All projects", "Every album, invitation, website and live event your studio has made."),
  component: AllProjects,
});

function AllProjects() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (patch: LibrarySearch) => void navigate({ to: ".", search: (prev) => compact({ ...prev, ...patch } as Record<string, string | number>), replace: true });
  return (
    <AppShell title="All projects">
      <ProjectLibrary title="All projects" description="Albums, invitations, websites and live events in one place." search={search} onSearch={set}
        create={<Btn asChild><Link to="/workspace/event/new"><Plus aria-hidden="true" />New wedding</Link></Btn>} />
    </AppShell>
  );
}
