import type { CSSProperties, ReactNode } from "react";
import { Check, Music2 } from "lucide-react";

import { AlbumPreview } from "@/components/album/AlbumPreview";
import { OpeningCard } from "@/components/album/OpeningCard";
import { Textarea } from "@/components/ui/textarea";
import {
  completeUploads,
  coverUpload,
  samplePhotos,
  type AlbumDraft,
} from "@/lib/album-model";
import {
  findMotion,
  musicPresets,
  openingPresets,
  slideshowPresets,
  transitionPresets,
  type MotionPreset,
  type MusicPreset,
} from "@/lib/experience-presets";

const MESSAGE_LIMIT = 160;

type ExperienceStepProps = {
  draft: AlbumDraft;
  update: (patch: Partial<AlbumDraft>) => void;
};

export function motionStyle(preset: MotionPreset): CSSProperties {
  const continuous = ["ds-kenburns", "ds-pan"].includes(preset.keyframe);
  const strip = preset.keyframe === "ds-strip";
  return {
    animation: `${preset.keyframe} ${preset.seconds}s ${strip ? "linear" : preset.easing} infinite${
      continuous ? " alternate" : ""
    }`,
  };
}

export function ExperienceStep({ draft, update }: ExperienceStepProps) {
  const photos = completeUploads(draft).map((upload) => upload.url);
  const pool = photos.length ? photos : samplePhotos.map((photo) => photo.url);
  const cover = coverUpload(draft)?.url ?? pool[0] ?? "";
  const second = pool[1] ?? cover;
  const opening = findMotion(openingPresets, draft.openingId);

  return (
    <div className="space-y-10">
      <div>
        <h2 className="font-display text-[28px] leading-tight text-foreground">Set the mood</h2>
        <p className="mt-1 text-sm leading-6 text-text-secondary">
          One tap per row. Every preview plays exactly as your couple will see it.
        </p>
      </div>

      <section aria-labelledby="opening-card-heading" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <OpeningCard
          key={opening.id}
          cover={cover}
          title={draft.title}
          message={draft.thankYouMessage}
          animation={{ animation: `${opening.keyframe} ${opening.seconds * 0.6}s ${opening.easing} 1 both` }}
        />
        <div className="space-y-4">
          <div>
            <h3 id="opening-card-heading" className="text-sm font-semibold text-foreground">Opening card</h3>
            <p className="mt-1 text-xs leading-5 text-text-secondary">
              Your logo, verified badge, social links and contact appear first. They come from your Brand Kit.
            </p>
          </div>
          <div className="space-y-2">
            <label htmlFor="thank-you-message" className="block text-sm font-semibold text-foreground">
              Your message
            </label>
            <Textarea
              id="thank-you-message"
              value={draft.thankYouMessage}
              maxLength={MESSAGE_LIMIT}
              onChange={(event) => update({ thankYouMessage: event.target.value })}
              rows={3}
              className="rounded-md border-border bg-panel text-sm focus-visible:ring-primary"
            />
            <p className="text-right text-[11px] tabular-nums text-text-muted">
              {draft.thankYouMessage.length}/{MESSAGE_LIMIT}
            </p>
          </div>
        </div>
      </section>

      <PresetRow
        title="Opening animation"
        selectedName={opening.name}
        items={openingPresets}
        selectedId={draft.openingId}
        onSelect={(id) => update({ openingId: id })}
        render={(preset) => (
          <OpeningCard compact cover={cover} title={draft.title} message="" animation={motionStyle(preset)} />
        )}
      />

      <PresetRow
        title="Slideshow"
        selectedName={findMotion(slideshowPresets, draft.slideshowId).name}
        items={slideshowPresets}
        selectedId={draft.slideshowId}
        onSelect={(id) => update({ slideshowId: id })}
        render={(preset) =>
          preset.keyframe === "ds-strip" ? (
            <div className="ds-anim flex h-full w-[200%]" style={motionStyle(preset)}>
              {[cover, second, cover, second].map((src, index) => (
                <img key={index} src={src} alt="" loading="lazy" className="h-full w-1/4 border-r-2 border-preview-canvas object-cover" />
              ))}
            </div>
          ) : (
            <img src={cover} alt="" loading="lazy" className="ds-anim size-full object-cover" style={motionStyle(preset)} />
          )
        }
      />

      <PresetRow
        title="Transition"
        selectedName={findMotion(transitionPresets, draft.transitionId).name}
        items={transitionPresets}
        selectedId={draft.transitionId}
        onSelect={(id) => update({ transitionId: id })}
        render={(preset) => (
          <>
            <img src={cover} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
            <img src={second} alt="" loading="lazy" className="ds-anim absolute inset-0 size-full object-cover" style={motionStyle(preset)} />
          </>
        )}
      />

      <PresetRow
        title="Music"
        selectedName={musicPresets.find((track) => track.id === draft.musicId)?.name ?? ""}
        items={musicPresets}
        selectedId={draft.musicId}
        onSelect={(id) => update({ musicId: id })}
        render={(track) => <MusicPreview track={track} />}
        caption={(track) => `${track.mood} · ${track.bpm} bpm`}
      />

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-foreground">Full preview</h3>
        <AlbumPreview draft={draft} />
      </section>
    </div>
  );
}

function MusicPreview({ track }: { track: MusicPreset }) {
  const beat = 60 / track.bpm;
  return (
    <div className="flex size-full flex-col items-center justify-center gap-2 bg-preview-canvas">
      <div className="flex h-8 items-end gap-1" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((bar) => (
          <span
            key={bar}
            className="ds-anim h-full w-1.5 origin-bottom rounded-full bg-primary"
            style={{ animation: `ds-bar ${beat * (1 + (bar % 3) * 0.5)}s ease-in-out ${bar * 0.12}s infinite` }}
          />
        ))}
      </div>
      <Music2 aria-hidden="true" className="size-3.5 text-text-secondary" />
    </div>
  );
}

type PresetRowProps<T extends { id: string; name: string }> = {
  title: string;
  selectedName: string;
  items: T[];
  selectedId: string;
  onSelect: (id: string) => void;
  render: (item: T) => ReactNode;
  caption?: (item: T) => string;
};

function PresetRow<T extends { id: string; name: string }>({
  title,
  selectedName,
  items,
  selectedId,
  onSelect,
  render,
  caption,
}: PresetRowProps<T>) {
  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        <p className="truncate text-xs text-text-secondary">
          {items.length} options · <span className="font-semibold text-accent-text">{selectedName}</span>
        </p>
      </div>
      <div
        role="group"
        aria-label={title}
        className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0"
      >
        {items.map((item) => {
          const selected = item.id === selectedId;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected}
              aria-label={`${title}: ${item.name}`}
              onClick={() => onSelect(item.id)}
              className={`w-[136px] shrink-0 snap-start rounded-lg border bg-panel p-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                selected ? "border-primary bg-selected" : "border-border hover:border-text-muted"
              }`}
            >
              <div className="dark relative aspect-[4/3] overflow-hidden rounded-md bg-preview-canvas">
                {render(item)}
                {selected ? (
                  <span className="absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check aria-hidden="true" className="size-3" strokeWidth={2.4} />
                  </span>
                ) : null}
              </div>
              <p className="mt-2 truncate px-0.5 text-xs font-semibold text-foreground">{item.name}</p>
              {caption ? <p className="truncate px-0.5 text-[10px] text-text-secondary">{caption(item)}</p> : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}
