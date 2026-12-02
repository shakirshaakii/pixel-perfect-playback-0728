import { useCallback, useEffect } from "react";

import { BuildProvider } from "@/components/album/build/BuildContext";
import { BuildWorkspace } from "@/components/album/build/BuildWorkspace";
import { completeUploads, eventList, type AlbumDraft } from "@/lib/album-model";
import { createBuildState, syncPhotos, type BuildState } from "@/lib/build-model";

type BuildStepProps = {
  draft: AlbumDraft;
  update: (patch: Partial<AlbumDraft>) => void;
  onContinue: () => void;
  onBack: () => void;
};

export function initialBuild(draft: AlbumDraft): BuildState {
  return createBuildState({ photos: completeUploads(draft), events: eventList(draft), title: draft.title });
}

/** The Build step: one editor workspace with a tool panel and live preview. */
export function BuildStep({ draft, update, onContinue, onBack }: BuildStepProps) {
  const build = draft.build;

  useEffect(() => {
    const current = build ?? initialBuild(draft);
    const synced = syncPhotos(current, completeUploads(draft), eventList(draft));
    if (synced !== build) update({ build: synced, coverUploadId: synced.cover.photoId });
    // Only re-sync when uploads change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.uploads]);

  const onChange = useCallback((next: BuildState) => update({ build: next, coverUploadId: next.cover.photoId }), [update]);

  if (!build) return <div className="ds-skeleton h-[60vh] rounded-xl" aria-label="Loading editor" />;

  return (
    <BuildProvider state={build} draft={draft} onChange={onChange}>
      <BuildWorkspace onContinue={onContinue} onBack={onBack} />
    </BuildProvider>
  );
}
