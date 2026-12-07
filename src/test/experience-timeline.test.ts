import { describe, expect, it } from "vitest";
import { createExperience, slideOrder, timeline, type StudioPhoto } from "@/lib/experience-model";
import {
  applyTemplate,
  createRedesign,
  effectiveExperience,
  isCustomised,
  photoAt,
  withAudioTimeline,
} from "@/lib/experience/model";
import {
  addClip,
  clipEnd,
  clipEnvelope,
  clipGain,
  deleteClip,
  duplicateClip,
  emptyAudio,
  fitToLength,
  moveClip,
  scheduleFor,
  splitClip,
  trimClipEnd,
  trimClipStart,
  type AudioClip,
} from "@/lib/experience/audio";
import { makeScale } from "@/components/album/experience/ExperienceTimeline";

const ctx = { names: "Aisha & Rahul", date: "2026-12-07", events: ["Mehendi", "Nikah"] };
const photos = (n: number): StudioPhoto[] =>
  Array.from({ length: n }, (_, i) => ({ id: `p${i}`, url: "", event: i < n / 2 ? "Mehendi" : "Nikah", quality: 0, moment: null, group: "couple", favourite: false }));
const clip = (over: Partial<AudioClip> = {}): AudioClip => ({
  id: "a",
  lane: "music",
  src: "dsfile:a",
  name: "Song",
  duration: 60,
  peaks: [],
  timelineStart: 10,
  inPoint: 5,
  outPoint: 25,
  volume: 100,
  fadeIn: 2,
  fadeOut: 2,
  ...over,
});
const withClip = (c = clip()) => addClip(emptyAudio(), c);

describe("Experience switch and content", () => {
  it("Off keeps every setting and only marks the experience as disabled", () => {
    const c = createRedesign(createExperience(photos(10), ctx));
    const off = { ...c, enabled: false };
    expect(effectiveExperience(off).enabled).toBe(false);
    expect(effectiveExperience({ ...off, enabled: true })).toEqual(effectiveExperience(c));
  });
  it("hiding a content row removes it from both intro and outro", () => {
    const c = { ...createRedesign(createExperience(photos(10), ctx)), hidden: ["studio" as const, "names" as const] };
    const e = effectiveExperience(c);
    expect(e.intro.show.studio).toBe(false);
    expect(e.intro.show.names).toBe(false);
    expect(e.outro.fields).not.toContain("studio");
    expect(isCustomised(c)).toBe(true);
  });
  it("applying a template never touches photos, focus points or audio voice clips when wording is kept", () => {
    const base = createRedesign(createExperience(photos(10), ctx));
    const c = { ...base, focal: { p1: { x: 20, y: 30 } }, audio: addClip(emptyAudio(), clip({ lane: "voice", id: "v" })) };
    const next = applyTemplate(c, "black-tie", true);
    expect(next.focal).toEqual(c.focal);
    expect(next.audio?.clips.map((x) => x.id)).toContain("v");
    expect(slideOrder(next, photos(10))).toEqual(slideOrder(c, photos(10)));
    expect(applyTemplate(c, "black-tie", false).audio?.clips.some((x) => x.lane === "voice")).toBe(false);
  });
  it("earlier single music and voice settings become timeline clips without loss", () => {
    const c = createRedesign(createExperience(photos(10), ctx));
    const old = { ...c, sound: { ...c.sound, mode: "both" as const, customUrl: "dsfile:m", customName: "Ours", customSeconds: 90, startAt: 4, voiceUrl: "dsfile:v", voiceSeconds: 12, trimStart: 1, trimEnd: 9 } };
    const migrated = withAudioTimeline(old, 60);
    expect(migrated.audio?.clips.map((x) => [x.lane, x.src, x.inPoint, x.outPoint])).toEqual([
      ["music", "dsfile:m", 4, 64],
      ["voice", "dsfile:v", 1, 9],
    ]);
    expect(migrated.sound).toEqual(old.sound);
  });
});

