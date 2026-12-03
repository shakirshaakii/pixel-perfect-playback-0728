/** Card compositions: vector artwork layers + live text slots on a 1000 × 1400 artboard. */
import type { CSSProperties, ReactNode } from "react";

import { FloralCluster, GoldFrame, IslamicArch, KasavuBand, Lamp, Rule } from "./ornaments";
import { Line, px, useRender, type RenderCtx } from "./common";

export const CARD_W = 1000;
export const CARD_H = 1400;

function Paper({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  const { palette } = useRender();
  return (
    <div className="relative overflow-hidden" style={{ width: CARD_W, height: CARD_H, background: palette.bg, color: palette.ink, ...style }}>
      {children}
    </div>
  );
}

function DateBlock({ ctx, variant }: { ctx: RenderCtx; variant: "pipes" | "dots" | "boxed" | "numeric" }) {
  const p = ctx.data.dateParts;
  const label: CSSProperties = { fontFamily: ctx.type.label, letterSpacing: "0.28em", textTransform: "uppercase", fontSize: px(ctx, 20), color: ctx.palette.soft };
  if (!p.ok) return <Line slot="date" style={{ ...label }} />;
  const overridden = Boolean(ctx.inv.wording.date?.[ctx.inv.language]);
  if (overridden || ctx.inv.hidden.includes("date")) return <Line slot="date" style={{ fontFamily: ctx.type.body, fontSize: px(ctx, 34) }} />;
  const wrap = (node: ReactNode) => (
    <div role={ctx.onSelect ? "button" : undefined} tabIndex={ctx.onSelect ? 0 : undefined} aria-label={ctx.onSelect ? "Edit date" : undefined} className={ctx.onSelect ? "cursor-pointer" : undefined} onClick={ctx.onSelect ? (e) => { e.stopPropagation(); ctx.onSelect?.({ kind: "slot", id: "date" }); } : undefined}>
      {node}
    </div>
  );
  if (variant === "pipes") {
    return wrap(
      <div className="flex items-center justify-center" style={{ gap: 34 }}>
        <span style={{ ...label, width: 200, textAlign: "right", color: ctx.palette.ink }}>{p.weekday}</span>
        <span style={{ width: 1, height: 96, background: ctx.palette.accent }} />
        <span style={{ fontFamily: ctx.type.display, fontSize: px(ctx, 96), lineHeight: 1, color: ctx.palette.accent }}>{p.day}</span>
        <span style={{ width: 1, height: 96, background: ctx.palette.accent }} />
        <span style={{ ...label, width: 200, textAlign: "left", color: ctx.palette.ink }}>{p.month}<br />{p.year}</span>
      </div>,
    );
  }
  if (variant === "dots") {
    return wrap(<p style={{ fontFamily: ctx.type.body, fontSize: px(ctx, 40), letterSpacing: "0.2em" }}>{p.day.padStart(2, "0")} · {String(new Date(`${ctx.data.date}T12:00:00`).getMonth() + 1).padStart(2, "0")} · {p.year}</p>);
  }
  if (variant === "boxed") {
    return wrap(
      <div className="mx-auto grid grid-cols-3 text-center" style={{ width: 620, border: `2px solid ${ctx.palette.accent}` }}>
        <span style={{ ...label, padding: "22px 0", color: ctx.palette.ink }}>{p.weekday}</span>
        <span style={{ fontFamily: ctx.type.display, fontSize: px(ctx, 64), lineHeight: 1.4, borderInline: `2px solid ${ctx.palette.accent}`, color: ctx.palette.accent }}>{p.day}</span>
        <span style={{ ...label, padding: "22px 0", color: ctx.palette.ink }}>{p.month}<br />{p.year}</span>
      </div>,
    );
  }
  const mm = String(new Date(`${ctx.data.date}T12:00:00`).getMonth() + 1).padStart(2, "0");
  return wrap(<p style={{ fontFamily: ctx.type.display, fontSize: px(ctx, 120), lineHeight: 1, letterSpacing: "-0.02em" }}>{p.day.padStart(2, "0")}.{mm}.{p.year.slice(2)}</p>);
}

/** Royal Gold — formal centred layout inside a double gold frame with a monogram crest. */
function FrameCard() {
  const ctx = useRender();
  const { palette, type } = ctx;
  const caps: CSSProperties = { fontFamily: type.label, letterSpacing: "0.32em", textTransform: "uppercase", fontSize: px(ctx, 20), color: palette.soft };
  return (
    <Paper style={{ background: `radial-gradient(120% 80% at 50% 0%, ${palette.surface} 0%, ${palette.bg} 60%)` }}>
      {ctx.inv.design.ornaments ? <GoldFrame color={palette.accent} className="absolute inset-0 size-full" /> : null}
      <div className="absolute inset-0 flex flex-col items-center text-center" style={{ padding: "150px 130px 140px" }}>
        <div className="grid place-items-center rounded-full" style={{ width: 128, height: 128, border: `2px solid ${palette.accent}`, marginTop: -40 }}>
          <Line slot="monogram" style={{ fontFamily: type.display, fontSize: px(ctx, 44), letterSpacing: "0.12em", color: palette.accent }} />
        </div>
        <Line slot="intro" style={{ ...caps, marginTop: 56 }} />
        <Line slot="partner1" as="h1" fit={9} style={{ fontFamily: type.display, fontSize: px(ctx, 104), lineHeight: 1.05, marginTop: 36, letterSpacing: "0.04em" }} />
        <Line slot="surname1" style={{ ...caps, marginTop: 6 }} />
        <Line slot="connector" style={{ fontFamily: type.body, fontStyle: "italic", fontSize: px(ctx, 48), color: palette.accent, margin: "10px 0" }} />
        <Line slot="partner2" as="h1" fit={9} style={{ fontFamily: type.display, fontSize: px(ctx, 104), lineHeight: 1.05, letterSpacing: "0.04em" }} />
        <Line slot="surname2" style={{ ...caps, marginTop: 6 }} />
        <Line slot="invite" fit={60} style={{ fontFamily: type.body, fontStyle: "italic", fontSize: px(ctx, 34), lineHeight: 1.4, marginTop: 44, maxWidth: 640 }} />
        <div style={{ marginTop: 56 }}><DateBlock ctx={ctx} variant="pipes" /></div>
        <Line slot="time" style={{ fontFamily: type.body, fontSize: px(ctx, 30), marginTop: 28 }} />
        <div className="mt-auto">
          <Line slot="venue" fit={30} style={{ fontFamily: type.display, fontSize: px(ctx, 40), letterSpacing: "0.06em" }} />
          <Line slot="address" fit={46} style={{ ...caps, letterSpacing: "0.18em", marginTop: 10 }} />
          <Line slot="closing" style={{ fontFamily: type.body, fontStyle: "italic", fontSize: px(ctx, 28), color: palette.accent, marginTop: 30 }} />
        </div>
      </div>
    </Paper>
  );
}

/** Rose Garden — an arched window with rose clusters spilling over two corners, script names. */
function BotanicalCard() {
  const ctx = useRender();
  const { palette, type } = ctx;
  const body: CSSProperties = { fontFamily: type.body, fontSize: px(ctx, 30), lineHeight: 1.45 };
  return (
    <Paper>
      <div className="absolute" style={{ left: 120, right: 120, top: 120, bottom: 110, borderRadius: "380px 380px 24px 24px", background: palette.surface, border: `1.5px solid ${palette.accent}` }} />
      {ctx.inv.design.ornaments ? (
        <>
          <FloralCluster color={palette.accent} leaf={palette.soft} className="absolute" style={{ left: 30, top: 40, width: 470 }} />
          <FloralCluster color={palette.accent} leaf={palette.soft} className="absolute" style={{ right: 20, bottom: 20, width: 430, transform: "scale(-1,-1)" }} />
        </>
      ) : null}
      <div className="absolute inset-0 flex flex-col items-center text-center" style={{ padding: "330px 190px 170px" }}>
        <Line slot="intro" style={{ ...body, fontStyle: "italic", color: palette.soft }} />
        <Line slot="partner1" as="h1" fit={8} style={{ fontFamily: type.display, fontSize: px(ctx, 150), lineHeight: 1, marginTop: 30, color: palette.ink }} />
        <Line slot="connector" style={{ fontFamily: type.body, fontSize: px(ctx, 40), color: palette.accent, margin: "4px 0" }} />
        <Line slot="partner2" as="h1" fit={8} style={{ fontFamily: type.display, fontSize: px(ctx, 150), lineHeight: 1, color: palette.ink }} />
        <Line slot="invite" fit={58} style={{ ...body, marginTop: 40, maxWidth: 560 }} />
        <div style={{ marginTop: 50 }}><DateBlock ctx={ctx} variant="dots" /></div>
        <Line slot="time" style={{ ...body, marginTop: 14, color: palette.soft }} />
        <Rule color={palette.accent} className="my-10" style={{ width: 220 }} />
        <Line slot="venue" fit={28} style={{ fontFamily: type.body, fontSize: px(ctx, 36), fontWeight: 500, letterSpacing: "0.04em" }} />
        <Line slot="address" fit={44} style={{ ...body, fontSize: px(ctx, 24), color: palette.soft, marginTop: 6 }} />
        <Line slot="closing" style={{ ...body, fontStyle: "italic", marginTop: "auto", color: palette.accent }} />
      </div>
    </Paper>
  );
}

/** Noor — Nikah card inside a full-height Mughal arch, Bismillah at the apex, parents line. */
function ArchCard() {
  const ctx = useRender();
  const { palette, type } = ctx;
  const caps: CSSProperties = { fontFamily: type.label, letterSpacing: "0.3em", textTransform: "uppercase", fontSize: px(ctx, 19), color: palette.soft };
  return (
    <Paper style={{ background: `radial-gradient(90% 60% at 50% 30%, ${palette.surface} 0%, ${palette.bg} 70%)` }}>
      {ctx.inv.design.ornaments ? <IslamicArch color={palette.accent} className="absolute inset-0 size-full" /> : null}
      <div className="absolute inset-0 flex flex-col items-center text-center" style={{ padding: "250px 170px 170px" }}>
        <Line slot="blessing" fit={34} style={{ fontSize: px(ctx, 46), color: palette.accent, lineHeight: 1.6 }} />
        <Line slot="intro" style={{ ...caps, marginTop: 34 }} />
        <Line slot="parents" fit={60} style={{ fontFamily: type.body, fontSize: px(ctx, 26), fontStyle: "italic", marginTop: 18, color: palette.soft }} />
        <Line slot="partner1" as="h1" fit={9} style={{ fontFamily: type.display, fontSize: px(ctx, 112), lineHeight: 1.05, marginTop: 50, fontWeight: 500 }} />
        <Line slot="connector" style={{ fontFamily: type.display, fontSize: px(ctx, 54), color: palette.accent, margin: "6px 0" }} />
        <Line slot="partner2" as="h1" fit={9} style={{ fontFamily: type.display, fontSize: px(ctx, 112), lineHeight: 1.05, fontWeight: 500 }} />
        <Line slot="invite" fit={58} style={{ fontFamily: type.body, fontSize: px(ctx, 32), lineHeight: 1.45, marginTop: 40, maxWidth: 600 }} />
        <div style={{ marginTop: 46 }}><DateBlock ctx={ctx} variant="pipes" /></div>
        <Line slot="time" style={{ fontFamily: type.body, fontSize: px(ctx, 28), marginTop: 20 }} />
        <div className="mt-auto">
          <Line slot="venue" fit={30} style={{ fontFamily: type.display, fontSize: px(ctx, 38), letterSpacing: "0.05em", color: palette.accent }} />
          <Line slot="address" fit={46} style={{ ...caps, letterSpacing: "0.16em", marginTop: 8 }} />
          <Line slot="closing" style={{ fontFamily: type.body, fontStyle: "italic", fontSize: px(ctx, 28), marginTop: 24 }} />
        </div>
      </div>
    </Paper>
  );
}

/** Kerala Heritage — kasavu borders top and bottom, a brass lamp, boxed date, "weds". */
function KasavuCard() {
  const ctx = useRender();
  const { palette, type } = ctx;
  const caps: CSSProperties = { fontFamily: type.label, letterSpacing: "0.26em", textTransform: "uppercase", fontSize: px(ctx, 20), color: palette.soft };
  return (
    <Paper>
      {ctx.inv.design.ornaments ? (
        <>
          <KasavuBand color={palette.accent} ink={palette.ink} className="absolute left-0 top-0 w-full" style={{ height: 96 }} />
          <KasavuBand color={palette.accent} ink={palette.ink} className="absolute bottom-0 left-0 w-full" style={{ height: 96, transform: "scaleY(-1)" }} />
          <div className="absolute inset-y-0" style={{ left: 56, width: 3, background: palette.accent, opacity: 0.6 }} />
          <div className="absolute inset-y-0" style={{ right: 56, width: 3, background: palette.accent, opacity: 0.6 }} />
        </>
      ) : null}
      <div className="absolute inset-0 flex flex-col items-center text-center" style={{ padding: "150px 140px 160px" }}>
        {ctx.inv.design.ornaments ? <Lamp color={palette.accent} style={{ width: 70 }} /> : null}
        <Line slot="blessing" style={{ fontFamily: type.display, fontSize: px(ctx, 34), letterSpacing: "0.12em", color: palette.accent, marginTop: 20 }} />
        <Line slot="intro" style={{ ...caps, marginTop: 22 }} />
        <Line slot="parents" fit={60} style={{ fontFamily: type.body, fontSize: px(ctx, 26), fontStyle: "italic", marginTop: 14, color: palette.soft }} />
        <div className="flex w-full items-center justify-center" style={{ gap: 30, marginTop: 56 }}>
          <Line slot="partner1" as="h1" fit={8} style={{ fontFamily: type.display, fontSize: px(ctx, 92), lineHeight: 1 }} />
        </div>
        <Line slot="connector" style={{ fontFamily: type.body, fontStyle: "italic", fontSize: px(ctx, 40), color: palette.accent, margin: "16px 0" }} />
        <Line slot="partner2" as="h1" fit={8} style={{ fontFamily: type.display, fontSize: px(ctx, 92), lineHeight: 1 }} />
        <Line slot="invite" fit={60} style={{ fontFamily: type.body, fontSize: px(ctx, 32), lineHeight: 1.45, marginTop: 46, maxWidth: 640 }} />
        <div style={{ marginTop: 50 }}><DateBlock ctx={ctx} variant="boxed" /></div>
        <Line slot="time" style={{ fontFamily: type.body, fontSize: px(ctx, 28), marginTop: 20 }} />
        <div className="mt-auto">
          <Line slot="venue" fit={30} style={{ fontFamily: type.display, fontSize: px(ctx, 38) }} />
          <Line slot="address" fit={46} style={{ ...caps, letterSpacing: "0.14em", marginTop: 8 }} />
          <Line slot="closing" style={{ fontFamily: type.body, fontStyle: "italic", fontSize: px(ctx, 28), marginTop: 22, color: palette.accent }} />
        </div>
      </div>
    </Paper>
  );
}

/** Clean White — asymmetric editorial layout: stacked names, big numeric date, two-column details. */
function MinimalCard() {
  const ctx = useRender();
  const { palette, type } = ctx;
  const caps: CSSProperties = { fontFamily: type.label, letterSpacing: "0.24em", textTransform: "uppercase", fontSize: px(ctx, 18), color: palette.soft };
  return (
    <Paper>
      <div className="absolute inset-0 flex flex-col" style={{ padding: "120px 110px" }}>
        <div className="flex items-start justify-between">
          <Line slot="monogram" style={{ fontFamily: type.display, fontSize: px(ctx, 36), letterSpacing: "0.1em" }} />
          {ctx.inv.design.ornaments ? <span style={{ width: 120, height: 1, background: palette.accent, marginTop: 24 }} /> : null}
        </div>
        <div style={{ marginTop: 150 }}>
          <Line slot="partner1" as="h1" fit={9} style={{ fontFamily: type.display, fontSize: px(ctx, 150), lineHeight: 0.95, letterSpacing: "-0.02em" }} />
          <Line slot="connector" style={{ fontFamily: type.display, fontStyle: "italic", fontSize: px(ctx, 70), color: palette.accent, lineHeight: 1.1, paddingLeft: 8 }} />
          <Line slot="partner2" as="h1" fit={9} style={{ fontFamily: type.display, fontSize: px(ctx, 150), lineHeight: 0.95, letterSpacing: "-0.02em" }} />
        </div>
        <Line slot="invite" fit={40} style={{ fontFamily: type.body, fontSize: px(ctx, 34), marginTop: 44, color: palette.soft }} />
        <div style={{ marginTop: 90 }}><DateBlock ctx={ctx} variant="numeric" /></div>
        <div className="mt-auto grid grid-cols-2" style={{ gap: 40, borderTop: `1px solid ${palette.ink}`, paddingTop: 34 }}>
          <div>
            <p style={caps}>When</p>
            <Line slot="date" style={{ fontFamily: type.body, fontSize: px(ctx, 24), marginTop: 10, lineHeight: 1.4 }} />
            <Line slot="time" style={{ fontFamily: type.body, fontSize: px(ctx, 24), lineHeight: 1.4 }} />
          </div>
          <div>
            <p style={caps}>Where</p>
            <Line slot="venue" fit={26} style={{ fontFamily: type.body, fontSize: px(ctx, 24), marginTop: 10, lineHeight: 1.4 }} />
            <Line slot="address" fit={40} style={{ fontFamily: type.body, fontSize: px(ctx, 22), lineHeight: 1.4, color: palette.soft }} />
          </div>
        </div>
        <Line slot="closing" style={{ ...caps, marginTop: 34, color: palette.accent }} />
      </div>
    </Paper>
  );
}

export function CardRender() {
  const ctx = useRender();
  switch (ctx.template.recipe?.layout) {
    case "botanical":
      return <BotanicalCard />;
    case "arch":
      return <ArchCard />;
    case "kasavu":
      return <KasavuCard />;
    case "minimal":
      return <MinimalCard />;
    default:
      return <FrameCard />;
  }
}
