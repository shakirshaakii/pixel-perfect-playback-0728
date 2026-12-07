import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Expand,
  Images,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  Smartphone,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { effectiveExperience, secondsPerPhoto } from "@/lib/experience/model";
import {
  slideOrder,
  timeline,
  type ExperienceConfig,
  type StudioContext,
  type StudioPhoto,
} from "@/lib/experience-model";
import { formatDuration } from "@/lib/build-model";
import { ExperienceFrame, useClock } from "./Player";
import { ClipMixer, ExperienceMixer } from "./audio-mixer";
import { ToolButton } from "./redesign-ui";
export function RedesignGuest({
  config,
  photos,
  ctx,
  label,
  onClose,
}: {
  config: ExperienceConfig;
  photos: StudioPhoto[];
  ctx: StudioContext;
  label: string;
  onClose: () => void;
}) {
  const order = useMemo(() => slideOrder(config, photos), [config, photos]);
  const tl = timeline(config, order.length);
  const clock = useClock(tl.total, { autoplay: true });
  const [muted, setMuted] = useState(true);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [audioNotice, setAudioNotice] = useState("");
  const mixer = useMemo(() => new ExperienceMixer(), []);
  const clips = useMemo(
    () => new ClipMixer(() => setAudioNotice("Some sound could not play. The experience continues silently.")),
    [],
  );
  const e = useMemo(() => effectiveExperience(config), [config]);
  const timelineAudio = config.audio;
  const root = useRef<HTMLDivElement>(null);
  const sec = secondsPerPhoto(config, order.length);
  const seek = (time: number) => {
    clock.setTime(Math.max(0, Math.min(tl.total, time)));
  };
  const step = (dir: 1 | -1) => {
    if (clock.time < tl.opening) seek(dir > 0 ? tl.opening : 0);
    else {
      const index = Math.floor((clock.time - tl.opening) / sec);
      seek(tl.opening + (index + dir) * sec + 0.01);
    }
  };
  useEffect(() => {
    if (timelineAudio) {
      if (clock.playing && !muted) clips.start(timelineAudio, clock.time, tl.total);
      else clips.stop();
      return () => clips.stop();
    }
    if (clock.playing && !muted) void mixer.start(e.music, clock.time, tl.total);
    else mixer.stop();
    return () => mixer.stop();
  }, [clock.playing, muted, e.music, mixer, tl.total, timelineAudio, clips]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (muted || !clock.playing) return;
    if (timelineAudio) clips.sync(clock.time);
    else mixer.sync(clock.time, tl.total);
  }, [clock.time, clock.playing, muted, mixer, tl.total, timelineAudio, clips]);
  useEffect(
    () => () => {
      mixer.dispose();
      clips.dispose();
    },
    [mixer, clips],
  );
  useEffect(() => {
    const hide = () => {
      if (document.hidden) clock.setPlaying(false);
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [clock]);
  useEffect(() => {
    if (clock.time >= tl.total && config.guest.autoEnter) {
      const timer = window.setTimeout(onClose, 1800);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [clock.time >= tl.total, config.guest.autoEnter, onClose]); // eslint-disable-line react-hooks/exhaustive-deps
  const sound = () => {
    if (muted)
      void (timelineAudio ? clips : mixer)
        .unlock()
        .then(() => setMuted(false))
        .catch(() => setMuted(true));
    else setMuted(true);
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        ref={root}
        className="dark z-[110] flex h-dvh w-screen max-w-none flex-col gap-0 rounded-none border-0 bg-background p-0 text-foreground sm:rounded-none"
        onEscapeKeyDown={(event) => {
          if (document.fullscreenElement) {
            event.preventDefault();
            void document.exitFullscreen();
          }
        }}
        onKeyDown={(event) => {
          if ((event.target as HTMLElement).matches("input,button,a")) return;
          if (event.key === " ") {
            event.preventDefault();
            clock.setPlaying(!clock.playing);
          }
          if (event.key === "ArrowRight") step(1);
          if (event.key === "ArrowLeft") step(-1);
        }}
      >
        <DialogTitle className="sr-only">{label}</DialogTitle>
        <DialogDescription className="sr-only">Album experience preview</DialogDescription>
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 px-4 pr-12">
          <span className="min-w-0 truncate text-xs">{label}</span>
          <div className="flex items-center gap-1">
            <ToolButton
              label="Guest Desktop"
              aria-pressed={device === "desktop"}
              onClick={() => setDevice("desktop")}
            >
              <Monitor />
            </ToolButton>
            <ToolButton
              label="Guest Mobile"
              aria-pressed={device === "mobile"}
              onClick={() => setDevice("mobile")}
            >
              <Smartphone />
            </ToolButton>
            {config.guest.fullscreen ? (
              <ToolButton
                label="Guest Fullscreen"
                onClick={() => void root.current?.requestFullscreen?.().catch(() => undefined)}
              >
                <Expand />
              </ToolButton>
            ) : null}
          </div>
        </div>
        <div className="relative flex min-h-0 flex-1">
          <GuestCanvas
            config={config}
            photos={photos}
            ctx={ctx}
            time={clock.time}
            device={device}
            onExplore={onClose}
          />
          {!e.enabled ? (
            <div className="absolute inset-0 grid place-items-center bg-background p-6 text-center">
              <div className="grid max-w-sm gap-3">
                <p className="text-sm">The experience is off. Guests open the album straight to the gallery.</p>
                <Button variant="outline" className="mx-auto h-9 px-4 text-xs" onClick={onClose}>
                  <Images />
                  Open gallery
                </Button>
              </div>
            </div>
          ) : null}
          {audioNotice ? (
            <p role="status" className="absolute bottom-3 left-3 rounded bg-background/80 px-2 py-1 text-[11px] text-text-secondary">
              {audioNotice}
            </p>
          ) : null}
          {muted && e.enabled ? (
            <Button
              variant="outline"
              className="absolute left-1/2 top-3 h-9 -translate-x-1/2 px-4 text-xs"
              onClick={sound}
            >
              <Volume2 />
              Play with sound
            </Button>
          ) : null}
          {config.guest.skipIntro && e.enabled && tl.opening > 0 && clock.time < tl.opening ? (
            <Button
              variant="outline"
              className="absolute bottom-3 right-3 h-8 px-3 text-xs"
              onClick={() => seek(tl.opening)}
            >
              Skip intro
            </Button>
          ) : null}
        </div>
        <div className="shrink-0 border-t border-border px-3 py-3">
          <div className="flex flex-wrap items-center justify-center gap-1">
            {config.guest.navigation !== false ? (
              <ToolButton label="Previous photo" onClick={() => step(-1)}>
                <ChevronLeft />
              </ToolButton>
            ) : null}
            <ToolButton
              label={clock.playing ? "Pause full experience" : "Play full experience"}
              onClick={() => clock.setPlaying(!clock.playing)}
            >
              {clock.playing ? <Pause /> : <Play />}
            </ToolButton>
            {config.guest.navigation !== false ? (
              <ToolButton label="Next photo" onClick={() => step(1)}>
                <ChevronRight />
              </ToolButton>
            ) : null}
            {config.guest.replay ? (
              <ToolButton
                label="Replay full experience"
                onClick={() => {
                  seek(0);
                  clock.setPlaying(true);
                }}
              >
                <RotateCcw />
              </ToolButton>
            ) : null}
            {config.guest.soundControl ? (
              <ToolButton
                label={muted ? "Unmute full experience" : "Mute full experience"}
                onClick={sound}
              >
                {muted ? <VolumeX /> : <Volume2 />}
              </ToolButton>
            ) : null}
            {config.guest.allowSkip ? (
              <Button variant="outline" className="h-9 px-3 text-xs" onClick={onClose}>
                <Images />
                Explore gallery
              </Button>
            ) : null}
            <span className="text-[10px] tabular-nums text-text-secondary">
              {formatDuration(clock.time)} / {formatDuration(tl.total)}
            </span>
          </div>
          <input
            aria-label="Full experience playhead"
            type="range"
            min={0}
            max={Math.max(0.01, tl.total)}
            step={0.1}
            value={Math.min(clock.time, tl.total)}
            onChange={(event) => seek(Number(event.target.value))}
            className="mt-2 h-2 w-full accent-primary"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function GuestCanvas({
  config,
  photos,
  ctx,
  time,
  device,
  onExplore,
}: {
  config: ExperienceConfig;
  photos: StudioPhoto[];
  ctx: StudioContext;
  time: number;
  device: "desktop" | "mobile";
  onExplore: () => void;
}) {
  const area = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const element = area.current;
    if (!element) return;
    const ratio = device === "desktop" ? 16 / 9 : 9 / 16;
    const measure = () => {
      const rect = element.getBoundingClientRect();
      const w = Math.min(rect.width, rect.height * ratio);
      setSize({ w, h: w / ratio });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [device]);
  return (
    <div ref={area} className="grid min-h-0 min-w-0 flex-1 place-items-center">
      <div style={{ width: size.w, height: size.h }}>
        <ExperienceFrame
          config={config}
          photos={photos}
          ctx={ctx}
          time={time}
          className="size-full"
          onExplore={onExplore}
        />
      </div>
    </div>
  );
}
