/** Vector artwork layers. Live text is never baked into these, so wording stays editable and crisp. */
import type { CSSProperties } from "react";

type Art = { color: string; className?: string; style?: CSSProperties };

/** Double gold rule frame with corner flourishes and a crest at the top. */
export function GoldFrame({ color, className, style, w = 1000, h = 1400 }: Art & { w?: number; h?: number }) {
  const corner = (x: number, y: number, sx: number, sy: number) => (
    <g transform={`translate(${x} ${y}) scale(${sx} ${sy})`} fill="none" stroke={color} strokeWidth="2">
      <path d="M0 70 C0 30 30 0 70 0" />
      <path d="M14 70 C14 38 38 14 70 14" strokeWidth="1" />
      <path d="M22 22 C40 34 34 52 22 60 C10 52 4 34 22 22 Z" fill={color} fillOpacity="0.85" stroke="none" />
      <path d="M70 0 C90 18 110 18 130 6" />
      <path d="M0 70 C18 90 18 110 6 130" />
      <circle cx="130" cy="6" r="3" fill={color} stroke="none" />
      <circle cx="6" cy="130" r="3" fill={color} stroke="none" />
    </g>
  );
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} style={style} aria-hidden="true">
      <rect x="40" y="40" width={w - 80} height={h - 80} fill="none" stroke={color} strokeWidth="3" />
      <rect x="58" y="58" width={w - 116} height={h - 116} fill="none" stroke={color} strokeWidth="1" />
      {corner(58, 58, 1, 1)}
      {corner(w - 58, 58, -1, 1)}
      {corner(58, h - 58, 1, -1)}
      {corner(w - 58, h - 58, -1, -1)}
      <g transform={`translate(${w / 2} 58)`} fill="none" stroke={color} strokeWidth="1.5">
        <path d="M-110 0 C-70 0 -50 -24 0 -24 C50 -24 70 0 110 0" fill={color} fillOpacity="0" />
        <path d="M-60 0 C-40 22 40 22 60 0" />
      </g>
    </svg>
  );
}

function Rose({ x, y, r, color, leaf, rot = 0 }: { x: number; y: number; r: number; color: string; leaf: string; rot?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <ellipse cx={-r * 1.15} cy={r * 0.5} rx={r * 0.9} ry={r * 0.36} fill={leaf} transform={`rotate(-28 ${-r * 1.15} ${r * 0.5})`} />
      <ellipse cx={r * 1.1} cy={r * 0.7} rx={r * 0.85} ry={r * 0.32} fill={leaf} transform={`rotate(32 ${r * 1.1} ${r * 0.7})`} />
      <circle r={r} fill={color} />
      <circle r={r * 0.78} fill="#fff" fillOpacity="0.16" />
      <path d={`M${-r * 0.55} 0 C${-r * 0.55} ${-r * 0.6} ${r * 0.55} ${-r * 0.6} ${r * 0.5} 0 C${r * 0.45} ${r * 0.45} ${-r * 0.3} ${r * 0.45} ${-r * 0.25} 0 C${-r * 0.2} ${-r * 0.25} ${r * 0.2} ${-r * 0.25} ${r * 0.18} 0`} fill="none" stroke="#000" strokeOpacity="0.18" strokeWidth={Math.max(1.5, r * 0.07)} />
    </g>
  );
}

/** A cluster of roses and leaves, drawn for a top-left corner; mirror with CSS for others. */
export function FloralCluster({ color, leaf, className, style }: Art & { leaf: string }) {
  return (
    <svg viewBox="0 0 420 380" className={className} style={style} aria-hidden="true">
      <g fill={leaf} fillOpacity="0.9">
        <path d="M0 120 C80 90 150 100 230 40 C170 120 90 140 0 160 Z" />
        <path d="M60 0 C90 70 80 140 130 220 C60 170 40 90 30 0 Z" fillOpacity="0.7" />
        <path d="M200 160 C250 150 300 170 340 210 C290 205 240 200 200 180 Z" fillOpacity="0.6" />
      </g>
      <g stroke={leaf} strokeWidth="2" fill="none" strokeOpacity="0.8">
        <path d="M10 220 C80 200 140 230 210 300" />
        <path d="M150 20 C200 60 250 70 330 60" />
      </g>
      {[[230, 300, 9], [330, 60, 8], [300, 200, 7], [120, 250, 6]].map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={color} fillOpacity="0.7" />)}
      <Rose x={120} y={110} r={62} color={color} leaf={leaf} rot={-10} />
      <Rose x={215} y={70} r={40} color={color} leaf={leaf} rot={20} />
      <Rose x={60} y={210} r={36} color={color} leaf={leaf} rot={-40} />
    </svg>
  );
}

