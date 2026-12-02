import { useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, GripVertical, Merge, RotateCcw, Trash2, Users } from "lucide-react";

import { Input } from "@/components/ui/input";
import { formatAlbumDate } from "@/lib/album-model";
import { findTemplate, frames, lockups } from "@/lib/build-presets";
import { findPhoto, formatDuration, livePhotos, mergePeople, type AlbumVideo, type BuildState, type Face, type Person } from "@/lib/build-model";
import { cn } from "@/lib/utils";

import { useBuild } from "./BuildContext";
import { PresetCard, Section, SmartImage, Tabs, ToggleRow } from "./primitives";
import { Framed, LockupView, VideoTile } from "./render";

function FaceCrop({ state, face, className }: { state: BuildState; face: Face | undefined; className?: string }) {
  const photo = face ? findPhoto(state, face.photoId) : undefined;
  return (
    <span className={cn("block overflow-hidden bg-preview-canvas", className)}>
      {photo && face ? <img src={photo.url} alt="" className="size-full scale-[2.2] object-cover" style={{ objectPosition: `${face.x}% ${face.y}%`, transformOrigin: `${face.x}% ${face.y}%` }} /> : null}
    </span>
  );
}

const profileFace = (person: Person) => person.faces.find((face) => face.id === person.profileFaceId) ?? person.faces[0];

/* ---------------- 5. Faces ---------------- */

