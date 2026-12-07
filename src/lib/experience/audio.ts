/** Pure audio-timeline rules (CapCut-style clips on two lanes). Times are seconds. */
export type AudioLane = "music" | "voice";
export type AudioClip = {
  id: string;
  lane: AudioLane;
  src: string;
  name: string;
  /** Length of the source file; 0 when unknown (the mixer then clamps to the decoded file). */
  duration: number;
  peaks: number[];
  timelineStart: number;
  inPoint: number;
  outPoint: number;
  /** 0-100 */
  volume: number;
  fadeIn: number;
  fadeOut: number;
  trackId?: string;
};
export type AudioTimeline = {
  clips: AudioClip[];
  laneVolumes: Record<AudioLane, number>;
  laneMuted: Record<AudioLane, boolean>;
};
export const MIN_CLIP = 0.2;
export const emptyAudio = (): AudioTimeline => ({
  clips: [],
  laneVolumes: { music: 80, voice: 100 },
  laneMuted: { music: false, voice: false },
});
export const clipLength = (c: AudioClip) => Math.max(0, c.outPoint - c.inPoint);
export const clipEnd = (c: AudioClip) => c.timelineStart + clipLength(c);
const fadeClamp = (c: AudioClip): AudioClip => {
  const len = clipLength(c);
  const fadeIn = Math.max(0, Math.min(c.fadeIn, len));
  const fadeOut = Math.max(0, Math.min(c.fadeOut, len - fadeIn));
  return { ...c, fadeIn, fadeOut };
};
const replace = (a: AudioTimeline, id: string, fn: (c: AudioClip) => AudioClip): AudioTimeline => ({
  ...a,
  clips: a.clips.map((c) => (c.id === id ? fadeClamp(fn(c)) : c)),
});
export function addClip(a: AudioTimeline, clip: AudioClip): AudioTimeline {
  return { ...a, clips: [...a.clips, fadeClamp(clip)] };
}
export function moveClip(a: AudioTimeline, id: string, start: number): AudioTimeline {
  return replace(a, id, (c) => ({ ...c, timelineStart: Math.max(0, start) }));
}
/** Drag the left edge: the clip's right edge stays where it is. */
export function trimClipStart(a: AudioTimeline, id: string, start: number): AudioTimeline {
  return replace(a, id, (c) => {
    const end = clipEnd(c);
    const earliest = Math.max(0, c.timelineStart - c.inPoint);
    const s = Math.min(Math.max(start, earliest), end - MIN_CLIP);
    return { ...c, timelineStart: s, inPoint: c.inPoint + (s - c.timelineStart) };
  });
}
/** Drag the right edge: never past the end of the source file. */
export function trimClipEnd(a: AudioTimeline, id: string, end: number): AudioTimeline {
  return replace(a, id, (c) => {
    const max = c.duration > 0 ? c.duration : Infinity;
    const out = Math.min(max, Math.max(c.inPoint + MIN_CLIP, c.inPoint + (end - c.timelineStart)));
    return { ...c, outPoint: out };
  });
}
export function splitClip(a: AudioTimeline, id: string, at: number, newId: string): AudioTimeline {
  const clip = a.clips.find((c) => c.id === id);
  if (!clip || at <= clip.timelineStart + MIN_CLIP || at >= clipEnd(clip) - MIN_CLIP) return a;
  const cut = clip.inPoint + (at - clip.timelineStart);
  const first = fadeClamp({ ...clip, outPoint: cut, fadeOut: 0 });
  const second = fadeClamp({ ...clip, id: newId, timelineStart: at, inPoint: cut, fadeIn: 0 });
  return { ...a, clips: a.clips.flatMap((c) => (c.id === id ? [first, second] : [c])) };
}
export function deleteClip(a: AudioTimeline, id: string): AudioTimeline {
  return { ...a, clips: a.clips.filter((c) => c.id !== id) };
}
export function duplicateClip(a: AudioTimeline, id: string, newId: string): AudioTimeline {
  const clip = a.clips.find((c) => c.id === id);
  if (!clip) return a;
  return addClip(a, { ...clip, id: newId, timelineStart: clipEnd(clip) });
}
export function replaceClipSource(
  a: AudioTimeline,
  id: string,
  source: { src: string; name: string; duration: number; peaks: number[]; trackId?: string },
): AudioTimeline {
  return replace(a, id, (c) => {
    const { trackId: _old, ...rest } = c;
    const len = Math.min(clipLength(c), source.duration > 0 ? source.duration : clipLength(c));
    return {
      ...rest,
      ...source,
      inPoint: 0,
      outPoint: len,
    };
  });
}
export function patchClip(
  a: AudioTimeline,
  id: string,
  patch: Partial<Pick<AudioClip, "volume" | "fadeIn" | "fadeOut">>,
): AudioTimeline {
  return replace(a, id, (c) => ({ ...c, ...patch }));
}
/** Trim to the experience end, or loop copies of the clip until the end. */
export function fitToLength(
  a: AudioTimeline,
  id: string,
  total: number,
  makeId: (n: number) => string,
): AudioTimeline {
  const clip = a.clips.find((c) => c.id === id);
  if (!clip || clip.timelineStart >= total - MIN_CLIP) return a;
  if (clipEnd(clip) >= total) return trimClipEnd(a, id, total);
  const len = clipLength(clip);
  if (len < MIN_CLIP) return a;
  const copies: AudioClip[] = [];
  let at = clipEnd(clip);
  let n = 0;
  while (at < total - MIN_CLIP && n < 500) {
    const take = Math.min(len, total - at);
    copies.push(
      fadeClamp({ ...clip, id: makeId(n), timelineStart: at, outPoint: clip.inPoint + take }),
    );
    at += take;
    n += 1;
  }
  return { ...a, clips: [...a.clips, ...copies] };
}
/** Gain 0..1 for a clip at timeline time t, before clip and lane volume. */
export function clipEnvelope(c: AudioClip, t: number): number {
  const local = t - c.timelineStart;
  const len = clipLength(c);
  if (local < 0 || local > len) return 0;
  const inG = c.fadeIn > 0 ? local / c.fadeIn : 1;
  const outG = c.fadeOut > 0 ? (len - local) / c.fadeOut : 1;
  return Math.max(0, Math.min(1, inG, outG));
}
export function clipGain(a: AudioTimeline, c: AudioClip): number {
  if (a.laneMuted[c.lane]) return 0;
  return (c.volume / 100) * (a.laneVolumes[c.lane] / 100);
}
/** Where a clip's source should start playing when the playhead is at t. */
export function scheduleFor(c: AudioClip, t: number): { delay: number; offset: number; length: number } | null {
  const end = clipEnd(c);
  if (end <= t) return null;
  const delay = Math.max(0, c.timelineStart - t);
  const offset = c.inPoint + Math.max(0, t - c.timelineStart);
  return { delay, offset, length: c.outPoint - offset };
}