/** Pointed (Mughal) arch outline with a crescent and star at the apex. */
export function IslamicArch({ color, className, style, w = 1000, h = 1400, inset = 90 }: Art & { w?: number; h?: number; inset?: number }) {
  const x0 = inset;
  const x1 = w - inset;
  const top = inset + 40;
  const spring = inset + 360;
  const mid = w / 2;
  const arch = (d: number) => `M${x0 + d} ${h - inset - d} L${x0 + d} ${spring} C${x0 + d} ${spring - 170} ${mid - 120} ${top + d + 40} ${mid} ${top + d} C${mid + 120} ${top + d + 40} ${x1 - d} ${spring - 170} ${x1 - d} ${spring} L${x1 - d} ${h - inset - d} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} style={style} aria-hidden="true">
      <path d={arch(0)} fill="none" stroke={color} strokeWidth="3" />
      <path d={arch(18)} fill="none" stroke={color} strokeWidth="1" />
      <g transform={`translate(${mid} ${top - 6})`}>
        <path d="M-14 -40 A26 26 0 1 0 14 -40 A20 20 0 1 1 -14 -40 Z" fill={color} transform="rotate(200 0 -40)" />
        <path d="M22 -58 l3.5 7 7.5 1 -5.5 5 1.5 7.5 -7 -3.5 -7 3.5 1.5 -7.5 -5.5 -5 7.5 -1 Z" fill={color} />
      </g>
      <g fill="none" stroke={color} strokeWidth="1" strokeOpacity="0.55">
        {Array.from({ length: 9 }, (_, i) => {
          const x = x0 + 60 + i * ((x1 - x0 - 120) / 8);
          return <path key={i} d={`M${x} ${h - inset - 40} l12 -12 12 12 -12 12 Z`} />;
        })}
      </g>
    </svg>
  );
}

/** Eight-point star tile used as a divider. */
export function StarDivider({ color, className, style }: Art) {
  return (
    <svg viewBox="0 0 240 24" className={className} style={style} aria-hidden="true">
      <line x1="0" y1="12" x2="96" y2="12" stroke={color} strokeWidth="1" />
      <line x1="144" y1="12" x2="240" y2="12" stroke={color} strokeWidth="1" />
      <g transform="translate(120 12)" fill={color}>
        <rect x="-8" y="-8" width="16" height="16" />
        <rect x="-8" y="-8" width="16" height="16" transform="rotate(45)" />
        <circle r="3.5" fill="none" />
      </g>
    </svg>
  );
}

/** Kerala kasavu saree border: a wide gold band, fine stripes and a temple-step motif. */
export function KasavuBand({ color, ink, className, style, w = 1000 }: Art & { ink: string; w?: number }) {
  const steps = Math.ceil(w / 40);
  return (
    <svg viewBox={`0 0 ${w} 96`} preserveAspectRatio="none" className={className} style={style} aria-hidden="true">
      <rect x="0" y="0" width={w} height="40" fill={color} />
      <rect x="0" y="46" width={w} height="4" fill={color} />
      <rect x="0" y="56" width={w} height="2" fill={ink} fillOpacity="0.5" />
      <g fill={color}>
        {Array.from({ length: steps }, (_, i) => (
          <path key={i} d={`M${i * 40} 64 h10 v8 h8 v8 h4 v-8 h8 v-8 h10 v4 h-6 v8 h-8 v8 h-12 v-8 h-8 v-8 h-6 Z`} />
        ))}
      </g>
    </svg>
  );
}

/** Nilavilakku (Kerala brass lamp) with a flame. */
export function Lamp({ color, className, style }: Art) {
  return (
    <svg viewBox="0 0 120 200" className={className} style={style} aria-hidden="true">
      <path d="M60 6 C70 22 70 34 60 42 C50 34 50 22 60 6 Z" fill={color} fillOpacity="0.9" />
      <path d="M30 52 Q60 70 90 52 L84 60 Q60 74 36 60 Z" fill={color} />
      <rect x="56" y="62" width="8" height="80" fill={color} />
      <ellipse cx="60" cy="100" rx="18" ry="5" fill={color} />
      <path d="M36 150 Q60 136 84 150 L96 186 H24 Z" fill={color} />
      <rect x="18" y="186" width="84" height="8" rx="2" fill={color} />
    </svg>
  );
}

/** Thin rules with a small diamond. */
export function Rule({ color, className, style, width = 260 }: Art & { width?: number }) {
  return (
    <svg viewBox={`0 0 ${width} 12`} className={className} style={style} aria-hidden="true">
      <line x1="0" y1="6" x2={width / 2 - 12} y2="6" stroke={color} strokeWidth="1" />
      <line x1={width / 2 + 12} y1="6" x2={width} y2="6" stroke={color} strokeWidth="1" />
      <path d={`M${width / 2} 1 l5 5 -5 5 -5 -5 Z`} fill={color} />
    </svg>
  );
}

/** Wax seal; the monogram is live text laid over it by the caller. */
export function WaxSeal({ color, className, style }: Art) {
  return (
    <svg viewBox="0 0 120 120" className={className} style={style} aria-hidden="true">
      <path d="M60 4 C72 8 78 2 88 10 C96 18 108 18 112 30 C116 42 120 48 114 60 C118 72 112 80 110 90 C102 100 96 108 84 110 C72 116 66 118 56 114 C44 118 34 112 26 106 C16 100 8 92 8 80 C2 70 4 60 6 50 C4 38 12 30 18 22 C26 12 36 10 46 6 C50 4 54 2 60 4 Z" fill={color} />
      <circle cx="60" cy="60" r="38" fill="none" stroke="#000" strokeOpacity="0.18" strokeWidth="3" />
      <circle cx="60" cy="60" r="32" fill="none" stroke="#fff" strokeOpacity="0.18" strokeWidth="1.5" />
    </svg>
  );
}

/** One petal shape for falling-petal motion. */
export function Petal({ color, className, style }: Art) {
  return (
    <svg viewBox="0 0 40 52" className={className} style={style} aria-hidden="true">
      <path d="M20 2 C34 12 40 30 26 48 C22 52 18 52 14 48 C0 30 6 12 20 2 Z" fill={color} />
      <path d="M20 8 C22 22 22 34 20 46" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.5" fill="none" />
    </svg>
  );
}
