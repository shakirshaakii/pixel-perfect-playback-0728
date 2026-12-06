import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Expand, Monitor, Pause, Play, Redo2, RotateCcw, Smartphone, Undo2, Volume2, VolumeX, Wand2, X } from "lucide-react";
import { HelpMenu } from "@/components/workspace/AppShell";

import { completeUploads, eventList, type AlbumDraft } from "@/lib/album-model";
import { coupleNames, formatDuration } from "@/lib/build-model";
import {
  OPENING_SECONDS, STUDIO_STEPS, buildItForMe, checklist, createExperience, hasUnpublishedChanges, layoutWarnings, liveVersion, paceSeconds, progress, publishVersion, slideOrder, timeline,
  type ExperienceConfig, type StudioPhoto,
} from "@/lib/experience-model";
import { GuestPlayer } from "./GuestPlayer";
import { StudioIdentityProvider, useStudio } from "@/components/StudioIdentity";
import { ExperienceFrame, useClock } from "./Player";
import { StudioSound } from "./sound";
import { StepOutro, StepPublish } from "./StepFinish";
import { StepOpening } from "./StepOpening";
import { StepSlideshow } from "./StepSlideshow";
import { StepSound } from "./StepSound";
import { StudioProvider, useStudioHistory } from "./StudioContext";

export function studioPhotos(draft: AlbumDraft): StudioPhoto[] {
  if (draft.build) {
    return draft.build.photos.filter((p) => !p.trashed).map((p) => ({ id: p.id, url: p.url, event: p.event, quality: p.quality, moment: p.moment, group: p.group, favourite: p.favourite }));
  }
  const events = eventList(draft);
  return completeUploads(draft).map((u, i) => ({ id: u.id, url: u.url, event: events[i % Math.max(1, events.length)] ?? "Wedding", quality: 60 + ((i * 37) % 40), moment: null, group: "couple", favourite: false }));
}

function useFit(ratio: number) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      const w = Math.min(width, height * ratio);
      setSize({ w, h: w / ratio });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ratio]);
  return { box, size };
}

