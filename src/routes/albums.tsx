import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";

import { AppShell } from "@/components/workspace/AppShell";
import { Btn } from "@/components/workspace/kit";
import { ProjectLibrary } from "@/components/workspace/ProjectLibrary";
import { WeddingPicker } from "@/components/workspace/WeddingPicker";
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
        create={<WeddingPicker product="album" label="Open an album"><Btn><Plus aria-hidden="true" />New album</Btn></WeddingPicker>} />
    </AppShell>
  );
}
