/**
 * Invitation website: tap-to-open cover → opening scene → page sections.
 * The same component draws the library preview ("auto"), the editor ("interactive")
 * and thumbnails ("static"); later the guest page reuses it unchanged.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { MapPin } from "lucide-react";

import type { BlockId } from "@/lib/invitation/catalogue";
import { countdown, orderedBlocks } from "@/lib/invitation/model";
import { systemLabels } from "@/lib/invitation/wording";

import { Line, mapsUrl, Photo, px, useRender, type RenderCtx } from "./common";
import { FloralCluster, IslamicArch, Rule, StarDivider, WaxSeal } from "./ornaments";

export type SiteMode = "auto" | "interactive" | "static";
export type Device = "desktop" | "mobile";

const L = systemLabels.en;

function isDark(hex: string): boolean {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return false;
  const [r, g, b] = [m[1], m[2], m[3]].map((v) => parseInt(v ?? "0", 16) / 255) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.45;
}

type Family = "classic-site" | "arch-site" | "envelope-site";

function useFamily(): Family {
  const layout = useRender().template.recipe?.layout;
  return layout === "arch-site" || layout === "envelope-site" ? layout : "classic-site";
}

/* ---------------- Opening scenes ---------------- */

const OPENING_MS: Record<string, number> = { typography: 2600, bismillah: 3200, envelope: 3000 };

function TypographyOpening() {
  const ctx = useRender();
  const { palette, type } = ctx;
  return (
    <div className="absolute inset-0 z-20 grid place-items-center inv-anim" style={{ background: palette.bg, animation: "inv-fade-out 700ms 1900ms both" }}>
      <div className="text-center">
        <p className="inv-anim" style={{ fontFamily: type.display, fontSize: 64, color: palette.accent, animation: "inv-scale-in 900ms both" }}>{ctx.data.text.monogram}</p>
        <p className="inv-anim" style={{ fontFamily: type.display, fontSize: 30, color: palette.ink, animation: "inv-track 1200ms 500ms both" }}>{ctx.data.partner1} {ctx.data.text.connector || "&"} {ctx.data.partner2}</p>
      </div>
    </div>
  );
}

function BismillahOpening() {
  const ctx = useRender();
  const { palette } = ctx;
  const blessing = ctx.data.text.blessing || "بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";
  const door: CSSProperties = { background: palette.surface, borderColor: palette.accent };
  return (
    <div className="absolute inset-0 z-20 overflow-hidden">
      <div className="absolute inset-y-0 left-0 w-1/2 border-r inv-anim" style={{ ...door, animation: "inv-door-left 1100ms 2000ms both" }} />
      <div className="absolute inset-y-0 right-0 w-1/2 border-l inv-anim" style={{ ...door, animation: "inv-door-right 1100ms 2000ms both" }} />
      <div className="absolute inset-0 grid place-items-center inv-anim" style={{ animation: "inv-fade-out 500ms 1800ms both" }}>
        <p dir="rtl" className="inv-anim px-6 text-center" style={{ fontFamily: "Amiri, 'Noto Naskh Arabic', serif", fontSize: 46, color: palette.accent, animation: "inv-scale-in 1300ms 200ms both" }}>{blessing}</p>
      </div>
    </div>
  );
}

