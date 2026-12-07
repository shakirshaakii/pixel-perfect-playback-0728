import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Expand,
  Flag,
  Images,
  LayoutTemplate,
  Monitor,
  Music,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Type,
  Undo2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { HelpMenu } from "@/components/workspace/AppShell";
import { StudioIdentityProvider, useStudio } from "@/components/StudioIdentity";
import { completeUploads, eventList, formatAlbumDate, type AlbumDraft } from "@/lib/album-model";
import { formatDuration } from "@/lib/build-model";
import {
  createExperience,
  hasUnpublishedChanges,
  liveVersion,
  publishVersion,
  slideOrder,
  timeline,
  type ExperienceConfig,
  type StudioPhoto,
} from "@/lib/experience-model";
import {
  applyTemplate,
  createRedesign,
  effectiveExperience,
  eventBoundaries,
  isCustomised,
  migrateExperience,
  photoAt,
  secondsPerPhoto,
  withAudioTimeline,
  withFocalPoints,
  type ContentField,
  type ExperienceV2,
} from "@/lib/experience/model";
import { deleteClip, emptyAudio, splitClip, type AudioTimeline } from "@/lib/experience/audio";
import { experienceTemplate } from "@/lib/experience/catalogue";
import { repos } from "@/lib/repos";
import { cn } from "@/lib/utils";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { ExperienceFrame, useClock } from "./Player";
import { GuestPlayer } from "./GuestPlayer";
import { useStudioHistory } from "./StudioContext";
import { ClipMixer } from "./audio-mixer";
import { IntroPanel, OutroPanel, SlideshowPanel, type PanelProps } from "./ExperiencePanels";
import { ContentPanel, GuestPanel, MusicPanel, TemplatesPanel, newClipId } from "./ExperienceTools";
import { ExperienceTimeline } from "./ExperienceTimeline";

export function studioPhotos(draft: AlbumDraft): StudioPhoto[] {
  if (draft.build)
    return draft.build.photos
      .filter((p) => !p.trashed)
      .map((p) => ({
        ...p,
        focalX: p.id === draft.build?.cover.photoId ? draft.build.cover.focalX : 50,
        focalY: p.id === draft.build?.cover.photoId ? draft.build.cover.focalY : 50,
      }));
  const events = eventList(draft);
  return completeUploads(draft).map((p, i) => ({
    id: p.id,
    url: p.url,
    event: events[i % Math.max(1, events.length)] ?? "Wedding",
    quality: 0,
    moment: null,
    group: "couple",
    favourite: false,
  }));
}

const ICON = { className: "size-5", strokeWidth: 1.5, "aria-hidden": true } as const;
type Item = "templates" | "content" | "intro" | "slideshow" | "music" | "outro" | "guest";
const items: { id: Item; label: string; icon: typeof Type }[] = [
  { id: "templates", label: "Templates", icon: LayoutTemplate },
  { id: "content", label: "Content", icon: Type },
  { id: "intro", label: "Intro", icon: Clapperboard },
  { id: "slideshow", label: "Slideshow", icon: Images },
  { id: "music", label: "Music", icon: Music },
  { id: "outro", label: "Outro", icon: Flag },
  { id: "guest", label: "Guest controls", icon: SlidersHorizontal },
];

function useWidth(): number {
  const [width, setWidth] = useState(1280);
  useEffect(() => {
    const update = () => setWidth(window.innerWidth);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return width;
}
function useFit(ratio: number, layout: unknown) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      const w = Math.min(width, height * ratio);
      setSize({ w, h: w / ratio });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ratio, layout]);
  return { box, size };
}
function IconButton({ label, onClick, disabled, children, className, pressed }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode; className?: string | undefined; pressed?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={pressed} disabled={disabled} onClick={onClick} className={cn("flex size-10 shrink-0 items-center justify-center rounded-md text-text-secondary hover:text-foreground disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-ring", className)}>
      {children}
    </button>
  );
}

