import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";

import { AppShell } from "@/components/workspace/AppShell";
import { Btn } from "@/components/workspace/kit";
import { ProjectLibrary } from "@/components/workspace/ProjectLibrary";
import { WeddingPicker } from "@/components/workspace/WeddingPicker";
import { librarySearch, type LibrarySearch } from "@/lib/library-search";
import { compact } from "@/lib/search-params";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/invitations")({
  validateSearch: librarySearch,
  head: () => pageHead("Invitation Studio", "Website, card and video invitations, made from each wedding's details."),
  component: InvitationStudio,
});

function InvitationStudio() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (patch: LibrarySearch) => void navigate({ to: ".", search: (prev) => compact({ ...prev, ...patch } as Record<string, string | number>), replace: true });
  return (
    <AppShell>
      <ProjectLibrary title="Invitation Studio" description="Invitations are made from a wedding’s details." lockedType="invitation" search={search} onSearch={set}
        create={<WeddingPicker product="invitation" label="Open invitations"><Btn><Plus aria-hidden="true" />New invitation</Btn></WeddingPicker>} />
    </AppShell>
  );
}