function EnvelopeOpening() {
  const ctx = useRender();
  const { palette, type } = ctx;
  return (
    <div className="absolute inset-0 z-20 grid place-items-center inv-anim" style={{ background: palette.bg, animation: "inv-fade-out 600ms 2450ms both", perspective: 900 }}>
      <div className="relative" style={{ width: 340, height: 230 }}>
        <div className="absolute inset-x-5 top-4 h-[88%] rounded-sm inv-anim" style={{ background: "#FBF6EE", animation: "inv-letter 900ms 1100ms both", boxShadow: "0 2px 10px rgba(0,0,0,.12)" }}>
          <p className="pt-6 text-center" style={{ fontFamily: type.display, fontSize: 30, color: "#3A1E22" }}>{ctx.data.partner1} {ctx.data.text.connector || "&"} {ctx.data.partner2}</p>
        </div>
        <div className="absolute inset-0 inv-anim" style={{ animation: "inv-sink 700ms 1800ms both" }}>
          <svg viewBox="0 0 340 230" className="absolute inset-0 size-full" aria-hidden="true">
            <path d="M0 0 H340 V230 H0 Z" fill={palette.surface} />
            <path d="M0 230 L170 110 L340 230 Z" fill={palette.surface} stroke={palette.accent} strokeOpacity="0.5" />
            <path d="M0 0 L170 130 L340 0" fill="none" stroke={palette.accent} strokeOpacity="0.4" />
          </svg>
        </div>
        <div className="absolute inset-x-0 top-0 h-[60%] origin-top inv-anim" style={{ animation: "inv-flap 700ms 500ms both", transformStyle: "preserve-3d" }}>
          <svg viewBox="0 0 340 140" className="size-full" aria-hidden="true"><path d="M0 0 H340 L170 138 Z" fill={palette.surface} stroke={palette.accent} strokeOpacity="0.5" /></svg>
        </div>
        <div className="absolute left-1/2 top-[52%] grid size-[72px] -translate-x-1/2 -translate-y-1/2 place-items-center inv-anim" style={{ animation: "inv-fade-out 300ms 450ms both" }}>
          <WaxSeal color={palette.accent} className="absolute inset-0 size-full" />
          <span className="relative" style={{ fontFamily: type.display, fontSize: 24, color: palette.bg }}>{ctx.data.text.monogram}</span>
        </div>
      </div>
    </div>
  );
}

