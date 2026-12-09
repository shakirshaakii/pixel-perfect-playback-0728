import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";

import { AppShell } from "@/components/workspace/AppShell";
import { buttonStyles } from "@/components/workspace/kit";
import { ProjectLibrary } from "@/components/workspace/ProjectLibrary";
import { librarySearch, type LibrarySearch } from "@/lib/library-search";
import { compact } from "@/lib/search-params";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/albums")({
  validateSearch: librarySearch,
  head: () => pageHead("Albums", "Every wedding album, with search, filters and sorting."),
  component: Albums,
});

function Albums() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (patch: LibrarySearch) => void navigate({ to: ".", search: (prev) => compact({ ...prev, ...patch } as Record<string, string | number>), replace: true });
  return (
    <AppShell>
      <ProjectLibrary title="Albums" description="Every wedding album your studio is working on." lockedType="album" search={search} onSearch={set}
        create={<Link to="/albums/new" className={buttonStyles()}><Plus aria-hidden="true" />New album</Link>} />
    </AppShell>
  );
}
