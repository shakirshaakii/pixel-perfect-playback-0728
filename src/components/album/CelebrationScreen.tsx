import { useState } from "react";
import { PartyPopper } from "lucide-react";

import { ShareActions } from "@/components/album/ShareActions";
import { Button } from "@/components/ui/button";
import { coverUpload, formatDuration, type AlbumDraft } from "@/lib/album-model";

type CelebrationScreenProps = {
  draft: AlbumDraft;
  url: string;
  onDone: () => void;
};

export function CelebrationScreen({ draft, url, onDone }: CelebrationScreenProps) {
  const [notice, setNotice] = useState("");
  const cover = coverUpload(draft);

  return (
    <main className="mx-auto flex min-h-[calc(100vh-64px)] max-w-[640px] flex-col items-center px-4 pb-16 pt-10 text-center sm:px-8 lg:min-h-[calc(100vh-72px)] lg:pt-16">
      <span className="ds-anim mb-6 flex size-14 items-center justify-center rounded-full bg-selected text-accent-text" style={{ animation: "ds-zoom-out 1.2s ease-out 1 both" }}>
        <PartyPopper aria-hidden="true" className="size-6" strokeWidth={1.5} />
      </span>
      <h1 className="font-display text-[44px] leading-[1.05] text-foreground sm:text-[56px]">Your album is live.</h1>
      <p className="mt-3 text-sm leading-6 text-text-secondary">
        {draft.title} is ready to share. The link stays open for {formatDuration(draft.linkMonths)}.
      </p>

      {cover ? (
        <img src={cover.url} alt={`Cover of ${draft.title}`} className="mt-8 aspect-[1.62/1] w-full rounded-xl object-cover" />
      ) : null}

      <a href={url} target="_blank" rel="noreferrer" className="mt-6 break-all text-base font-semibold text-accent-text underline-offset-4 hover:underline">
        {url.replace("https://", "")}
      </a>

      <div className="mt-8 w-full text-left">
        <ShareActions url={url} title={draft.title.trim()} onNotice={setNotice} />
        <p aria-live="polite" className="mt-3 min-h-5 text-center text-xs text-status-complete">{notice}</p>
      </div>

      <Button type="button" onClick={onDone} className="mt-6 h-11 w-full rounded-md px-6 text-sm font-semibold shadow-none sm:w-auto">
        Back to albums
      </Button>
    </main>
  );
}