function Cover({ onOpen, auto }: { onOpen: () => void; auto: boolean }) {
  const ctx = useRender();
  const { palette, type } = ctx;
  const family = useFamily();
  return (
    <div className="absolute inset-0 z-30 grid place-items-center" style={{ background: palette.bg, color: palette.ink }}>
      {family === "arch-site" && ctx.inv.design.ornaments ? <IslamicArch color={palette.accent} w={600} h={900} inset={60} className="absolute inset-0 m-auto h-[86%] w-auto opacity-70" /> : null}
      {family === "envelope-site" && ctx.inv.design.ornaments ? <FloralCluster color={palette.accent} leaf={palette.soft} className="absolute left-0 top-0 w-[46%] max-w-[380px] opacity-60" /> : null}
      <div className="relative text-center">
        {family === "envelope-site" ? (
          <span className="relative mx-auto mb-6 grid size-24 place-items-center">
            <WaxSeal color={palette.accent} className="absolute inset-0 size-full" />
            <span className="relative" style={{ fontFamily: type.display, fontSize: 30, color: palette.bg }}>{ctx.data.text.monogram}</span>
          </span>
        ) : (
          <p style={{ fontFamily: type.display, fontSize: 40, color: palette.accent }}>{ctx.data.text.monogram}</p>
        )}
        <p style={{ fontFamily: type.label, fontSize: 12, letterSpacing: "0.3em", textTransform: "uppercase", color: palette.soft }}>{ctx.data.partner1} &nbsp;·&nbsp; {ctx.data.partner2}</p>
        {auto ? null : (
          <button type="button" onClick={onOpen} className="mt-8 min-h-11 rounded-full border px-7 text-sm focus-visible:outline-2 focus-visible:outline-offset-2" style={{ borderColor: palette.accent, color: palette.ink, fontFamily: type.label, letterSpacing: "0.12em", animation: ctx.motion ? "inv-pulse 2.4s ease-in-out infinite" : undefined }}>
            {L.open}
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------------- Sections ---------------- */

function Section({ id, children, style }: { id: BlockId; children: ReactNode; style?: CSSProperties }) {
  const ctx = useRender();
  const family = useFamily();
  const dark = isDark(ctx.palette.bg);
  const base: CSSProperties = { padding: "72px 24px", textAlign: "center", ...style };
  if (family === "envelope-site") {
    const sheet = dark ? "#FBF6EE" : ctx.palette.surface;
    return (
      <section data-block={id} style={{ padding: "28px 20px" }}>
        <div className="mx-auto max-w-[760px]" style={{ ...base, background: sheet, color: dark ? "#3A1E22" : ctx.palette.ink, boxShadow: "0 18px 40px -24px rgba(0,0,0,.45)", borderRadius: 4 }}>{children}</div>
      </section>
    );
  }
  if (family === "arch-site") {
    return (
      <section data-block={id} style={{ padding: "26px 20px" }}>
        <div className="mx-auto max-w-[720px]" style={{ ...base, border: `1px solid ${ctx.palette.accent}`, borderRadius: "360px 360px 8px 8px", background: ctx.palette.surface, paddingTop: 96 }}>{children}</div>
      </section>
    );
  }
  return (
    <section data-block={id} style={base}>
      <div className="mx-auto max-w-[760px]">{children}</div>
    </section>
  );
}

function Divider() {
  const ctx = useRender();
  const family = useFamily();
  if (!ctx.inv.design.ornaments) return null;
  if (family === "arch-site") return <StarDivider color={ctx.palette.accent} className="mx-auto my-2 w-48" />;
  if (family === "envelope-site") return null;
  return <Rule color={ctx.palette.accent} className="mx-auto w-56" />;
}

function capsStyle(ctx: RenderCtx, color?: string): CSSProperties {
  return { fontFamily: ctx.type.label, letterSpacing: "0.3em", textTransform: "uppercase", fontSize: px(ctx, 12), color: color ?? ctx.palette.soft };
}

function Hero({ m }: { m: boolean }) {
  const ctx = useRender();
  const { palette, type } = ctx;
  const family = useFamily();
  const hasPhoto = Boolean(ctx.data.photos["hero"]);
  const name: CSSProperties = { fontFamily: type.display, fontSize: px(ctx, family === "envelope-site" ? (m ? 76 : 120) : m ? 58 : 96), lineHeight: 1.02, color: "inherit" };
  return (
    <section data-block="names" className="relative" style={{ padding: m ? "40px 16px 32px" : "72px 24px 56px", textAlign: "center" }}>
      <div
        className="relative mx-auto max-w-[860px]"
        style={family === "arch-site" ? { maxWidth: m ? 358 : 720, border: ctx.inv.design.ornaments ? `1px solid ${palette.accent}` : undefined, outline: ctx.inv.design.ornaments ? `1px solid ${palette.accent}55` : undefined, outlineOffset: 8, borderRadius: "999px 999px 10px 10px", padding: m ? "120px 20px 40px" : "190px 48px 64px" } : undefined}
      >
        {hasPhoto ? (
          <Photo slot="hero" alt="The couple" className="mx-auto mb-10" style={{ width: m ? 240 : 340, aspectRatio: "4 / 5", borderRadius: family === "arch-site" || family === "classic-site" ? "999px 999px 0 0" : 4, border: `1px solid ${palette.accent}` }} />
        ) : null}
        <Line slot="blessing" style={{ fontSize: px(ctx, m ? 26 : 34), color: palette.accent, marginBottom: 18 }} />
        <Line slot="intro" style={capsStyle(ctx)} />
        <Line slot="partner1" as="h1" style={{ ...name, marginTop: 22 }} />
        <Line slot="connector" style={{ fontFamily: type.body, fontStyle: "italic", fontSize: px(ctx, m ? 28 : 40), color: palette.accent, margin: "6px 0" }} />
        <Line slot="partner2" as="h1" style={name} />
        <Line slot="invite" style={{ fontFamily: type.body, fontStyle: "italic", fontSize: px(ctx, m ? 18 : 22), marginTop: 26, opacity: 0.9 }} />
        <div className="mt-8"><Divider /></div>
        <Line slot="date" style={{ ...capsStyle(ctx, palette.ink), letterSpacing: "0.22em", marginTop: 18, fontSize: px(ctx, m ? 12 : 14) }} />
      </div>
    </section>
  );
}

function Countdown({ m }: { m: boolean }) {
  const ctx = useRender();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  if (!ctx.data.moment) return null;
  const c = countdown(ctx.data.moment, now);
  const cells: [number, string][] = [[c.days, L.days], [c.hours, L.hours], [c.minutes, L.minutes], [c.seconds, L.seconds]];
  return (
    <Section id="countdown">
      <p style={capsStyle(ctx)}>{c.past ? L.married : L.countdown}</p>
      {c.past ? null : (
        <div className="mx-auto mt-6 grid max-w-[520px] grid-cols-4" role="timer" aria-label={`${c.days} days to go`}>
          {cells.map(([value, label], i) => (
            <div key={label} style={{ borderLeft: i ? `1px solid ${ctx.palette.accent}55` : undefined, padding: "6px 0" }}>
              <p style={{ fontFamily: ctx.type.display, fontSize: px(ctx, m ? 36 : 52), lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{String(value).padStart(2, "0")}</p>
              <p style={{ ...capsStyle(ctx), fontSize: px(ctx, 10), marginTop: 8, letterSpacing: "0.2em" }}>{label}</p>
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}

function Events({ m }: { m: boolean }) {
  const ctx = useRender();
  const family = useFamily();
  const events = ctx.data.events;
  if (!events.length) return null;
  return (
    <Section id="events">
      <p style={capsStyle(ctx)}>{L.events}</p>
      <div className={m ? "mt-6 grid gap-4" : `mt-8 grid gap-5 ${events.length > 1 ? "grid-cols-2" : ""}`}>
        {events.map((e) => (
          <div key={e.id} style={{ border: `1px solid ${ctx.palette.accent}66`, borderRadius: family === "arch-site" ? "160px 160px 6px 6px" : family === "envelope-site" ? 2 : 0, padding: family === "arch-site" ? "56px 20px 24px" : "24px 20px", borderStyle: family === "envelope-site" ? "dashed" : "solid" }}>
            <p style={{ fontFamily: ctx.type.display, fontSize: px(ctx, 30) }}>{e.name}</p>
            <p style={{ fontFamily: ctx.type.body, fontSize: px(ctx, 16), marginTop: 8, opacity: 0.85 }}>{e.dateText}{e.time ? ` · ${e.time}` : ""}</p>
            {e.venue ? <p style={{ fontFamily: ctx.type.body, fontSize: px(ctx, 15), marginTop: 4, opacity: 0.7 }}>{e.venue}</p> : null}
            {e.dressCode ? <p style={{ ...capsStyle(ctx), fontSize: px(ctx, 10), marginTop: 10 }}>Dress code · {e.dressCode}</p> : null}
          </div>
        ))}
      </div>
    </Section>
  );
}

function Venue() {
  const ctx = useRender();
  const url = mapsUrl(ctx.data.mapLink, ctx.data.text.venue);
  return (
    <Section id="venue">
      <MapPin aria-hidden="true" className="mx-auto size-6" style={{ color: ctx.palette.accent }} strokeWidth={1.4} />
      <p style={{ ...capsStyle(ctx), marginTop: 10 }}>{L.venue}</p>
      <Line slot="venue" style={{ fontFamily: ctx.type.display, fontSize: px(ctx, 36), marginTop: 12 }} />
      <Line slot="address" style={{ fontFamily: ctx.type.body, fontSize: px(ctx, 17), marginTop: 6, opacity: 0.8 }} />
      <Line slot="time" style={{ fontFamily: ctx.type.body, fontSize: px(ctx, 17), marginTop: 4, opacity: 0.8 }} />
      {url ? (
        <a href={url} target="_blank" rel="noreferrer" className="mt-6 inline-flex min-h-11 items-center rounded-full border px-6 text-sm" style={{ borderColor: ctx.palette.accent, fontFamily: ctx.type.label, letterSpacing: "0.1em" }}>
          {L.directions}
        </a>
      ) : null}
    </Section>
  );
}

function Credit() {
  const ctx = useRender();
  const s = ctx.data.studio;
  return (
    <section data-block="credit" style={{ padding: "40px 24px 56px", textAlign: "center" }}>
      <p style={capsStyle(ctx)}>{L.photography}</p>
      <p style={{ fontFamily: ctx.type.display, fontSize: px(ctx, 24), marginTop: 6 }}>{s.name}</p>
      <p style={{ fontFamily: ctx.type.body, fontSize: px(ctx, 13), marginTop: 4, opacity: 0.7 }}>{[s.instagram, s.portfolio].filter(Boolean).join(" · ")}</p>
    </section>
  );
}

function Block({ id, m }: { id: BlockId; m: boolean }) {
  const ctx = useRender();
  if (ctx.inv.hidden.includes(id)) return null;
  switch (id) {
    case "names":
      return <Hero m={m} />;
    case "family":
      return ctx.data.text.parents ? <Section id="family"><Line slot="parents" style={{ fontFamily: ctx.type.body, fontStyle: "italic", fontSize: px(ctx, 22) }} /></Section> : null;
    case "message":
      return <Section id="message"><Divider /><Line slot="message" style={{ fontFamily: ctx.type.body, fontSize: px(ctx, m ? 22 : 28), lineHeight: 1.5, marginTop: 20 }} /></Section>;
    case "date":
      return (
        <Section id="date">
          <p style={{ fontFamily: ctx.type.display, fontSize: px(ctx, m ? 72 : 110), lineHeight: 1, color: ctx.palette.accent }}>{ctx.data.dateParts.day}</p>
          <p style={{ ...capsStyle(ctx, ctx.palette.ink), marginTop: 10 }}>{ctx.data.dateParts.weekday} · {ctx.data.dateParts.month} {ctx.data.dateParts.year}</p>
        </Section>
      );
    case "countdown":
      return <Countdown m={m} />;
    case "events":
      return <Events m={m} />;
    case "venue":
      return <Venue />;
    case "credit":
      return <Credit />;
    case "closing":
      return <Section id="closing"><Line slot="closing" style={{ fontFamily: ctx.type.display, fontSize: px(ctx, m ? 30 : 40) }} /><p style={{ ...capsStyle(ctx), marginTop: 14 }}>{ctx.data.partner1} &amp; {ctx.data.partner2}</p></Section>;
    default:
      return null;
  }
}

/* ---------------- Page ---------------- */

export function WebsiteRender({ mode, device, replayKey = 0 }: { mode: SiteMode; device: Device; replayKey?: number }) {
  const ctx = useRender();
  const scroller = useRef<HTMLDivElement>(null);
  const opening = ctx.template.recipe?.opening ?? "none";
  const plays = ctx.motion && opening !== "none" && !ctx.inv.hidden.includes("opening");
  const [phase, setPhase] = useState<"cover" | "opening" | "open">(mode === "static" ? "open" : "cover");
  const m = device === "mobile";

  // Replay / mode change restarts from the cover.
  useEffect(() => {
    setPhase(mode === "static" ? "open" : "cover");
    scroller.current?.scrollTo({ top: 0 });
  }, [mode, replayKey]);

  // Library preview opens by itself.
  useEffect(() => {
    if (mode !== "auto" || phase !== "cover") return;
    const timer = window.setTimeout(() => setPhase(plays ? "opening" : "open"), 900);
    return () => window.clearTimeout(timer);
  }, [mode, phase, plays]);

  useEffect(() => {
    if (phase !== "opening") return;
    const timer = window.setTimeout(() => setPhase("open"), (OPENING_MS[opening] ?? 2600) + 200);
    return () => window.clearTimeout(timer);
  }, [phase, opening]);

  // Library preview: a slow glimpse down the page, stopped by any wheel or touch.
  useEffect(() => {
    const el = scroller.current;
    if (mode !== "auto" || phase !== "open" || !el || !ctx.motion) return;
    let raf = 0;
    let stopped = false;
    const stop = () => { stopped = true; };
    el.addEventListener("wheel", stop, { passive: true });
    el.addEventListener("touchstart", stop, { passive: true });
    const start = performance.now() + 700;
    const target = Math.min(el.scrollHeight - el.clientHeight, el.clientHeight * 2.2);
    const tick = (now: number) => {
      if (stopped) return;
      const p = Math.min(1, Math.max(0, (now - start) / 9000));
      el.scrollTop = target * (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("wheel", stop);
      el.removeEventListener("touchstart", stop);
    };
  }, [mode, phase, ctx.motion]);

  const blocks = orderedBlocks(ctx.inv, ctx.template).filter((b) => b !== "opening" && b !== "intro");
  const open = () => setPhase(plays ? "opening" : "open");

  return (
    <div className="relative size-full overflow-hidden" style={{ background: ctx.palette.bg, color: ctx.palette.ink }}>
      <div ref={scroller} className="size-full overflow-y-auto overscroll-contain" style={{ scrollbarWidth: "thin" }}>
        {phase !== "cover" || mode === "static" ? (
          <div className={mode === "static" ? undefined : "inv-anim"} style={mode === "static" ? undefined : { animation: "inv-fade-in 700ms both" }}>
            {blocks.map((b) => <Block key={b} id={b} m={m} />)}
          </div>
        ) : null}
      </div>
      {phase === "cover" ? <Cover onOpen={open} auto={mode === "auto"} /> : null}
      {phase === "opening" ? (opening === "bismillah" ? <BismillahOpening /> : opening === "envelope" ? <EnvelopeOpening /> : <TypographyOpening />) : null}
    </div>
  );
}
