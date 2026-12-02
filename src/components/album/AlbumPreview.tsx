import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Download, Heart } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  buildPages,
  formatAlbumDate,
  type AlbumDraft,
  type AlbumPage,
} from "@/lib/album-model";

function PageBody({ page, draft }: { page: AlbumPage; draft: AlbumDraft }) {
  if (page.kind === "cover") {
    const photo = page.photos[0];
    return (
      <div className="relative flex min-h-[420px] items-end justify-center overflow-hidden bg-preview-canvas">
        {photo ? (
          <img
            src={photo.url}
            alt={`${draft.title} album cover`}
            className="absolute inset-0 size-full object-cover"
          />
        ) : null}
        <div className="relative w-full bg-gradient-to-t from-black/70 via-black/25 to-transparent px-6 pb-8 pt-24 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/70">
            {formatAlbumDate(draft.date)}
          </p>
          <h2 className="mt-2 font-display text-[40px] leading-[1.05] text-white sm:text-[52px]">
            {draft.title || "Untitled album"}
          </h2>
        </div>
      </div>
    );
  }

  if (page.kind === "closing") {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center bg-preview-canvas px-8 py-14 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-text-muted">
          A note
        </p>
        <p className="mt-5 max-w-md font-display text-[26px] leading-[1.35] text-foreground sm:text-[32px]">
          {draft.coupleMessage.trim() ||
            "Thank you for letting us be part of your day."}
        </p>
        <div className="mt-8 flex items-center gap-5 text-text-muted">
          <span className="inline-flex items-center gap-2 text-xs">
            <Heart aria-hidden="true" className="size-4" strokeWidth={1.6} />
            Favourites
          </span>
          <span className="inline-flex items-center gap-2 text-xs">
            <Download aria-hidden="true" className="size-4" strokeWidth={1.6} />
            Downloads
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[420px] bg-preview-canvas px-4 py-8 sm:px-8">
      <p className="mb-5 text-center text-[11px] font-semibold uppercase tracking-[0.22em] text-text-muted">
        {page.label}
      </p>
      <div
        className={`grid gap-2 ${
          page.photos.length === 1
            ? "grid-cols-1"
            : page.photos.length <= 3
              ? "grid-cols-1 sm:grid-cols-3"
              : "grid-cols-2 sm:grid-cols-3"
        }`}
      >
        {page.photos.map((photo) => (
          <img
            key={photo.id}
            src={photo.url}
            alt={`${page.label} photo`}
            className={`w-full rounded-md object-cover ${
              page.photos.length === 1 ? "max-h-[380px] min-h-[320px]" : "h-40 sm:h-52"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export function AlbumPreview({ draft }: { draft: AlbumDraft }) {
  const pages = buildPages(draft);
  const [index, setIndex] = useState(0);

  const safeIndex = Math.min(index, Math.max(0, pages.length - 1));
  const page = pages[safeIndex];

  const go = (direction: -1 | 1) => {
    setIndex((current) => {
      const next = current + direction;
      if (next < 0) return 0;
      if (next > pages.length - 1) return Math.max(0, pages.length - 1);
      return next;
    });
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") go(1);
      if (event.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (!page) return null;

  return (
    <div className="dark overflow-hidden rounded-xl border border-border bg-background">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-text-muted">
          Couple preview
        </p>
        <p className="text-xs text-text-secondary">
          {safeIndex + 1} of {pages.length}
        </p>
      </div>

      <PageBody page={page} draft={draft} />

      <div className="flex items-center justify-between gap-3 border-t border-border px-3 py-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Previous page"
          disabled={safeIndex === 0}
          onClick={() => go(-1)}
          className="size-10 text-foreground hover:bg-panel"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
        </Button>

        <div className="flex items-center gap-1.5" aria-hidden="true">
          {pages.map((entry, entryIndex) => (
            <span
              key={entry.id}
              className={`h-1.5 rounded-full transition-all motion-reduce:transition-none ${
                entryIndex === safeIndex
                  ? "w-6 bg-primary"
                  : "w-1.5 bg-border"
              }`}
            />
          ))}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Next page"
          disabled={safeIndex >= pages.length - 1}
          onClick={() => go(1)}
          className="size-10 text-foreground hover:bg-panel"
        >
          <ArrowRight aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </div>
  );
}
