/** The one experience engine: editor preview and guest player both render frames from elapsed time with this component. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { useStudio } from "@/components/StudioIdentity";
import { formatAlbumDate } from "@/lib/album-model";
import {
  OPENING_SECONDS,
  TRANSITION_SECONDS,
  openingFrame,
  paceSeconds,
  slideOrder,
  timeline,
  transitionAt,
  type ExperienceConfig,
  type StudioContext,
  type StudioPhoto,
} from "@/lib/experience-model";
import { loadGoogleFont } from "@/lib/font-loader";
import { fontPresets, motions, portfolios, slideStyles, type TransitionId } from "@/lib/studio-presets";
import { isV2 } from "@/lib/experience/model";
import { RedesignFrame } from "./RedesignFrame";

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const on = () => setReduced(query.matches);
    query.addEventListener("change", on);
    return () => query.removeEventListener("change", on);
  }, []);
  return reduced;
}

/** requestAnimationFrame clock. Time is state so scrubbing and playback share one source. */
export function useClock(total: number, opts: { loopFrom?: number; loopTo?: number; autoplay?: boolean } = {}) {
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(opts.autoplay ?? false);
  const ref = useRef({ total, loopFrom: opts.loopFrom, loopTo: opts.loopTo });
  ref.current = { total, loopFrom: opts.loopFrom, loopTo: opts.loopTo };
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setTime((t) => {
        const { total: end, loopFrom, loopTo } = ref.current;
        const next = t + dt;
        if (loopTo !== undefined && next >= loopTo) return loopFrom ?? 0;
        if (next >= end) { setPlaying(false); return end; }
        return next;
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  return { time, setTime, playing, setPlaying };
}

function SafeImg({ src, style, className }: { src: string | undefined; style?: CSSProperties; className?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) return <div className={`absolute inset-0 bg-[#2B2622] ${className ?? ""}`} style={style} />;
  return <img src={src} alt="" draggable={false} onError={() => setFailed(true)} className={`absolute inset-0 size-full object-cover ${className ?? ""}`} style={style} />;
}

const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);

function transitionStyles(kind: TransitionId | "light", raw: number): { incoming: CSSProperties; outgoing: CSSProperties; overlay?: CSSProperties } {
  const p = ease(Math.min(1, Math.max(0, raw)));
  switch (kind) {
    case "dip": return { incoming: { opacity: p > 0.5 ? (p - 0.5) * 2 : 0 }, outgoing: { opacity: p < 0.5 ? 1 - p * 2 : 0 }, overlay: { background: "#000", opacity: Math.sin(Math.PI * p) * 0.9 } };
    case "light": return { incoming: { opacity: p }, outgoing: {}, overlay: { background: "#FFF8EC", opacity: Math.sin(Math.PI * p) * 0.85 } };
    case "slide": return { incoming: { transform: `translateX(${(1 - p) * 100}%)` }, outgoing: { transform: `translateX(${-p * 30}%)` } };
    case "zoom": return { incoming: { opacity: p, transform: `scale(${1.15 - 0.15 * p})` }, outgoing: { transform: `scale(${1 + p * 0.1})` } };
    case "wipe": return { incoming: { clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` }, outgoing: {} };
    case "blur": return { incoming: { opacity: p, filter: `blur(${(1 - p) * 12}px)` }, outgoing: { filter: `blur(${p * 6}px)` } };
    case "crossfade":
    default: return { incoming: { opacity: p }, outgoing: {} };
  }
}

type PlayerProps = {
  config: ExperienceConfig;
  photos: StudioPhoto[];
  ctx: StudioContext;
  time: number;
  className?: string;
  onExplore?: () => void;
  children?: ReactNode;
};

export function ExperienceFrame({ config, photos, ctx, time, className, onExplore, children }: PlayerProps) {
  const reduced = useReducedMotion();
  return isV2(config)
    ? <RedesignFrame config={config} photos={photos} ctx={ctx} time={time} className={className} onExplore={onExplore} reduced={reduced}>{children}</RedesignFrame>
    : <LegacyExperienceFrame config={config} photos={photos} ctx={ctx} time={time} {...(className ? { className } : {})} {...(onExplore ? { onExplore } : {})}>{children}</LegacyExperienceFrame>;
}

function LegacyExperienceFrame({ config, photos, ctx, time, className, onExplore, children }: PlayerProps) {
  const reduced = useReducedMotion();
  const byId = new Map(photos.map((p) => [p.id, p]));
  const order = slideOrder(config, photos);
  const t = timeline(config, order.length);
  const sec = paceSeconds(config.slideshow.paceId);
  const style = slideStyles.find((s) => s.id === config.slideshow.styleId) ?? { frame: "none", filter: "none", letterbox: false };
  const motion = motions.find((m) => m.id === config.slideshow.motionId) ?? { scale: 1.06, pan: 1.5 };
  const font = fontPresets.find((f) => f.id === config.opening.fontId) ?? { family: "Cormorant Garamond", italic: false, weight: 500 };
  const cover = byId.get(config.opening.coverId) ?? photos[0];

  useEffect(() => { loadGoogleFont(font.family); }, [font.family]);

  const slideTime = time - OPENING_SECONDS;
  const index = Math.min(order.length - 1, Math.floor(Math.max(0, slideTime) / sec));
  useEffect(() => {
    const next = byId.get(order[index + 1] ?? "");
    if (next) { const img = new Image(); img.src = next.url; }
  }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  const kenBurns = (i: number, local: number): CSSProperties => {
    if (reduced) return {};
    const p = Math.min(1, Math.max(0, local / (sec + TRANSITION_SECONDS)));
    const dir = i % 2 ? 1 : -1;
    return { transform: `scale(${1 + (motion.scale - 1) * p}) translate(${dir * motion.pan * p}%, ${-dir * motion.pan * 0.4 * p}%)` };
  };
  const focal = `${config.opening.focalX}% ${config.opening.focalY}%`;
  const frameWrap = (node: ReactNode) =>
    style.frame === "none" ? node : (
      <div className={`absolute inset-0 ${style.frame === "ivory" ? "bg-[#F7F2EA] p-[4cqmin]" : "bg-[#1a1410] p-[3cqmin]"}`}>
        <div className={`relative size-full overflow-hidden ${style.frame === "gold" ? "outline outline-1 outline-[#C9A96A] outline-offset-[1.2cqmin]" : ""}`}>{node}</div>
      </div>
    );

  let scene: ReactNode;
  const inOutro = config.outro.enabled && time >= t.opening + t.slideshow;

  if (time < OPENING_SECONDS || order.length === 0) {
    scene = <OpeningScene config={config} ctx={ctx} cover={cover} time={Math.min(time, OPENING_SECONDS)} fontFamily={font.family} italic={font.italic} weight={font.weight} />;
  } else {
    const local = slideTime - index * sec;
    const current = byId.get(order[index] ?? "");
    const transitioning = local < TRANSITION_SECONDS;
    const kind = index === 0 ? (config.opening.finalTransition === "light" ? "light" : config.opening.finalTransition) : transitionAt(config, index);
    const tr = transitionStyles(reduced ? "crossfade" : kind, transitioning ? local / TRANSITION_SECONDS : 1);
    const prev = index === 0 ? null : byId.get(order[index - 1] ?? "");
    scene = (
      <>
        {transitioning ? (
          index === 0 ? (
            <div className="absolute inset-0" style={tr.outgoing}>
              <OpeningScene config={config} ctx={ctx} cover={cover} time={OPENING_SECONDS} fontFamily={font.family} italic={font.italic} weight={font.weight} />
            </div>
          ) : (
            <div className="absolute inset-0 overflow-hidden" style={tr.outgoing}>
              {frameWrap(<SafeImg src={prev?.url} style={{ ...kenBurns(index - 1, sec + local), filter: style.filter }} />)}
            </div>
          )
        ) : null}
        <div className="absolute inset-0 overflow-hidden" style={transitioning ? tr.incoming : undefined}>
          {frameWrap(<SafeImg src={current?.url} style={{ ...kenBurns(index, local), filter: style.filter }} />)}
        </div>
        {transitioning && tr.overlay ? <div className="pointer-events-none absolute inset-0" style={tr.overlay} /> : null}
        {style.letterbox ? (
          <>
            <div className="absolute inset-x-0 top-0 h-[9cqh] bg-black" />
            <div className="absolute inset-x-0 bottom-0 h-[9cqh] bg-black" />
          </>
        ) : null}
      </>
    );
  }

  const outroP = inOutro ? Math.min(1, (time - t.opening - t.slideshow) / 1.2) : 0;
  void focal;

  return (
    <div className={`relative overflow-hidden bg-black ${className ?? ""}`} style={{ containerType: "size" }}>
      {scene}
      {inOutro ? (
        <div className="absolute inset-0" style={{ opacity: outroP }}>
          <OutroScene config={config} photos={photos} bg={config.opening.bg} color={config.opening.textColor} fontFamily={font.family} onExplore={onExplore} />
        </div>
      ) : null}
      {children}
    </div>
  );
}

function OpeningScene({ config, ctx, cover, time, fontFamily, italic, weight }: { config: ExperienceConfig; ctx: StudioContext; cover: StudioPhoto | undefined; time: number; fontFamily: string; italic: boolean; weight: number }) {
  const o = config.opening;
  const studioProfile = useStudio();
  const f = openingFrame(o.templateId, time, o.variation);
  const [a, b] = ctx.names.split(" & ");
  const initials = `${a?.[0] ?? ""}${b?.[0] ?? ""}`;
  const align = o.align === "left" ? "items-start text-left" : o.align === "right" ? "items-end text-right" : "items-center text-center";
  const pos = o.position === "top" ? "justify-start pt-[12cqh]" : o.position === "bottom" ? "justify-end pb-[12cqh]" : "justify-center";
  const editorial = o.templateId === "editorial";
  return (
    <div className="absolute inset-0" style={{ background: o.bg }}>
      <div className="absolute inset-0 overflow-hidden" style={{ opacity: f.coverOpacity, clipPath: `inset(${f.coverClip[0]}% ${f.coverClip[1]}% ${f.coverClip[2]}% ${f.coverClip[3]}%)` }}>
        <SafeImg src={cover?.url} style={{ objectPosition: `${o.focalX}% ${o.focalY}%`, transform: `scale(${f.coverScale})`, filter: f.coverBlur ? `blur(${f.coverBlur}px)` : undefined }} />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,0,0.55),rgba(0,0,0,0.05)_55%,rgba(0,0,0,0.25))]" />
      </div>
      {f.curtainOpen < 1 ? (
        <>
          <div className="absolute inset-y-0 left-0 w-1/2 bg-[#4A1F24] shadow-[inset_-30px_0_60px_rgba(0,0,0,0.4)]" style={{ transform: `translateX(${-f.curtainOpen * 100}%)` }} />
          <div className="absolute inset-y-0 right-0 w-1/2 bg-[#4A1F24] shadow-[inset_30px_0_60px_rgba(0,0,0,0.4)]" style={{ transform: `translateX(${f.curtainOpen * 100}%)` }} />
        </>
      ) : null}
      {f.light > 0 ? <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,#FFF8EC,rgba(255,248,236,0.85)_60%)]" style={{ opacity: f.light }} /> : null}
      {o.templateId === "film" ? (
        <>
          <div className="absolute inset-x-0 top-0 h-[10cqh] bg-black" style={{ opacity: 1 - Math.max(0, (time - 8) / 1.5) }} />
          <div className="absolute inset-x-0 bottom-0 h-[10cqh] bg-black" style={{ opacity: 1 - Math.max(0, (time - 8) / 1.5) }} />
        </>
      ) : null}
      {f.monogram > 0 ? (
        <div className="absolute inset-0 grid place-items-center" style={{ opacity: f.monogram }}>
          <span className="text-[min(28cqw,40cqh)] leading-none" style={{ fontFamily, color: "#E3C58F" }}>{initials}</span>
        </div>
      ) : null}
      <div className={`absolute inset-0 flex flex-col gap-[1.6cqmin] px-[7cqw] ${align} ${pos} ${editorial ? "!items-start !text-left" : ""}`} style={{ color: o.textColor, opacity: f.textOpacity, transform: `translateY(${f.textY}px)` }}>
        {o.show.logo ? (
          <span className="grid place-items-center rounded-full border border-current text-[min(2.2cqw,3cqh)] tracking-[0.2em]" style={{ width: `calc(${o.logoSize / 44} * min(9cqw, 13cqh))`, height: `calc(${o.logoSize / 44} * min(9cqw, 13cqh))` }}>
            {studioProfile.initials}
          </span>
        ) : null}
        <span className="h-px bg-[#C9A96A]" style={{ width: `${f.accent * 18}cqw` }} />
        {o.show.names ? (
          <h2 className="max-w-[86cqw] text-balance text-[min(8cqw,9cqh)] leading-[1.05]" style={{ fontFamily, fontStyle: italic ? "italic" : undefined, fontWeight: weight }}>{ctx.names}</h2>
        ) : null}
        {o.show.date && ctx.date ? <p className="text-[min(2.1cqw,3cqh)] uppercase tracking-[0.3em] opacity-85">{formatAlbumDate(ctx.date)}</p> : null}
        {o.show.message && o.message ? <p className="max-w-[70cqw] text-pretty text-[min(2.6cqw,3.6cqh)] opacity-90" style={{ fontFamily }}>{o.message}</p> : null}
        {o.show.photographer || o.show.studio || o.show.social ? (
          <p className="mt-[1cqmin] text-[min(1.7cqw,2.6cqh)] uppercase tracking-[0.25em] opacity-75">
            {[o.show.photographer ? "Photographed by" : "", o.show.studio ? studioProfile.name : "", o.show.social ? studioProfile.instagram : ""].filter(Boolean).join(" · ")}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function OutroScene({ config, photos, bg, color, fontFamily, onExplore }: { config: ExperienceConfig; photos: StudioPhoto[]; bg: string; color: string; fontFamily: string; onExplore?: (() => void) | undefined }) {
  const o = config.outro;
  const studioProfile = useStudio();
  const picks = (o.picks.length ? o.picks.map((id) => photos.find((p) => p.id === id)).filter((p): p is StudioPhoto => Boolean(p)) : photos.slice(0, 4)).slice(0, 4);
  const contact = [o.show.instagram ? o.instagram || studioProfile.instagram : "", o.show.website ? o.website || studioProfile.website : "", o.show.phone ? studioProfile.phone : "", o.show.email ? studioProfile.email : ""].filter(Boolean);
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-[2.2cqmin] px-[6cqw] text-center" style={{ background: bg, color }}>
      <span className="grid size-[min(9cqw,12cqh)] place-items-center rounded-full border border-current text-[min(2.2cqw,3cqh)] tracking-[0.2em]">{studioProfile.initials}</span>
      <h3 className="text-[min(5cqw,6.5cqh)] leading-tight" style={{ fontFamily }}>{studioProfile.name}</h3>
      {o.message ? <p className="max-w-[60cqw] text-[min(2.2cqw,3.2cqh)] opacity-85">{o.message}</p> : null}
      {o.source === "dreamshooter" && picks.length ? (
        <div className="grid grid-cols-4 gap-[1.2cqmin]">
          {picks.map((p) => (
            <div key={p.id} className="relative size-[min(13cqw,14cqh)] overflow-hidden rounded-[0.6cqmin]"><SafeImg src={p.url} /></div>
          ))}
        </div>
      ) : null}
      {contact.length ? <p className="text-[min(1.8cqw,2.6cqh)] tracking-[0.15em] opacity-80">{contact.join("  ·  ")}</p> : null}
      {o.source !== "none" ? (
        <button type="button" onClick={onExplore} className="rounded-full border border-[#C9A96A] px-[3cqw] py-[1.2cqmin] text-[min(1.9cqw,2.8cqh)] tracking-[0.15em] uppercase">
          {o.buttonLabel}
          {o.source === "dreamshooter" ? <span className="sr-only"> — {portfolios.find((p) => p.id === o.portfolioId)?.name}</span> : null}
        </button>
      ) : null}
    </div>
  );
}
