import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { BookImage, X } from "lucide-react";

import { StudioIdentityProvider, useStudioIdentity } from "@/components/StudioIdentity";
import { CreateAlbumFlow } from "@/components/album/CreateAlbumFlow";
import { AppHeader, AppShell, crumbLink } from "@/components/workspace/AppShell";
import { Btn, EmptyState } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { compact, str } from "@/lib/search-params";
import { pageHead } from "@/lib/seo";
import { albumDraftFromProject } from "@/lib/workspace-model";

export const Route = createFileRoute("/workspace/event/$id/album/")({
  validateSearch: (search: Record<string, unknown>): { step?: string } => compact({ step: str(search["step"]) }),
  head: () => pageHead("Album", "Design the album and its guest experience in the Gallery Builder."),
  component: AlbumBuilder,
});

const stepIndex: Record<string, number> = { build: 2, experience: 3, publish: 4 };

function AlbumBuilder() {
  const { id } = Route.useParams();
  const { step } = Route.useSearch();
  const { project: find, queue, queueAction, saveAlbum, markPublished } = useWorkspace();
  const [hideBanner, setHideBanner] = useState(false);
  const navigate = useNavigate();
  const { forProject } = useStudioIdentity();
  const project = find(id);

  if (!project) {
    return (
      <AppShell crumbs={[<Link key="w" to="/workspace" className={crumbLink}>Home</Link>, "Not found"]}>
        <EmptyState icon={BookImage} title="This event isn’t here" body="It may have been deleted, or the demo data was reset." action={<Btn asChild><Link to="/albums">See all projects</Link></Btn>} />
      </AppShell>
    );
  }

  const verified = queue.filter((item) => item.projectId === id && item.status === "complete");
  const draft = albumDraftFromProject(project, verified);
  const toEvent = () => void navigate({ to: "/workspace/event/$id", params: { id } });

  return (
    <div className="ds-page min-h-screen">
      <AppHeader />
      {(() => {
        const failed = queue.filter((item) => item.projectId === id && item.status === "failed");
        if (!failed.length || hideBanner) return null;
        return (
          <div role="status" className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-home-line bg-home-bronze-soft px-4 py-2 text-[13px] text-home-ink sm:px-8">
            <p className="min-w-0">
              <span className="text-home-attention">{failed.length.toLocaleString("en-US")} photo{failed.length === 1 ? "" : "s"} didn’t upload.</span>{" "}
              <button type="button" className="font-medium text-home-bronze underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring" onClick={() => failed.forEach((item) => queueAction("retry", item.id))}>Retry</button>
            </p>
            <button type="button" aria-label="Dismiss" onClick={() => setHideBanner(true)} className="grid size-9 place-items-center rounded-full text-home-ink-muted hover:bg-home-row-hover focus-visible:outline-2 focus-visible:outline-ring"><X aria-hidden="true" className="size-4" /></button>
          </div>
        );
      })()}
      <StudioIdentityProvider value={forProject(project)}>
      <CreateAlbumFlow
        key={id}
        initialDraft={draft}
        initialStep={stepIndex[step ?? ""] ?? 0}
        backLabel="Back to event"
        onDraftChange={(next) => saveAlbum(id, next)}
        onBack={toEvent}
        onPublished={(album) => markPublished(id, album.cover)}
        onDone={toEvent}
      />
      </StudioIdentityProvider>
    </div>
  );
}