export function FacesTool() {
  const { state, set, notify } = useBuild();
  const [tab, setTab] = useState<"people" | "trash">("people");
  const [openId, setOpenId] = useState<string | null>(null);
  const [merging, setMerging] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const people = state.people.filter((person) => !person.trashed);
  const trashed = state.people.filter((person) => person.trashed);
  const open = state.people.find((person) => person.id === openId && !person.trashed);
  const patchPerson = (id: string, recipe: (person: Person) => Person, key?: string) =>
    set((s) => ({ ...s, people: s.people.map((person) => (person.id === id ? recipe(person) : person)) }), key);

  if (open) {
    return (
      <div className="space-y-6">
        <button type="button" onClick={() => setOpenId(null)} className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-sm text-text-secondary hover:text-foreground">
          <ArrowLeft aria-hidden="true" className="size-4" /> All people
        </button>
        <div className="flex items-center gap-3">
          <FaceCrop state={state} face={profileFace(open)} className="size-16 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1">
            <label htmlFor="person-name" className="text-[13px] text-text-secondary">Name</label>
            <Input id="person-name" value={open.name} onChange={(event) => { const name = event.target.value; patchPerson(open.id, (person) => ({ ...person, name }), `rename-${open.id}`); }} className="h-11" />
          </div>
        </div>
        <Section title={`${open.faces.length} faces found`} helper="Set the best one as their profile, or remove a wrong match.">
          <div className="grid grid-cols-3 gap-2">
            {open.faces.map((face) => {
              const isProfile = face.id === open.profileFaceId;
              return (
                <div key={face.id} className={cn("overflow-hidden rounded-xl border", isProfile ? "border-primary ring-2 ring-primary" : "border-border")}>
                  <FaceCrop state={state} face={face} className="aspect-square" />
                  <div className="flex">
                    <button type="button" disabled={isProfile} onClick={() => patchPerson(open.id, (person) => ({ ...person, profileFaceId: face.id }))} className="min-h-9 flex-1 text-[11px] font-medium text-foreground hover:bg-background disabled:text-accent-text">
                      {isProfile ? "Profile" : "Set as profile"}
                    </button>
                    <button
                      type="button"
                      aria-label="Remove this face"
                      disabled={open.faces.length <= 1}
                      onClick={() => {
                        patchPerson(open.id, (person) => {
                          const faces = person.faces.filter((entry) => entry.id !== face.id);
                          return { ...person, faces, profileFaceId: person.profileFaceId === face.id ? (faces[0]?.id ?? "") : person.profileFaceId };
                        });
                        notify("Face removed");
                      }}
                      className="flex min-h-9 w-9 items-center justify-center border-l border-border text-text-muted hover:text-status-failed disabled:opacity-30"
                    >
                      <Trash2 aria-hidden="true" className="size-3.5" strokeWidth={1.6} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Section>
        <button
          type="button"
          onClick={() => {
            patchPerson(open.id, (person) => ({ ...person, trashed: true }));
            setOpenId(null);
            notify(`${open.name} moved to Face trash`);
          }}
          className="inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-sm text-status-failed hover:bg-background"
        >
          <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.6} /> Remove person
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Tabs label="Faces" value={tab} onChange={(value) => { setTab(value); setMerging(false); setPicked([]); }} options={[{ id: "people", name: `People (${people.length})` }, { id: "trash", name: `Face trash (${trashed.length})` }]} />

      {tab === "people" ? (
        <>
          <ToggleRow label="Let guests search by face" helper="Guests take a selfie to find their photos." checked={state.settings.faceSearch} onChange={(value) => set((s) => ({ ...s, settings: { ...s.settings, faceSearch: value } }))} />
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
            <p className="text-[13px] text-text-secondary">{merging ? "Pick 2 or more people who are the same person." : "Tap a person to see every face we found."}</p>
            <button type="button" onClick={() => { setMerging((value) => !value); setPicked([]); }} className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium text-foreground hover:border-primary">
              <Merge aria-hidden="true" className="size-3.5" strokeWidth={1.6} />
              {merging ? "Cancel" : "Merge people"}
            </button>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {people.map((person) => {
              const selected = picked.includes(person.id);
              return (
                <button
                  key={person.id}
                  type="button"
                  aria-pressed={merging ? selected : undefined}
                  onClick={() => (merging ? setPicked((current) => (selected ? current.filter((id) => id !== person.id) : [...current, person.id])) : setOpenId(person.id))}
                  className="flex min-h-11 flex-col items-center gap-1.5 rounded-xl p-1 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span className={cn("relative rounded-full p-0.5", selected ? "ring-2 ring-primary" : "")}>
                    <FaceCrop state={state} face={profileFace(person)} className="size-16 rounded-full" />
                    {merging ? <span className={cn("absolute -right-0.5 -top-0.5 size-5 rounded-full border-2 border-panel", selected ? "bg-primary" : "bg-border")} /> : null}
                  </span>
                  <span className="w-full truncate text-center text-xs font-medium text-foreground">{person.name}</span>
                  <span className="text-[11px] text-text-muted">{person.faces.length} photos</span>
                </button>
              );
            })}
          </div>
          {merging ? (
            <button
              type="button"
              disabled={picked.length < 2}
              onClick={() => {
                set((s) => ({ ...s, people: mergePeople(s.people, picked) }));
                notify(`Merged ${picked.length} people`);
                setMerging(false);
                setPicked([]);
              }}
              className="min-h-11 w-full rounded-md bg-foreground text-sm font-semibold text-background disabled:opacity-40"
            >
              Merge {picked.length >= 2 ? `${picked.length} people` : ""}
            </button>
          ) : null}
          {!people.length ? <p className="flex items-center gap-2 text-[13px] text-text-secondary"><Users aria-hidden="true" className="size-4" /> No people left. Restore someone from Face trash.</p> : null}
        </>
      ) : (
        <div className="space-y-2">
          {!trashed.length ? <p className="text-[13px] text-text-secondary">Face trash is empty.</p> : null}
          {trashed.map((person) => (
            <div key={person.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border p-2">
              <FaceCrop state={state} face={profileFace(person)} className="size-11 rounded-full" />
              <span className="min-w-0 truncate text-sm font-medium text-foreground">{person.name}</span>
              <button type="button" onClick={() => set((s) => ({ ...s, people: s.people.map((entry) => (entry.id === person.id ? { ...entry, trashed: false } : entry)) }))} className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-accent-text hover:bg-background">
                <RotateCcw aria-hidden="true" className="size-3.5" /> Mistaken? Restore
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- 6. Videos ---------------- */

function ThumbPicker({ video }: { video: AlbumVideo }) {
  const { state, set, names, draft } = useBuild();
  const [tab, setTab] = useState<"gallery" | "video">(video.thumb.kind === "gallery" ? "gallery" : "video");
  const photos = livePhotos(state);
  const time = video.thumb.kind === "frame" ? video.thumb.time : 0;
  const patch = (value: Partial<AlbumVideo>, key?: string) => set((s) => ({ ...s, videos: s.videos.map((entry) => (entry.id === video.id ? { ...entry, ...value } : entry)) }), key);
  const accent = state.customize.brandColor ?? findTemplate(state.templateId).accent;

  return (
    <div className="space-y-4 rounded-xl border border-border p-3">
      <Tabs label="Thumbnail source" value={tab} onChange={setTab} options={[{ id: "gallery", name: "From gallery" }, { id: "video", name: "From video" }]} />
      {tab === "gallery" ? (
        <div className="grid grid-cols-4 gap-1.5">
          {photos.map((photo) => (
            <PresetCard key={photo.id} selected={video.thumb.kind === "gallery" && video.thumb.photoId === photo.id} ariaLabel={`Use ${photo.name}`} className="aspect-square" onClick={() => patch({ thumb: { kind: "gallery", photoId: photo.id } })}>
              <SmartImage src={photo.url} alt={photo.name} className="size-full" />
            </PresetCard>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex h-10 overflow-hidden rounded-md">
            {Array.from({ length: 8 }, (_, index) => {
              const photo = photos[Math.floor((index / 8) * photos.length)];
              return photo ? <img key={index} src={photo.url} alt="" className="h-full min-w-0 flex-1 object-cover" style={{ objectPosition: `${(index / 7) * 100}% 40%` }} /> : null;
            })}
          </div>
          <input
            type="range"
            min={0}
            max={video.duration}
            value={time}
            aria-label="Pick a frame"
            onChange={(event) => patch({ thumb: { kind: "frame", time: Number(event.target.value) } }, `scrub-${video.id}`)}
            className="w-full accent-[var(--primary)]"
          />
          <p className="text-[13px] text-text-secondary">Frame at {formatDuration(time)} of {formatDuration(video.duration)}</p>
        </div>
      )}
      <div>
        <p className="mb-2 text-[13px] font-medium text-foreground">Text on thumbnail</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <PresetCard selected={!video.overlayLockupId} onClick={() => patch({ overlayLockupId: null })} className="w-24 shrink-0" label="None">
            <span className="block aspect-video bg-preview-canvas" />
          </PresetCard>
          {lockups.filter((lockup) => lockup.language === state.typography.language).map((lockup) => (
            <PresetCard key={lockup.id} selected={video.overlayLockupId === lockup.id} onClick={() => patch({ overlayLockupId: lockup.id })} className="w-32 shrink-0" label={lockup.name}>
              <span className="flex aspect-video items-center justify-center overflow-hidden bg-[#2B2622] px-1">
                <LockupView lockup={lockup} names={names} date={formatAlbumDate(draft.date)} base={11} style={{ color: "#FFFFFF", accent }} />
              </span>
            </PresetCard>
          ))}
        </div>
      </div>
    </div>
  );
}

export function VideosTool() {
  const { state, names, draft } = useBuild();
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <div className="space-y-6">
      <Section title="Videos" helper="Sample films shown until you upload your own. Pick the frame couples see first.">
        <div className="space-y-4">
          {state.videos.map((video) => (
            <div key={video.id} className="space-y-3">
              <div className="grid grid-cols-[112px_minmax(0,1fr)] items-center gap-3">
                <div className="aspect-video overflow-hidden rounded-lg"><VideoTile state={state} video={video} names={names} date={formatAlbumDate(draft.date)} narrow /></div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{video.name}</p>
                  <p className="text-[13px] text-text-secondary">{formatDuration(video.duration)}</p>
                  <button type="button" aria-expanded={openId === video.id} onClick={() => setOpenId(openId === video.id ? null : video.id)} className="mt-1 min-h-9 text-[13px] font-medium text-accent-text underline-offset-2 hover:underline">
                    {openId === video.id ? "Done" : "Choose thumbnail"}
                  </button>
                </div>
              </div>
              {openId === video.id ? <ThumbPicker video={video} /> : null}
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}

/* ---------------- 7. Highlights + Frames ---------------- */

export function HighlightsTool() {
  const { state, set } = useBuild();
  const [dragId, setDragId] = useState<string | null>(null);
  const cover = findPhoto(state, state.cover.photoId);
  const accent = state.customize.brandColor ?? findTemplate(state.templateId).accent;

  const move = (id: string, to: number) =>
    set((s) => {
      const list = [...s.videos];
      const from = list.findIndex((video) => video.id === id);
      if (from === -1 || to < 0 || to >= list.length || from === to) return s;
      const [item] = list.splice(from, 1);
      if (item) list.splice(to, 0, item);
      return { ...s, videos: list };
    });

  return (
    <div className="space-y-7">
      <Section title="Highlights row" helper="Pinned films sit at the top of the gallery, apart from photos. Drag to reorder.">
        <ul className="space-y-2">
          {state.videos.map((video, index) => (
            <li
              key={video.id}
              draggable
              onDragStart={() => setDragId(video.id)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => { if (dragId) move(dragId, index); setDragId(null); }}
              className={cn("grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-2 rounded-xl border bg-panel p-2", dragId === video.id ? "border-primary" : "border-border")}
            >
              <GripVertical aria-hidden="true" className="size-4 cursor-grab text-text-muted" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-foreground">{video.name}</span>
                <span className="text-[11px] text-text-muted">{video.highlighted ? "In highlights" : "Not pinned"}</span>
              </span>
              <span className="flex">
                <button type="button" aria-label={`Move ${video.name} up`} disabled={index === 0} onClick={() => move(video.id, index - 1)} className="flex size-9 items-center justify-center rounded-md text-text-secondary hover:bg-background disabled:opacity-30"><ArrowUp aria-hidden="true" className="size-4" /></button>
                <button type="button" aria-label={`Move ${video.name} down`} disabled={index === state.videos.length - 1} onClick={() => move(video.id, index + 1)} className="flex size-9 items-center justify-center rounded-md text-text-secondary hover:bg-background disabled:opacity-30"><ArrowDown aria-hidden="true" className="size-4" /></button>
              </span>
              <ToggleSwitch label={`Pin ${video.name}`} checked={video.highlighted} onChange={(value) => set((s) => ({ ...s, videos: s.videos.map((entry) => (entry.id === video.id ? { ...entry, highlighted: value } : entry)) }))} />
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Frame style" helper="Applies to highlights and the cover, like a printed album.">
        <div className="grid grid-cols-2 gap-3">
          {frames.map((frame) => (
            <PresetCard key={frame.id} selected={state.frameId === frame.id} label={frame.name} onClick={() => set((s) => ({ ...s, frameId: frame.id }))}>
              <span className="flex aspect-square items-center justify-center bg-preview-canvas p-4">
                <Framed frameId={frame.id} accent={accent} className="aspect-[4/5] w-full">
                  {cover ? <img src={cover.url} alt="" className="size-full object-cover" /> : <span className="ds-skeleton block size-full" />}
                </Framed>
              </span>
            </PresetCard>
          ))}
        </div>
      </Section>
    </div>
  );
}

function ToggleSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none", checked ? "bg-primary" : "bg-border")}>
      <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none", checked ? "translate-x-[22px]" : "translate-x-0.5")} />
    </button>
  );
}