export function ExperienceStudio({ draft, update, onContinue, onBack }: { draft: AlbumDraft; update: (patch: Partial<AlbumDraft>) => void; onContinue: () => void; onBack: () => void }) {
  const photos = useMemo(() => studioPhotos(draft), [draft.build, draft.uploads]); // eslint-disable-line react-hooks/exhaustive-deps
  const [a, b] = coupleNames(draft.title);
  const ctx = useMemo(() => ({ names: b ? `${a} & ${b}` : a, date: draft.date, events: eventList(draft) }), [a, b, draft.date, draft.eventMode, draft.events]); // eslint-disable-line react-hooks/exhaustive-deps
  const fallback = useMemo(() => createExperience(photos, ctx, draft.build?.cover.photoId), []); // eslint-disable-line react-hooks/exhaustive-deps
  const config = draft.experience ?? fallback;
  const versions = draft.experienceVersions;

  useEffect(() => { if (!draft.experience) update({ experience: fallback }); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onChange = useCallback((next: ExperienceConfig) => update({ experience: next }), [update]);
  const history = useStudioHistory(config, onChange);
  const [step, setStep] = useState(0);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [hover, setHover] = useState<((c: ExperienceConfig) => ExperienceConfig) | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const [guest, setGuest] = useState<"draft" | "live" | null>(null);
  const [toast, setToast] = useState("");
  const sound = useMemo(() => new StudioSound(), []);
  const previewRef = useRef<HTMLDivElement>(null);

  const shown = hover ? hover(config) : config;
  const order = slideOrder(shown, photos);
  const tl = timeline(shown, order.length);
  const outroStart = tl.opening + tl.slideshow;
  const range: [number, number | undefined] =
    step === 0 ? [0, OPENING_SECONDS] : step === 1 ? [OPENING_SECONDS, outroStart] : step === 3 && shown.outro.enabled ? [outroStart, tl.total] : step === 2 ? [OPENING_SECONDS, undefined] : [0, undefined];
  const clock = useClock(tl.total, { loopFrom: range[0], ...(range[1] !== undefined ? { loopTo: range[1] } : {}) });

  const notify = useCallback((message: string) => { setToast(message); window.setTimeout(() => setToast(""), 2600); }, []);
  const goStep = useCallback((next: number) => {
    setStep(next);
    setHover(null);
    if (next === 2) setSoundOn(true);
  }, []);
  useEffect(() => { clock.setTime(range[0]); clock.setPlaying(true); }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  const jump = useCallback((s: number) => { clock.setTime(s); clock.setPlaying(true); }, [clock]);

  useEffect(() => {
    if (clock.playing && soundOn) sound.start(config.sound);
    else sound.stop();
  }, [clock.playing, soundOn, config.sound.mode, config.sound.trackId, config.sound.customUrl, config.sound.voiceUrl, config.sound.trimStart, config.sound.trimEnd]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => sound.stop(), [sound]);
  useEffect(() => {
    const hide = () => { if (document.hidden) clock.setPlaying(false); };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [clock]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      e.preventDefault();
      if (e.shiftKey) history.redo(); else history.undo();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [history]);

  const live = liveVersion(versions);
  const studio = useStudio();
  const pct = progress(config, photos, Boolean(live) && !hasUnpublishedChanges(versions, config));
  const done = checklist(config, photos);
  const warnings = layoutWarnings(shown, ctx, device === "mobile");
  const sub = draft.checkedSubdomain || draft.subdomain || draft.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "our-wedding";
  const link = draft.domainMode === "custom" && draft.customDomain ? `https://${draft.customDomain}` : `https://${sub}.grooci.com`;

  const publish = () => {
    update({ experienceVersions: publishVersion(versions, config, new Date(), studio) });
    notify(live ? `Updated · v${versions.length + 1} is live` : "Published · v1 is live");
  };
  const buildForMe = () => {
    history.set((c) => buildItForMe(c, photos, ctx));
    goStep(4);
    notify("Built for you — change anything you like.");
  };

  const { box, size } = useFit(device === "desktop" ? 16 / 9 : 9 / 16);
  const fmt = (s: number) => formatDuration(s);
  const sec = paceSeconds(shown.slideshow.paceId);

  const reorder = (from: number, to: number) => history.set((c) => {
    const ids = [...slideOrder(c, photos)];
    const [moved] = ids.splice(from, 1);
    if (moved === undefined) return c;
    ids.splice(to, 0, moved);
    return { ...c, slideshow: { ...c.slideshow, order: ids } };
  });
  const dragFrom = useRef<number | null>(null);

  const value = { config, photos, ctx, ...history, setHover: (r: ((c: ExperienceConfig) => ExperienceConfig) | null) => setHover(() => r), goStep, jump, sound, notify };

  return (
    <StudioProvider value={value}>
      <div className="fixed inset-0 z-50 flex h-dvh flex-col overflow-hidden bg-[#F6EFE3] md:flex-row">
        {/* Controls panel */}
        <aside className="dark order-2 flex min-h-0 flex-1 flex-col bg-[#121212] text-foreground md:order-1 md:w-[33%] md:min-w-[380px] md:max-w-[460px] md:flex-none md:rounded-r-3xl">
          <header className="flex items-center gap-3 px-5 pb-2 pt-4 max-md:py-2">
            <button type="button" onClick={onBack} aria-label="Back to Build" className="grid size-8 shrink-0 place-items-center rounded-full border border-border text-text-secondary hover:text-foreground"><ArrowLeft className="size-4" /></button>
            <div className="relative size-10 shrink-0" role="img" aria-label={`${pct}% complete`}>
              <svg viewBox="0 0 36 36" className="size-full -rotate-90"><circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="3" /><circle cx="18" cy="18" r="15.5" fill="none" stroke="#D9B26F" strokeWidth="3" strokeDasharray={`${pct * 0.974} 100`} strokeLinecap="round" /></svg>
              <span className="absolute inset-0 grid place-items-center text-[10px] font-semibold tabular-nums">{pct}%</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-['Cormorant_Garamond',serif] text-xl leading-tight">{ctx.names}</p>
              <p className="text-[11px] text-text-muted max-md:hidden">Experience Studio</p>
            </div>
            <HelpMenu />
            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${live ? "bg-emerald-500/15 text-emerald-300" : "border border-border text-text-secondary"}`}>{live ? `Published v${live.version}` : "Draft"}</span>
          </header>

          <nav aria-label="Studio steps" className="px-5 py-2 max-md:py-1">
            <ol className="flex items-center">
              {STUDIO_STEPS.map((name, i) => {
                const ok = i < 4 ? done[i]?.ok : Boolean(live) && !hasUnpublishedChanges(versions, config);
                return (
                  <li key={name} className="flex flex-1 items-center last:flex-none">
                    <button type="button" aria-label={name} onClick={() => goStep(i)} aria-current={step === i ? "step" : undefined} className="flex flex-col items-center gap-1">
                      <span className={`grid size-7 place-items-center rounded-full border text-[11px] font-semibold ${step === i ? "border-[#D9B26F] bg-[#D9B26F] text-[#1a1408]" : ok ? "border-[#D9B26F] text-[#F1D9A8]" : "border-border text-text-muted"}`}>
                        {ok && step !== i ? <Check className="size-3.5" /> : i + 1}
                      </span>
                      <span className={`text-[10px] max-md:hidden ${step === i ? "text-foreground" : "text-text-muted"}`}>{name}</span>
                    </button>
                    {i < 4 ? <span className={`mx-1 mb-4 max-md:mb-0 h-px flex-1 ${ok ? "bg-[#D9B26F]/60" : "bg-border"}`} /> : null}
                  </li>
                );
              })}
            </ol>
          </nav>

          <section className="min-h-0 flex-1 overflow-hidden px-5 py-2 max-md:py-0.5" aria-label={STUDIO_STEPS[step]}>
            {step === 0 ? <StepOpening /> : null}
            {step === 1 ? <StepSlideshow onCreate={() => jump(OPENING_SECONDS)} /> : null}
            {step === 2 ? <StepSound /> : null}
            {step === 3 ? <StepOutro /> : null}
            {step === 4 ? <StepPublish versions={versions} link={link} onPublish={publish} onGuest={() => setGuest("live")} /> : null}
          </section>

          <footer className="flex items-center gap-2 border-t border-border px-5 py-3 max-md:py-2">
            <button type="button" onClick={buildForMe} className="flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-[#D9B26F] text-sm font-semibold text-[#1a1408] hover:bg-[#E3C58F]"><Wand2 className="size-4" /> Build it for me</button>
            <button type="button" aria-label="Undo" disabled={!history.canUndo} onClick={history.undo} className="grid size-10 place-items-center rounded-full border border-border disabled:opacity-40"><Undo2 className="size-4" /></button>
            <button type="button" aria-label="Redo" disabled={!history.canRedo} onClick={history.redo} className="grid size-10 place-items-center rounded-full border border-border disabled:opacity-40"><Redo2 className="size-4" /></button>
            <button type="button" onClick={onContinue} className="h-10 rounded-full bg-[#D9B26F] px-4 text-sm font-semibold text-[#1a1408] md:hidden">Continue</button>
          </footer>
        </aside>

        {/* Preview */}
        <main className="order-1 flex h-[40dvh] min-h-0 flex-col gap-2 p-3 md:order-2 md:h-auto md:flex-1 md:gap-3 md:p-6">
          <div className="flex items-center justify-between gap-2">
            <div role="radiogroup" aria-label="Preview device" className="flex rounded-full border border-[#E3D7C3] bg-white p-0.5">
              {([["desktop", Monitor, "Desktop"], ["mobile", Smartphone, "Mobile"]] as const).map(([id, Icon, name]) => (
                <button key={id} type="button" role="radio" aria-checked={device === id} onClick={() => setDevice(id)} className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs ${device === id ? "bg-[#2B2622] text-white" : "text-[#6B5E4E]"}`}>
                  <Icon className="size-3.5" /> <span className="max-sm:hidden">{name}</span>
                </button>
              ))}
            </div>
            {warnings.length ? (
              <span title={warnings.join(" ")} className="inline-flex min-w-0 items-center gap-1.5 truncate text-[11px] text-amber-700"><span className="size-2 shrink-0 rounded-full bg-amber-500" /> <span className="truncate">{warnings[0]}</span></span>
            ) : null}
            <div className="flex items-center gap-1.5">
              <button type="button" aria-label="Fullscreen" onClick={() => void previewRef.current?.requestFullscreen?.().catch(() => undefined)} className="grid size-8 place-items-center rounded-full border border-[#E3D7C3] bg-white text-[#2B2622]"><Expand className="size-3.5" /></button>
              <button type="button" onClick={() => setGuest("draft")} className="h-8 rounded-full border border-[#E3D7C3] bg-white px-3 text-xs font-medium text-[#2B2622]">Preview</button>
            </div>
          </div>

          <div ref={box} className="grid min-h-0 flex-1 place-items-center">
            <div ref={previewRef} className="overflow-hidden rounded-xl bg-black shadow-[0_20px_50px_-20px_rgba(43,38,34,0.45)] ring-1 ring-[#E3D7C3]" style={{ width: size.w, height: size.h }}>
              <ExperienceFrame config={shown} photos={photos} ctx={ctx} time={clock.time} className="size-full" />
            </div>
          </div>

          <div className="grid gap-2">
            <div className="flex items-center gap-2">
              <button type="button" aria-label={clock.playing ? "Pause" : "Play"} onClick={() => clock.setPlaying(!clock.playing)} className="grid size-8 shrink-0 place-items-center rounded-full bg-[#2B2622] text-white">{clock.playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}</button>
              <button type="button" aria-label="Replay" onClick={() => jump(range[0])} className="grid size-8 shrink-0 place-items-center rounded-full border border-[#E3D7C3] bg-white text-[#2B2622]"><RotateCcw className="size-3.5" /></button>
              <button type="button" aria-label={soundOn ? "Sound off" : "Sound on"} onClick={() => setSoundOn(!soundOn)} className="grid size-8 shrink-0 place-items-center rounded-full border border-[#E3D7C3] bg-white text-[#2B2622]">{soundOn ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}</button>
              <div className="relative flex h-6 min-w-0 flex-1 gap-0.5" aria-label="Timeline">
                {([["Opening", 0, tl.opening], ["Slideshow", tl.opening, tl.slideshow], ["Outro", outroStart, tl.outro]] as const).filter(([, , len]) => len > 0).map(([name, start, len]) => (
                  <button key={name} type="button" onClick={() => jump(start + 0.01)} style={{ flexGrow: len }} className="relative min-w-0 basis-0 overflow-hidden rounded bg-[#E9DFCD] text-left hover:bg-[#E3D3B6]">
                    <span className="absolute inset-y-0 left-0 bg-[#D9B26F]/70" style={{ width: `${Math.min(100, Math.max(0, ((clock.time - start) / len) * 100))}%` }} />
                    <span className="relative truncate px-1.5 text-[10px] leading-6 text-[#4A3F33]">{name}</span>
                  </button>
                ))}
              </div>
              <span className="shrink-0 text-[11px] tabular-nums text-[#6B5E4E]">{fmt(clock.time)} / {fmt(tl.total)}</span>
              <button type="button" onClick={onContinue} className="h-9 shrink-0 rounded-full bg-[#D9B26F] px-5 text-sm font-semibold text-[#1a1408] hover:bg-[#E3C58F] max-md:hidden">Continue</button>
            </div>
            {step === 1 && config.slideshow.order ? (
              <div className="flex h-14 gap-1.5 overflow-x-auto" aria-label="Slideshow order — drag to reorder">
                {order.map((id, i) => {
                  const p = photos.find((x) => x.id === id);
                  const current = clock.time >= OPENING_SECONDS + i * sec && clock.time < OPENING_SECONDS + (i + 1) * sec;
                  return (
                    <div key={id} draggable onDragStart={() => { dragFrom.current = i; }} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (dragFrom.current !== null) reorder(dragFrom.current, i); dragFrom.current = null; }} className={`group relative aspect-[4/3] h-full shrink-0 cursor-grab overflow-hidden rounded-md ${current ? "ring-2 ring-[#D9B26F]" : ""}`}>
                      <button type="button" aria-label={`Play photo ${i + 1}`} onClick={() => jump(OPENING_SECONDS + i * sec + 0.01)} className="size-full">{p ? <img src={p.url} alt="" className="size-full object-cover" /> : null}</button>
                      <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => history.set((c) => ({ ...c, slideshow: { ...c.slideshow, order: slideOrder(c, photos).filter((x) => x !== id) } }))} className="absolute right-0.5 top-0.5 grid size-4 place-items-center rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 focus:opacity-100 max-md:opacity-100"><X className="size-2.5" /></button>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>
        </main>

        {toast ? <div role="status" className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-[#2B2622] px-4 py-2 text-sm text-white shadow-lg">{toast}</div> : null}
        {guest ? (
          <StudioIdentityProvider value={guest === "live" && live?.studio ? live.studio : studio}>
          <GuestPlayer
            config={guest === "live" && live ? live.config : config}
            photos={photos}
            ctx={ctx}
            label={guest === "live" && live ? `Guest view · v${live.version}` : "Preview · draft"}
            onClose={() => setGuest(null)}
          />
          </StudioIdentityProvider>
        ) : null}
      </div>
    </StudioProvider>
  );
}
