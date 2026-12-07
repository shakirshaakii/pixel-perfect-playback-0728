import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Expand,
  Monitor,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  Smartphone,
  Undo2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { HelpMenu } from "@/components/workspace/AppShell";
import { StudioIdentityProvider, useStudio } from "@/components/StudioIdentity";
import { completeUploads, eventList, type AlbumDraft } from "@/lib/album-model";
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
  secondsPerPhoto,
  type ExperienceV2,
} from "@/lib/experience/model";
import { experienceTemplate, experienceTemplates } from "@/lib/experience/catalogue";
import { repos } from "@/lib/repos";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { ExperienceFrame, useClock } from "./Player";
import { GuestPlayer } from "./GuestPlayer";
import { useStudioHistory } from "./StudioContext";
import { ExperienceMixer } from "./audio-mixer";
import { ExperiencePanels, type Section } from "./ExperiencePanels";
import { AnimatedTile, Chip, FineTune, ToolButton } from "./redesign-ui";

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
function useFit(ratio: number) {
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
  }, [ratio]);
  return { box, size };
}
const sections: Section[] = ["intro", "slideshow", "music", "outro"];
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
  const photos = useMemo(() => studioPhotos(draft), [draft.build, draft.uploads]);
  const ctx = useMemo(
    () => ({ names: draft.title, date: draft.date, events: eventList(draft) }),
    [draft.title, draft.date, draft.events, draft.eventMode],
  );
  const { profile } = useWorkspace();
  const config = useMemo(() => {
    const result = draft.experience
      ? migrateExperience(draft.experience, ctx)
      : createRedesign(createExperience(photos, ctx, draft.build?.cover.photoId));
    return result.contactDefaults
      ? result
      : { ...result, contactDefaults: { whatsapp: profile.whatsapp } };
  }, [draft.experience, ctx, photos, draft.build?.cover.photoId, profile.whatsapp]);
  const configRef = useRef(config);
  configRef.current = config;
  useEffect(() => {
    if (config !== draft.experience) update({ experience: config });
  }, [config, draft.experience]); // eslint-disable-line react-hooks/exhaustive-deps
  const onChange = useCallback((next: ExperienceConfig) => update({ experience: next }), [update]);
  const history = useStudioHistory(config, onChange);
  const [section, setSection] = useState<Section>("intro");
  const [collapsed, setCollapsed] = useState(() => true);
  const [browse, setBrowse] = useState(false);
  const [filter, setFilter] = useState("All");
  const [pending, setPending] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [guest, setGuest] = useState<"draft" | "live" | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const [notice, setNotice] = useState("");
  const carousel = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const mixer = useMemo(() => new ExperienceMixer(), []);
  const studio = useStudio();
  const live = liveVersion(draft.experienceVersions);
  const shown = pending ? applyTemplate(config, pending) : config;
  const e = effectiveExperience(shown);
  const order = useMemo(() => slideOrder(shown, photos), [shown, photos]);
  const tl = timeline(shown, order.length);
  const sec = secondsPerPhoto(shown, order.length);
  const outroStart = tl.opening + tl.slideshow;
  const from = section === "intro" ? 0 : section === "outro" ? outroStart : tl.opening;
  const to = section === "intro" ? tl.opening : section === "outro" ? tl.total : outroStart;
  const clock = useClock(tl.total, { loopFrom: from, loopTo: Math.max(from + 0.01, to) });
  const { box, size } = useFit(device === "desktop" ? 16 / 9 : 9 / 16);
  const ticks = useMemo(
    () => eventBoundaries(order, photos, tl.opening, sec),
    [order, photos, tl.opening, sec],
  );
  const notify = useCallback((text: string) => {
    setNotice(text);
    window.setTimeout(() => setNotice(""), 4200);
  }, []);
  const jump = (time: number) => {
    clock.setTime(Math.max(0, Math.min(tl.total, time)));
    clock.setPlaying(true);
  };
  const chooseSection = (next: Section) => {
    setSection(next);
    setCollapsed(true);
    setPending(null);
    clock.setTime(next === "intro" ? 0 : next === "outro" ? outroStart : tl.opening);
    clock.setPlaying(true);
  };
  useEffect(() => {
    clock.setTime(from);
    clock.setPlaying(true);
  }, [pending]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (clock.time > tl.total) clock.setTime(from);
  }, [tl.total]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.matches("input,textarea,select")) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        event.shiftKey ? history.redo() : history.undo();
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
  }, [history, clock]);
  const music = useMemo(() => effectiveExperience(shown).music, [shown]);
  useEffect(() => {
    if (clock.playing && soundOn && !guest) void mixer.start(music, clock.time, tl.total);
    else mixer.stop();
    return () => mixer.stop();
  }, [clock.playing, soundOn, music, tl.total, guest]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (soundOn && clock.playing) mixer.sync(clock.time, tl.total);
  }, [clock.time, clock.playing, soundOn, mixer, tl.total]);
  useEffect(() => () => mixer.dispose(), [mixer]);
  const soundToggle = () => {
    if (!soundOn)
      void mixer
        .unlock()
        .then(() => setSoundOn(true))
        .catch(() => notify("Sound is unavailable. Photos will continue silently."));
    else setSoundOn(false);
  };
  const apply = (keep: boolean) => {
    if (!pending) return;
    history.set((c) => applyTemplate(c as ExperienceV2, pending, keep));
    setPending(null);
    setConfirm(false);
    setCollapsed(true);
    notify("Template applied.");
  };
  const requestApply = () => {
    if (isCustomised(config)) setConfirm(true);
    else apply(true);
  };
  const publish = () => {
    update({
      experienceVersions: publishVersion(draft.experienceVersions, config, new Date(), studio),
    });
    notify(`Experience snapshot v${draft.experienceVersions.length + 1} saved.`);
  };
  const prevSection = () =>
    chooseSection(sections[Math.max(0, sections.indexOf(section) - 1)] ?? "intro");
  const nextSection = () =>
    chooseSection(sections[Math.min(3, sections.indexOf(section) + 1)] ?? "outro");
  const currentTemplate = experienceTemplate(config.templateId);
  const changed = hasUnpublishedChanges(draft.experienceVersions, config);
  return (
    <div className="exp-workspace fixed inset-0 z-50 flex h-dvh flex-col overflow-hidden">
      <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border bg-panel px-3 md:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <ToolButton label="Back to Build" onClick={onBack}>
            <ArrowLeft />
          </ToolButton>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{draft.title || "Untitled album"}</p>
            <p className="hidden text-[10px] text-text-secondary md:block">
              Experience Studio {repos.mode === "demo" ? "· Demo mode" : ""}
            </p>
          </div>
          <span className="hidden shrink-0 rounded border border-border px-2 py-1 text-[10px] text-text-secondary sm:block">
            {live
              ? changed
                ? "Published · draft changes"
                : `Published v${live.version}`
              : "Draft"}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <HelpMenu />
          <ToolButton label="Undo" disabled={!history.canUndo} onClick={history.undo}>
            <Undo2 />
          </ToolButton>
          <ToolButton label="Redo" disabled={!history.canRedo} onClick={history.redo}>
            <Redo2 />
          </ToolButton>
          <Button
            variant="ghost"
            title="Preview full experience"
            aria-label="Preview full experience"
            className="h-9 px-2 text-xs"
            onClick={() => {
              clock.setPlaying(false);
              setGuest("draft");
            }}
          >
            <Play />
            <span className="hidden lg:inline">Preview full experience</span>
          </Button>
          <Button className="h-9 px-3 text-xs" onClick={onContinue}>
            Continue
          </Button>
        </div>
      </header>
      {stepBar ? (
        <div className="shrink-0 border-b border-border bg-panel px-4 py-2 [&_nav]:mb-0 [&_nav]:max-w-none">
          {stepBar}
        </div>
      ) : null}
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <aside
          className="order-2 flex min-h-0 flex-1 flex-col border-border bg-panel md:order-1 md:w-[38%] md:min-w-[350px] md:flex-none md:border-r"
          aria-label="Experience controls"
        >
          <div className="hidden shrink-0 border-b border-border px-4 py-3 md:block">
            {collapsed && !pending ? (
              <div className="flex items-center justify-between">
                <span className="text-xs">
                  Template: <strong className="font-medium">{currentTemplate.name}</strong>
                </span>
                <Button
                  variant="ghost"
                  className="h-7 px-2 text-xs"
                  onClick={() => setCollapsed(false)}
                >
                  Change
                </Button>
              </div>
            ) : (
              <>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-medium">Experience templates</p>
                  <Button
                    variant="ghost"
                    className="h-6 px-0 text-[11px] text-text-secondary"
                    onClick={() => setBrowse(true)}
                  >
                    Browse all 15
                  </Button>
                </div>
                <div className="flex items-center gap-1">
                  <ToolButton
                    label="Previous templates"
                    onClick={() => carousel.current?.scrollBy({ left: -310, behavior: "smooth" })}
                  >
                    <ChevronLeft />
                  </ToolButton>
                  <div
                    ref={carousel}
                    className="exp-template-strip flex min-w-0 flex-1 gap-3 overflow-x-auto py-1"
                  >
                    {experienceTemplates
                      .filter((t) => t.built)
                      .map((t) => (
                        <div key={t.id} className="w-[140px] shrink-0">
                          <AnimatedTile
                            label={t.name}
                            description={t.description}
                            selected={(pending ?? config.templateId) === t.id}
                            config={applyTemplate(config, t.id)}
                            photos={photos}
                            ctx={ctx}
                            onClick={() => setPending(t.id)}
                          />
                          <div className="mt-1 flex items-center gap-1">
                            <span
                              className={`size-2 rounded-full border border-border exp-swatch-${t.palette}`}
                            />
                            <span className="truncate text-[9px] text-text-secondary">
                              {t.tags.join(" · ")}
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                  <ToolButton
                    label="Next templates"
                    onClick={() => carousel.current?.scrollBy({ left: 310, behavior: "smooth" })}
                  >
                    <ChevronRight />
                  </ToolButton>
                </div>
              </>
            )}
          </div>
          <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-1 md:hidden">
            <span className="truncate text-[11px]">Template: {currentTemplate.name}</span>
            <Button variant="ghost" className="h-7 text-xs" onClick={() => setBrowse(true)}>
              Change · 15
            </Button>
          </div>
          {pending ? (
            <div
              className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2"
              role="status"
            >
              <span className="text-xs">Previewing {experienceTemplate(pending).name}</span>
              <div className="flex gap-1">
                <Button variant="outline" className="h-7 px-3 text-xs" onClick={requestApply}>
                  Apply
                </Button>
                <Button
                  variant="ghost"
                  className="h-7 px-3 text-xs"
                  onClick={() => setPending(null)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : null}
          <div
            role="tablist"
            aria-label="Experience sections"
            className="grid shrink-0 grid-cols-4 border-b border-border"
          >
            {sections.map((id) => (
              <Button
                key={id}
                variant="ghost"
                role="tab"
                id={`exp-tab-${id}`}
                aria-controls={`exp-panel-${id}`}
                aria-selected={section === id}
                tabIndex={section === id ? 0 : -1}
                onKeyDown={(event) => {
                  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                    event.preventDefault();
                    const at = (sections.indexOf(id) + (event.key === "ArrowRight" ? 1 : 3)) % 4;
                    const next = sections[at] ?? "intro";
                    chooseSection(next);
                    document.getElementById(`exp-tab-${next}`)?.focus();
                  }
                }}
                className={`h-11 rounded-none border-b-2 px-1 text-xs capitalize ${section === id ? "border-primary" : "border-transparent text-text-secondary"}`}
                onClick={() => chooseSection(id)}
              >
                {id}
              </Button>
            ))}
          </div>
          <div
            id={`exp-panel-${section}`}
            role="tabpanel"
            aria-labelledby={`exp-tab-${section}`}
            className="min-h-0 flex-1 overflow-y-auto px-4 py-3 max-md:py-2"
            onFocus={() => setCollapsed(true)}
          >
            <ExperiencePanels
              section={section}
              config={config}
              photos={photos}
              ctx={ctx}
              set={history.set}
              jump={jump}
              onBuild={onBack}
              notify={notify}
              total={tl.total}
              opening={tl.opening}
              outroStart={outroStart}
            />
          </div>
          <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-border px-4 py-2">
            <FineTune label="Guest settings">
              {(
                [
                  "skipIntro",
                  "replay",
                  "soundControl",
                  "fullscreen",
                  "autoEnter",
                  "allowSkip",
                ] as const
              ).map((key) => (
                <Chip
                  key={key}
                  active={config.guest[key]}
                  onClick={() =>
                    history.set((c) => ({ ...c, guest: { ...c.guest, [key]: !c.guest[key] } }))
                  }
                >
                  {
                    {
                      skipIntro: "Skip intro",
                      replay: "Replay",
                      soundControl: "Sound control",
                      fullscreen: "Fullscreen",
                      autoEnter: "Auto-enter gallery",
                      allowSkip: "Explore gallery",
                    }[key]
                  }
                </Chip>
              ))}
              <label className="grid gap-2 text-xs">
                Open automatically for first visits
                <select
                  aria-label="Auto-open visits"
                  value={config.guest.autoOpenVisits}
                  onChange={(event) =>
                    history.set((c) => ({
                      ...c,
                      guest: { ...c.guest, autoOpenVisits: Number(event.target.value) },
                    }))
                  }
                  className="h-8 rounded border border-border bg-panel px-2"
                >
                  {[1, 2, 3, 5, 10].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
            </FineTune>
            <div className="flex gap-1">
              {live ? (
                <Button
                  variant="ghost"
                  className="h-8 px-2 text-[11px]"
                  onClick={() => setGuest("live")}
                >
                  View published
                </Button>
              ) : null}
              <Button
                variant="outline"
                className="h-8 px-3 text-[11px]"
                disabled={!changed || !order.length}
                onClick={publish}
              >
                {live ? "Publish updates" : "Save published version"}
              </Button>
            </div>
          </footer>
        </aside>
        <section
          className="order-1 flex h-[36dvh] min-h-0 shrink-0 flex-col bg-background p-3 md:order-2 md:h-auto md:min-w-0 md:flex-1 md:p-6"
          aria-label="Experience preview"
        >
          <div className="mb-2 flex shrink-0 items-center justify-between">
            <p className="text-[11px] capitalize text-text-secondary">
              {pending ? "Template preview" : `${section} preview`}
            </p>
            <div className="flex items-center gap-1" role="group" aria-label="Preview device">
              <ToolButton
                label="Desktop"
                aria-pressed={device === "desktop"}
                onClick={() => setDevice("desktop")}
              >
                <Monitor />
              </ToolButton>
              <ToolButton
                label="Mobile"
                aria-pressed={device === "mobile"}
                onClick={() => setDevice("mobile")}
              >
                <Smartphone />
              </ToolButton>
              <ToolButton
                label="Fullscreen preview"
                onClick={() =>
                  void preview.current
                    ?.requestFullscreen?.()
                    .catch(() => notify("Fullscreen is unavailable in this browser."))
                }
              >
                <Expand />
              </ToolButton>
            </div>
          </div>
          <div ref={box} className="grid min-h-0 flex-1 place-items-center">
            <div
              ref={preview}
              className="exp-preview-window overflow-hidden rounded bg-panel"
              style={{ width: size.w, height: size.h }}
            >
              <ExperienceFrame
                config={shown}
                photos={photos}
                ctx={ctx}
                time={clock.time}
                className="size-full"
              />
            </div>
          </div>
          <div className="mt-3 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-0.5">
                <ToolButton
                  label={clock.playing ? "Pause" : "Play"}
                  onClick={() => clock.setPlaying(!clock.playing)}
                >
                  {clock.playing ? <Pause /> : <Play />}
                </ToolButton>
                <ToolButton label="Restart section" onClick={() => jump(from)}>
                  <RotateCcw />
                </ToolButton>
                <ToolButton label="Previous section" onClick={prevSection}>
                  <ChevronLeft />
                </ToolButton>
                <ToolButton label="Next section" onClick={nextSection}>
                  <ChevronRight />
                </ToolButton>
                <ToolButton
                  label={soundOn ? "Mute preview" : "Play preview with sound"}
                  onClick={soundToggle}
                >
                  {soundOn ? <Volume2 /> : <VolumeX />}
                </ToolButton>
              </div>
              <span className="text-[10px] tabular-nums text-text-secondary">
                {formatDuration(clock.time)} / {formatDuration(tl.total)}
              </span>
            </div>
            <div role="group" className="relative mt-1 flex h-7 gap-1" aria-label="Timeline sections">
              {(
                [
                  ["Intro", 0, tl.opening],
                  ["Slideshow", tl.opening, tl.slideshow],
                  ["Outro", outroStart, tl.outro],
                ] as const
              )
                .filter(([, , length]) => length > 0)
                .map(([label, start, length]) => (
                  <Button
                    key={label}
                    variant="outline"
                    className="relative h-7 min-w-14 basis-0 overflow-hidden rounded px-1 text-[10px]"
                    style={{ flexGrow: length }}
                    onClick={() => {
                      chooseSection(label.toLowerCase() as Section);
                      jump(start + 0.01);
                    }}
                  >
                    <span
                      className="absolute inset-y-0 left-0 bg-primary/25"
                      style={{
                        width: `${Math.max(0, Math.min(100, ((clock.time - start) / length) * 100))}%`,
                      }}
                    />
                    <span className="relative">{label}</span>
                    {label === "Slideshow"
                      ? ticks.map((tick, i) => (
                          <span
                            key={`${tick.event}-${i}`}
                            title={tick.event}
                            className="absolute bottom-0 h-1.5 w-px bg-foreground/60"
                            style={{
                              left: `${((tick.time - tl.opening) / Math.max(1, tl.slideshow)) * 100}%`,
                            }}
                          />
                        ))
                      : null}
                  </Button>
                ))}
            </div>
            <input
              aria-label="Experience playhead"
              type="range"
              min={0}
              max={Math.max(0.01, tl.total)}
              step={0.1}
              value={Math.min(clock.time, tl.total)}
              onChange={(event) => {
                const time = Number(event.target.value);
                setSection(
                  time < tl.opening ? "intro" : time >= outroStart ? "outro" : "slideshow",
                );
                clock.setTime(time);
              }}
              className="mt-1 h-2 w-full accent-primary"
            />
            {music.customUrl || music.trackId ? (
              <div role="img" aria-label="Music track" className="mt-1 h-1 rounded bg-primary/50" />
            ) : null}
          </div>
        </section>
      </div>
      <Dialog open={browse} onOpenChange={setBrowse}>
        <DialogContent className="z-[90] max-h-[85dvh] max-w-3xl overflow-y-auto bg-panel text-foreground">
          <DialogTitle>Experience templates</DialogTitle>
          <DialogDescription>15 designs · 9 available now</DialogDescription>
          <div className="flex flex-wrap gap-2">
            {["All", "Light", "Dark", "Gold", "Minimal", "Traditional", "Floral", "Cinematic"].map(
              (tag) => (
                <Chip key={tag} active={filter === tag} onClick={() => setFilter(tag)}>
                  {tag}
                </Chip>
              ),
            )}
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {experienceTemplates
              .filter((t) => filter === "All" || t.tags.some((tag) => tag === filter))
              .map((t) => (
                <div key={t.id}>
                  <AnimatedTile
                    label={t.name}
                    selected={config.templateId === t.id}
                    disabled={!t.built}
                    config={t.built ? applyTemplate(config, t.id) : config}
                    photos={photos}
                    ctx={ctx}
                    onClick={() => {
                      setPending(t.id);
                      setBrowse(false);
                      setCollapsed(false);
                    }}
                  />
                  <p className="mt-2 text-[11px] leading-4 text-text-secondary">
                    {t.built ? t.description : "Coming soon"}
                  </p>
                  {t.built ? (
                    <div className="mt-1 flex gap-1" aria-label={`${t.palette} palette`}>
                      <span className={`size-2 rounded-full exp-swatch-${t.palette}`} />
                      <span className="size-2 rounded-full bg-panel ring-1 ring-border" />
                      <span className="size-2 rounded-full bg-foreground" />
                    </div>
                  ) : null}
                </div>
              ))}
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="z-[95] bg-panel text-foreground">
          <DialogTitle>
            Apply {pending ? experienceTemplate(pending).name : "template"}?
          </DialogTitle>
          <DialogDescription>
            You have customised this experience. Photos, events and project details stay unchanged.
          </DialogDescription>
          <Button variant="outline" onClick={() => apply(true)}>
            Keep my wording and contact details
          </Button>
          <Button variant="outline" onClick={() => apply(false)}>
            Replace everything
          </Button>
          <Button variant="ghost" onClick={() => setConfirm(false)}>
            Cancel
          </Button>
        </DialogContent>
      </Dialog>
      {notice ? (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 z-[100] flex max-w-[calc(100%-24px)] -translate-x-1/2 items-center gap-3 rounded-md bg-foreground px-4 py-2 text-xs text-background"
        >
          <span>{notice}</span>
          {notice === "Template applied." ? (
            <Button
              variant="ghost"
              className="h-7 px-2 text-xs text-background"
              onClick={() => {
                history.undo();
                setNotice("Template change undone.");
              }}
            >
              Undo
            </Button>
          ) : null}
        </div>
      ) : null}
      {guest ? (
        <StudioIdentityProvider value={guest === "live" && live?.studio ? live.studio : studio}>
          <GuestPlayer
            config={guest === "live" && live ? live.config : configRef.current}
            photos={photos}
            ctx={ctx}
            label={
              guest === "live" && live ? `Published v${live.version}` : "Full experience · draft"
            }
            onClose={() => setGuest(null)}
          />
        </StudioIdentityProvider>
      ) : null}
    </div>
  );
}