export function ExperienceStudio({
  draft,
  update,
  onContinue,
  onBack,
  stepBar,
}: {
  draft: AlbumDraft;
  update: (patch: Partial<AlbumDraft>) => void;
  onContinue: () => void;
  onBack: () => void;
  stepBar?: ReactNode;
}) {
  const photos = useMemo(() => studioPhotos(draft), [draft.build, draft.uploads]); // eslint-disable-line react-hooks/exhaustive-deps
  const ctx = useMemo(
    () => ({ names: draft.title, date: draft.date, events: eventList(draft) }),
    [draft.title, draft.date, draft.events, draft.eventMode], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const { profile, saving } = useWorkspace();
  const config = useMemo(() => {
    let result: ExperienceV2 = draft.experience
      ? migrateExperience(draft.experience, ctx)
      : createRedesign(createExperience(photos, ctx, draft.build?.cover.photoId));
    if (!result.audio) result = withAudioTimeline(result, timeline(result, slideOrder(result, photos).length).total);
    return result.contactDefaults ? result : { ...result, contactDefaults: { whatsapp: profile.whatsapp } };
  }, [draft.experience, ctx, photos, draft.build?.cover.photoId, profile.whatsapp]);
  useEffect(() => {
    if (config !== draft.experience) update({ experience: config });
  }, [config, draft.experience]); // eslint-disable-line react-hooks/exhaustive-deps
  const onChange = useCallback((next: ExperienceConfig) => update({ experience: next }), [update]);
  const history = useStudioHistory(config, onChange);
  const width = useWidth();
  const mobile = width < 768;
  const narrow = width < 1180;
  const [item, setItem] = useState<Item>("templates");
  const [contentField, setContentField] = useState<ContentField | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [guest, setGuest] = useState<"draft" | "live" | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [notice, setNotice] = useState<{ text: string; undo?: boolean } | null>(null);
  const [selectedClip, setSelectedClip] = useState<string | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<number | null>(null);
  const [loop, setLoop] = useState<{ from: number; to: number } | null>(null);
  const studio = useStudio();
  const live = liveVersion(draft.experienceVersions);
  const e = effectiveExperience(config);
  const order = useMemo(() => slideOrder(config, photos), [config, photos]);
  const tl = timeline(config, order.length);
  const sec = secondsPerPhoto(config, order.length);
  const outroStart = tl.opening + tl.slideshow;
  const clock = useClock(tl.total, loop ? { loopFrom: loop.from, loopTo: Math.max(loop.from + 0.05, loop.to) } : {});
  const { box, size } = useFit(device === "desktop" ? 16 / 9 : 9 / 16, mobile);
  const focused = useMemo(() => withFocalPoints(photos, config.focal), [photos, config.focal]);
  const byId = useMemo(() => new Map(focused.map((p) => [p.id, p])), [focused]);
  const boundaries = useMemo(() => eventBoundaries(order, photos, tl.opening, sec), [order, photos, tl.opening, sec]);
  const audio = config.audio ?? emptyAudio();
  const noticeTimer = useRef<number | null>(null);
  const notify = useCallback((text: string, undo = false) => {
    setNotice({ text, undo });
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 5000);
  }, []);
  const mixer = useMemo(() => new ClipMixer((name) => notify(`${name} could not play. The preview continues silently.`)), [notify]);
  const seek = useCallback(
    (time: number, scrubbing = false) => {
      const t = Math.max(0, Math.min(tl.total, time));
      if (scrubbing) clock.setPlaying(false);
      if (loop && (t < loop.from || t > loop.to)) setLoop(null);
      clock.setTime(t);
    },
    [clock, tl.total, loop],
  );
  const range = (s: "intro" | "slideshow" | "outro") =>
    s === "intro" ? { from: 0, to: tl.opening } : s === "outro" ? { from: outroStart, to: tl.total } : { from: tl.opening, to: outroStart };
  const previewSection = (s: "intro" | "slideshow" | "outro") => {
    const r = range(s);
    if (r.to - r.from <= 0) {
      notify(`This experience has no ${s}.`);
      return;
    }
    setLoop(r);
    clock.setTime(r.from + 0.01);
    clock.setPlaying(true);
  };
  const choose = (next: Item) => {
    setItem(next);
    if (next === "intro" || next === "slideshow" || next === "outro") previewSection(next);
    else setLoop(null);
  };
  const step = (dir: 1 | -1) => {
    const t = clock.time;
    if (t < tl.opening) return seek(dir > 0 ? tl.opening + 0.01 : 0);
    if (t >= outroStart) return seek(dir > 0 ? tl.total : Math.max(tl.opening, outroStart - sec) + 0.01);
    const index = photoAt(t, tl.opening, sec, order.length) + dir;
    setSelectedPhoto(Math.max(0, Math.min(order.length - 1, index)));
    if (index < 0) return seek(0);
    if (index >= order.length) return seek(outroStart + 0.01);
    seek(tl.opening + index * sec + 0.01);
  };
  const setAudio = useCallback(
    (fn: (a: AudioTimeline) => AudioTimeline, key?: string) =>
      history.set((c) => ({ ...c, audio: fn(c.audio ?? emptyAudio()) }), key),
    [history],
  );
  // Keyboard: Space, S, Delete, ←/→, Ctrl+Z / Ctrl+Y.
  const keyState = useRef({ selectedClip, time: clock.time, playing: clock.playing });
  keyState.current = { selectedClip, time: clock.time, playing: clock.playing };
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input,textarea,select,[contenteditable=true]") || guest || fullscreen) return;
      const mod = event.metaKey || event.ctrlKey;
      if (mod && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) history.redo();
        else history.undo();
      } else if (mod && event.key.toLowerCase() === "y") {
        event.preventDefault();
        history.redo();
      } else if (mod) return;
      else if (event.key === " " && !target?.closest("button,[role=button],a")) {
        event.preventDefault();
        clock.setPlaying(!keyState.current.playing);
      } else if (event.key.toLowerCase() === "s" && keyState.current.selectedClip) {
        event.preventDefault();
        const id = keyState.current.selectedClip;
        setAudio((a) => splitClip(a, id, keyState.current.time, newClipId()));
      } else if ((event.key === "Delete" || event.key === "Backspace") && keyState.current.selectedClip) {
        event.preventDefault();
        const id = keyState.current.selectedClip;
        setAudio((a) => deleteClip(a, id));
        setSelectedClip(null);
      } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        if (target?.closest("[role=tab],[role=slider]")) return;
        event.preventDefault();
        step(event.key === "ArrowRight" ? 1 : -1);
      }
    };
    const hide = () => {
      if (document.hidden) clock.setPlaying(false);
    };
    window.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", hide);
    };
  }); // re-bound each render so step() sees current timing
  useEffect(() => {
    if (clock.playing && soundOn && !guest && !fullscreen) mixer.start(audio, clock.time, tl.total);
    else mixer.stop();
    return () => mixer.stop();
  }, [clock.playing, soundOn, audio, tl.total, guest, fullscreen]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (soundOn && clock.playing) mixer.sync(clock.time);
  }, [clock.time, clock.playing, soundOn, mixer]);
  useEffect(() => () => mixer.dispose(), [mixer]);
  useEffect(() => {
    if (clock.time > tl.total) clock.setTime(0);
  }, [tl.total]); // eslint-disable-line react-hooks/exhaustive-deps
  const soundToggle = () => {
    if (!soundOn)
      void mixer
        .unlock()
        .then(() => setSoundOn(true))
        .catch(() => notify("Sound is unavailable. Photos continue silently."));
    else setSoundOn(false);
  };
  const apply = (id: string, keep: boolean) => {
    history.set((c) => applyTemplate(c as ExperienceV2, id, keep));
    setPending(null);
    notify(`${experienceTemplate(id).name} applied.`, true);
    clock.setTime(0);
    setLoop(null);
    clock.setPlaying(true);
  };
  const pick = (id: string) => {
    const t = experienceTemplate(id);
    if (!t.built || t.id !== id || id === config.templateId) return;
    if (isCustomised(config)) setPending(id);
    else apply(id, true);
  };
  const templatePreviews = useMemo(() => new Map<string, ExperienceConfig>(), [config]);
  const previewFor = (id: string) => {
    const hit = templatePreviews.get(id);
    if (hit) return hit;
    const next = applyTemplate(config, id);
    templatePreviews.set(id, next);
    return next;
  };
  const publish = () => {
    update({ experienceVersions: publishVersion(draft.experienceVersions, config, new Date(), studio) });
    notify(`Experience v${draft.experienceVersions.length + 1} published to guests.`);
  };
  const changed = hasUnpublishedChanges(draft.experienceVersions, config);
  const enabled = e.enabled;
  const onPreviewClick = (event: React.MouseEvent) => {
    const target = event.target as HTMLElement;
    if (target.closest("a")) event.preventDefault();
    const field = target.closest<HTMLElement>("[data-content-field]")?.dataset["contentField"] as ContentField | undefined;
    if (field) {
      clock.setPlaying(false);
      setItem("content");
      setContentField(field);
    }
  };
  const panelProps: PanelProps = {
    config,
    photos,
    ctx,
    set: history.set,
    preview: previewSection,
    onBuild: onBack,
    onContent: () => setItem("content"),
    notify,
    total: tl.total,
    opening: tl.opening,
    outroStart,
    slides: order.length,
  };
  const options =
    item === "templates" ? (
      <TemplatesPanel config={config} photos={photos} ctx={ctx} onPick={pick} preview={previewFor} />
    ) : item === "content" ? (
      <ContentPanel config={config} ctx={ctx} set={history.set} selected={contentField} onSelect={setContentField} />
    ) : item === "intro" ? (
      <IntroPanel {...panelProps} />
    ) : item === "slideshow" ? (
      <SlideshowPanel {...panelProps} />
    ) : item === "outro" ? (
      <OutroPanel {...panelProps} />
    ) : item === "music" ? (
      <MusicPanel config={config} set={history.set} time={clock.time} total={tl.total} selectedClip={selectedClip} onSelectClip={setSelectedClip} notify={notify} />
    ) : (
      <GuestPanel config={config} set={history.set} />
    );
  const focusPhoto = selectedPhoto !== null ? byId.get(order[selectedPhoto] ?? "") : undefined;
  const timelineNode = (
    <ExperienceTimeline
      time={clock.time}
      playing={clock.playing}
      onPlay={() => clock.setPlaying(!clock.playing)}
      onSeek={seek}
      onRestart={() => seek(loop ? loop.from : 0)}
      onStep={step}
      opening={tl.opening}
      slideshow={tl.slideshow}
      outro={tl.outro}
      seconds={sec}
      order={order}
      byId={byId}
      boundaries={boundaries}
      audio={audio}
      setAudio={setAudio}
      selectedClip={selectedClip}
      onSelectClip={(id) => {
        setSelectedClip(id);
        if (id) setItem("music");
      }}
      selectedPhoto={selectedPhoto}
      onSelectPhoto={setSelectedPhoto}
      onSegment={(s) => {
        setItem(s);
        previewSection(s);
      }}
      soundOn={soundOn}
      onSound={soundToggle}
      compact={mobile}
    />
  );
  const header = (
    <header className="grid h-16 shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-panel px-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:px-4">
      <div className="flex min-w-0 items-center gap-2">
        <IconButton label="Back to Build" onClick={onBack}><ArrowLeft {...ICON} /></IconButton>
        <div className="min-w-0">
          <p className="truncate text-base font-medium text-foreground">{draft.title || "Untitled album"}</p>
          <p className="truncate text-xs text-text-secondary">
            {draft.date ? formatAlbumDate(draft.date) : ""}
            <span className="hidden sm:inline">{draft.date ? " · " : ""}{saving ? "Saving…" : repos.mode === "demo" ? "Saved on this device" : "Saved"}</span>
          </p>
        </div>
        <span className="hidden shrink-0 rounded-full border border-border px-2 py-0.5 text-xs text-text-secondary sm:inline">
          {live ? (changed ? `v${live.version} live · draft changes` : `Published v${live.version}`) : "Draft"}
        </span>
      </div>
      <p className="hidden text-[13px] text-text-secondary md:block">Experience · 4 of 5</p>
      <div className="flex shrink-0 items-center justify-end gap-1">
        <HelpMenu />
        <IconButton label="Undo" onClick={history.undo} disabled={!history.canUndo}><Undo2 {...ICON} /></IconButton>
        <IconButton label="Redo" onClick={history.redo} disabled={!history.canRedo}><Redo2 {...ICON} /></IconButton>
        <button
          type="button"
          onClick={() => {
            clock.setPlaying(false);
            setGuest("draft");
          }}
          aria-label="Preview"
          className="flex min-h-10 items-center px-2 text-sm text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring md:px-3"
        >
          <Play className="size-5 sm:hidden" strokeWidth={1.5} aria-hidden="true" />
          <span className="hidden sm:inline">Preview</span>
        </button>
        <button type="button" onClick={onContinue} className="ml-1 h-10 shrink-0 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:px-5">
          Continue
        </button>
      </div>
    </header>
  );
  const enabledSwitch = (
    <label className="flex items-center justify-between gap-3 px-6 py-3 text-sm max-md:px-3 max-md:py-2">
      <span>
        Experience: <strong className="font-medium">{enabled ? "On" : "Off"}</strong>
      </span>
      <input
        type="checkbox"
        role="switch"
        aria-label="Experience on or off"
        checked={enabled}
        onChange={() => {
          history.set((c) => ({ ...c, enabled: !enabled }));
          notify(enabled ? "Experience off. Guests open the album straight to the gallery; your settings are kept." : "Experience on.");
        }}
        className="size-4 accent-primary"
      />
    </label>
  );
  const publishBox = (
    <div className="grid gap-2 border-t border-border px-6 py-3 max-md:px-3">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[11px] text-text-secondary">
          {live ? (changed ? "Guests still see the last published version." : `Guests see v${live.version}.`) : "Not published to guests yet."}
        </p>
        {live ? (
          <button type="button" onClick={() => setGuest("live")} className="shrink-0 text-[12px] text-accent-text underline-offset-4 hover:underline">
            View published
          </button>
        ) : null}
      </div>
      <Button variant="outline" className="h-9 text-xs" disabled={!changed || (!order.length && enabled)} onClick={publish}>
        {live ? "Publish updates" : "Publish experience"}
      </Button>
    </div>
  );
  const previewNode = (
    <div ref={box} className="grid min-h-0 flex-1 place-items-center">
      <div
        className={cn("exp-preview-window relative overflow-hidden bg-panel", device === "mobile" ? "rounded-[22px] border-4 border-foreground" : "rounded")}
        style={{ width: size.w, height: size.h }}
        onClickCapture={onPreviewClick}
      >
        <ExperienceFrame config={config} photos={photos} ctx={ctx} time={clock.time} className={cn("size-full", !enabled && "opacity-40")} />
        {!enabled ? (
          <p className="absolute inset-x-4 top-1/2 -translate-y-1/2 rounded bg-panel/95 px-3 py-2 text-center text-xs text-foreground">
            Experience is off. Guests open the album straight to the gallery.
          </p>
        ) : null}
      </div>
    </div>
  );
  return (
    <div className="exp-workspace fixed inset-0 z-50 flex h-dvh flex-col overflow-hidden bg-background">
      {header}
      {stepBar && !mobile ? (
        <div className="shrink-0 border-b border-border bg-panel px-4 py-1.5 [&_nav]:mb-0 [&_nav]:max-w-none [&_span.mb-2]:mb-1">{stepBar}</div>
      ) : null}
      {mobile ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <section aria-label="Experience preview" className="flex h-[30dvh] min-h-0 shrink-0 flex-col bg-background p-2">
            {previewNode}
            <div className="flex shrink-0 justify-center gap-1" role="group" aria-label="Preview device">
              <IconButton label="Desktop" pressed={device === "desktop"} onClick={() => setDevice("desktop")} className="size-8"><Monitor className="size-4" /></IconButton>
              <IconButton label="Mobile" pressed={device === "mobile"} onClick={() => setDevice("mobile")} className="size-8"><Smartphone className="size-4" /></IconButton>
              <IconButton label="Full screen" onClick={() => setFullscreen(true)} className="size-8"><Expand className="size-4" /></IconButton>
            </div>
          </section>
          <div className="h-[176px] shrink-0 border-y border-border">{timelineNode}</div>
          <nav aria-label="Experience items" className={cn("flex shrink-0 gap-1.5 overflow-x-auto border-b border-border bg-panel px-2 py-2", !enabled && "opacity-50")}>
            {items.map((entry) => (
              <button key={entry.id} type="button" aria-pressed={item === entry.id} onClick={() => choose(entry.id)} className={cn("flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs", item === entry.id ? "border-primary text-foreground" : "border-border text-text-secondary")}>
                <entry.icon className="size-3.5" aria-hidden="true" />
                {entry.label}
              </button>
            ))}
          </nav>
          <section aria-label={`${items.find((i) => i.id === item)?.label} options`} className="min-h-0 flex-1 overflow-y-auto rounded-t-xl bg-panel">
            {enabledSwitch}
            <div className="border-t border-border p-4">{options}</div>
            {publishBox}
          </section>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1">
          <aside aria-label="Experience tools" className={cn("flex shrink-0 flex-col border-r border-border bg-panel", narrow ? "w-16" : "w-80")}>
            {!narrow ? (
              <div className="aspect-video w-full shrink-0 overflow-hidden bg-background" aria-hidden="true">
                <ExperienceFrame config={config} photos={photos} ctx={ctx} time={clock.time} className={cn("pointer-events-none size-full", !enabled && "opacity-40")} />
              </div>
            ) : null}
            {!narrow ? <div className="border-b border-border">{enabledSwitch}</div> : null}
            <nav aria-label="Experience" className={cn("min-h-0 flex-1 overflow-y-auto py-3", !enabled && "opacity-50")}>
              {!narrow ? <p className="px-6 pb-1 text-[11px] uppercase tracking-[0.08em] text-text-secondary">Experience</p> : null}
              <ul>
                {items.map((entry) => {
                  const active = entry.id === item;
                  return (
                    <li key={entry.id}>
                      <button type="button" aria-current={active ? "page" : undefined} aria-label={narrow ? entry.label : undefined} title={narrow ? entry.label : undefined} onClick={() => choose(entry.id)} className={cn("flex h-11 w-full items-center gap-3 text-[15px]", narrow ? "justify-center" : "px-6", " text-foreground hover:bg-background focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring", active && "bg-background")}>
                        <entry.icon {...ICON} className={cn("size-5", active ? "text-foreground" : "text-text-secondary")} />
                        {!narrow ? entry.label : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
            {!narrow ? publishBox : null}
          </aside>
          <section aria-label={`${items.find((i) => i.id === item)?.label} options`} className={cn("shrink-0 overflow-y-auto border-r border-border bg-panel", narrow ? "w-[340px]" : "w-[400px]")}>
            {narrow ? <div className="border-b border-border">{enabledSwitch}</div> : null}
            <div className="p-6">{options}</div>
            {narrow ? publishBox : null}
          </section>
          <main className="flex min-w-0 flex-1 flex-col">
            <div className="relative flex min-h-0 flex-1 flex-col px-8 pb-1 pt-8">
              <IconButton label="Full screen" onClick={() => setFullscreen(true)} className="absolute right-2 top-2"><Expand {...ICON} /></IconButton>
              {previewNode}
              <div className="flex shrink-0 items-center justify-center gap-1 pt-1" role="group" aria-label="Preview device">
                <IconButton label="Desktop" pressed={device === "desktop"} onClick={() => setDevice("desktop")} className={device === "desktop" ? "text-foreground" : undefined}><Monitor {...ICON} /></IconButton>
                <IconButton label="Mobile" pressed={device === "mobile"} onClick={() => setDevice("mobile")} className={device === "mobile" ? "text-foreground" : undefined}><Smartphone {...ICON} /></IconButton>
              </div>
              {focusPhoto && selectedPhoto !== null ? (
                <FocusPoint
                  photo={focusPhoto}
                  index={selectedPhoto}
                  time={tl.opening + selectedPhoto * sec}
                  onChange={(x, y) => history.set((c) => ({ ...c, focal: { ...(c.focal ?? {}), [focusPhoto.id]: { x, y } } }), `focal-${focusPhoto.id}`)}
                  onClose={() => setSelectedPhoto(null)}
                />
              ) : null}
            </div>
            <div className="h-[180px] shrink-0 border-t border-border">{timelineNode}</div>
          </main>
        </div>
      )}
      <Dialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent className="z-[95] bg-panel text-foreground">
          <DialogTitle>Apply {pending ? experienceTemplate(pending).name : "template"}?</DialogTitle>
          <DialogDescription>
            You have customised this experience. Photos, videos, events, names, date, logo and contact details never change.
          </DialogDescription>
          <Button onClick={() => pending && apply(pending, true)}>Keep my wording and contact details</Button>
          <Button variant="outline" onClick={() => pending && apply(pending, false)}>Replace everything</Button>
          <Button variant="ghost" onClick={() => setPending(null)}>Cancel</Button>
        </DialogContent>
      </Dialog>
      {notice ? (
        <div role="status" className="fixed inset-x-4 top-[72px] z-[100] mx-auto flex max-w-md items-center gap-3 rounded-lg bg-foreground px-4 py-2 text-sm text-background">
          <span className="min-w-0 flex-1">{notice.text}</span>
          {notice.undo ? (
            <button
              type="button"
              className="min-h-9 rounded-md px-2 font-medium text-primary"
              onClick={() => {
                history.undo();
                setNotice({ text: "Template change undone." });
              }}
            >
              Undo
            </button>
          ) : null}
        </div>
      ) : null}
      {fullscreen ? (
        <FullScreen
          onClose={() => setFullscreen(false)}
          playing={clock.playing}
          onPlay={() => clock.setPlaying(!clock.playing)}
          onRestart={() => seek(0)}
          onStep={step}
          label={`${formatDuration(clock.time)} / ${formatDuration(tl.total)}`}
        >
          <ExperienceFrame config={config} photos={photos} ctx={ctx} time={clock.time} className="size-full" />
        </FullScreen>
      ) : null}
      {guest ? (
        <StudioIdentityProvider value={guest === "live" && live?.studio ? live.studio : studio}>
          <GuestPlayer
            config={guest === "live" && live ? live.config : config}
            photos={photos}
            ctx={ctx}
            label={guest === "live" ? `Published v${live?.version ?? ""}` : "Draft preview · full experience"}
            onClose={() => setGuest(null)}
          />
        </StudioIdentityProvider>
      ) : null}
    </div>
  );
}

function FocusPoint({ photo, index, time, onChange, onClose }: { photo: StudioPhoto; index: number; time: number; onChange: (x: number, y: number) => void; onClose: () => void }) {
  const [open, setOpen] = useState(false);
  const area = useRef<HTMLDivElement>(null);
  const place = (clientX: number, clientY: number) => {
    const rect = area.current?.getBoundingClientRect();
    if (!rect) return;
    onChange(
      Math.round(Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100))),
      Math.round(Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100))),
    );
  };
  return (
    <div className="absolute bottom-2 left-3 z-10 grid gap-2 rounded-md border border-border bg-panel p-2 text-[11px] shadow-sm">
      <div className="flex items-center gap-2">
        <span>
          Photo {index + 1} · {formatDuration(time)}
        </span>
        <button type="button" className="text-accent-text underline-offset-4 hover:underline" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          Set focus point
        </button>
        <button type="button" aria-label="Close photo details" onClick={onClose} className="text-text-secondary hover:text-foreground">
          <X className="size-3.5" />
        </button>
      </div>
      {open ? (
        <div
          ref={area}
          role="slider"
          tabIndex={0}
          aria-label="Focus point"
          aria-valuetext={`${photo.focalX ?? 50}% across, ${photo.focalY ?? 50}% down`}
          className="relative w-48 cursor-crosshair touch-none overflow-hidden rounded"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            place(event.clientX, event.clientY);
          }}
          onPointerMove={(event) => {
            if (event.buttons) place(event.clientX, event.clientY);
          }}
          onKeyDown={(event) => {
            const x = photo.focalX ?? 50;
            const y = photo.focalY ?? 50;
            const d = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[event.key];
            if (d) {
              event.preventDefault();
              event.stopPropagation();
              onChange(Math.max(0, Math.min(100, x + (d[0] ?? 0))), Math.max(0, Math.min(100, y + (d[1] ?? 0))));
            }
          }}
        >
          <img src={photo.url} alt="" draggable={false} className="pointer-events-none block w-full" />
          <span className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow" style={{ left: `${photo.focalX ?? 50}%`, top: `${photo.focalY ?? 50}%` }} />
        </div>
      ) : null}
    </div>
  );
}