describe("Audio clips", () => {
  it("moves without going before zero", () => {
    expect(moveClip(withClip(), "a", -5).clips[0]?.timelineStart).toBe(0);
  });
  it("trimming the left edge keeps the right edge fixed and cannot reveal audio before the file start", () => {
    const a = trimClipStart(withClip(), "a", 12);
    expect(a.clips[0]?.inPoint).toBe(7);
    expect(clipEnd(a.clips[0] as AudioClip)).toBe(30);
    expect(trimClipStart(withClip(), "a", 0).clips[0]?.timelineStart).toBe(5);
  });
  it("trimming the right edge never runs past the file", () => {
    expect(trimClipEnd(withClip(), "a", 200).clips[0]?.outPoint).toBe(60);
  });
  it("split at the playhead makes two continuous clips", () => {
    const a = splitClip(withClip(), "a", 18, "b");
    const [first, second] = a.clips;
    expect(first?.outPoint).toBe(13);
    expect(second?.timelineStart).toBe(18);
    expect(second?.inPoint).toBe(13);
    expect(first?.fadeOut).toBe(0);
    expect(second?.fadeIn).toBe(0);
    expect(splitClip(withClip(), "a", 40, "b").clips).toHaveLength(1);
  });
  it("duplicate places the copy right after; delete removes only that clip", () => {
    const a = duplicateClip(withClip(), "a", "b");
    expect(a.clips[1]?.timelineStart).toBe(30);
    expect(deleteClip(a, "a").clips.map((c) => c.id)).toEqual(["b"]);
  });
  it("fit to video length trims a long clip or loops a short one to the end", () => {
    expect(clipEnd(fitToLength(withClip(), "a", 20, (n) => `x${n}`).clips[0] as AudioClip)).toBe(20);
    const looped = fitToLength(withClip(), "a", 75, (n) => `x${n}`);
    expect(looped.clips.map((c) => clipEnd(c))).toEqual([30, 50, 70, 75]);
  });
  it("fades shape the gain and lane mute silences it", () => {
    const c = clip();
    expect(clipEnvelope(c, 10)).toBe(0);
    expect(clipEnvelope(c, 11)).toBe(0.5);
    expect(clipEnvelope(c, 20)).toBe(1);
    expect(clipEnvelope(c, 29)).toBe(0.5);
    const a = { ...withClip(c), laneVolumes: { music: 50, voice: 100 } };
    expect(clipGain(a, c)).toBe(0.5);
    expect(clipGain({ ...a, laneMuted: { music: true, voice: false } }, c)).toBe(0);
  });
  it("seeking restarts each clip at the right source offset", () => {
    expect(scheduleFor(clip(), 0)).toEqual({ delay: 10, offset: 5, length: 20 });
    expect(scheduleFor(clip(), 15)).toEqual({ delay: 0, offset: 10, length: 15 });
    expect(scheduleFor(clip(), 31)).toBeNull();
  });
});

describe("Timeline scale and photo jump", () => {
  for (const n of [20, 300, 1000]) {
    it(`maps time and position both ways for ${n} photos, with intro and outro always visible`, () => {
      const c = createRedesign(createExperience(photos(n), ctx));
      const tl = timeline(c, slideOrder(c, photos(n)).length);
      const s = makeScale(tl.opening, tl.slideshow, tl.outro, 900, 1);
      expect(s.introW).toBeGreaterThanOrEqual(56);
      expect(s.outroW).toBeGreaterThanOrEqual(56);
      expect(Math.round(s.width)).toBe(900);
      for (const t of [0, tl.opening / 2, tl.opening + tl.slideshow / 2, tl.total - 1]) expect(s.t(s.x(t))).toBeCloseTo(t, 6);
      const sec = tl.slideshow / n;
      const k = Math.min(36, n - 1);
      expect(photoAt(tl.opening + k * sec + 0.01, tl.opening, sec, n)).toBe(k);
      expect(photoAt(tl.total, tl.opening, sec, n)).toBe(n - 1);
    });
  }
});