function FullScreen({ children, onClose, playing, onPlay, onRestart, onStep, label }: { children: ReactNode; onClose: () => void; playing: boolean; onPlay: () => void; onRestart: () => void; onStep: (d: 1 | -1) => void; label: string }) {
  const area = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const w = Math.min(r.width, (r.height * 16) / 9);
      setSize({ w, h: (w * 9) / 16 });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    close.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === " ") {
        event.preventDefault();
        onPlay();
      }
      if (event.key === "ArrowRight") onStep(1);
      if (event.key === "ArrowLeft") onStep(-1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose, onPlay, onStep]);
  return (
    <div role="dialog" aria-modal="true" aria-label="Full screen preview" className="dark fixed inset-0 z-[70] flex flex-col bg-black text-white">
      <button ref={close} type="button" aria-label="Close full screen" onClick={onClose} className="absolute right-4 top-4 z-10 flex size-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white">
        <X className="size-5" />
      </button>
      <div ref={area} className="grid min-h-0 flex-1 place-items-center p-4">
        <div style={{ width: size.w, height: size.h }}>{children}</div>
      </div>
      <div className="flex shrink-0 items-center justify-center gap-2 pb-5">
        <button type="button" aria-label="Previous photo" onClick={() => onStep(-1)} className="grid size-10 place-items-center rounded-full bg-white/10"><ChevronLeft className="size-4" /></button>
        <button type="button" aria-label={playing ? "Pause" : "Play"} onClick={onPlay} className="grid size-11 place-items-center rounded-full bg-white/15">{playing ? <Pause className="size-5" /> : <Play className="size-5" />}</button>
        <button type="button" aria-label="Next photo" onClick={() => onStep(1)} className="grid size-10 place-items-center rounded-full bg-white/10"><ChevronRight className="size-4" /></button>
        <button type="button" aria-label="Restart" onClick={onRestart} className="grid size-10 place-items-center rounded-full bg-white/10"><RotateCcw className="size-4" /></button>
        <span className="ml-2 text-xs tabular-nums text-white/80">{label}</span>
      </div>
    </div>
  );
}
