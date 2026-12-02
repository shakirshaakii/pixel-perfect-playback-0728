export type PresetCategory = "opening" | "slideshow" | "transition" | "music";

export type MotionPreset = {
  id: string;
  name: string;
  /** Keyframe name defined in styles.css. */
  keyframe: string;
  seconds: number;
  easing: string;
};

export type MusicPreset = {
  id: string;
  name: string;
  mood: string;
  bpm: number;
};

const easings = [
  "cubic-bezier(0.22, 1, 0.36, 1)",
  "ease-out",
  "cubic-bezier(0.65, 0, 0.35, 1)",
  "ease-in-out",
];

function motion(prefix: string, names: string[], keyframes: string[], base: number): MotionPreset[] {
  return names.map((name, index) => ({
    id: `${prefix}-${index + 1}`,
    name,
    keyframe: keyframes[index % keyframes.length] ?? "ds-fade",
    seconds: base + (index % 3) * 0.6,
    easing: easings[index % easings.length] ?? "ease-out",
  }));
}

export const openingPresets = motion(
  "opening",
  [
    "Soft fade", "Gentle rise", "Golden zoom", "Petal bloom", "Glide in",
    "Morning mist", "Curtain call", "Iris reveal", "Ink wipe", "Page turn",
    "First light", "Slow reveal", "Veil lift", "Arrival", "Spotlight",
    "Sunset wipe", "Bloom & rise", "Silk drift", "Grand entrance", "Quiet hello",
  ],
  ["ds-fade", "ds-rise", "ds-zoom-in", "ds-zoom-out", "ds-slide-left", "ds-blur", "ds-curtain", "ds-iris", "ds-wipe", "ds-flip"],
  2.6,
);

export const slideshowPresets = motion(
  "slideshow",
  [
    "Ken Burns", "Gallery pan", "Filmstrip", "Slow drift", "Classic",
    "Portrait focus", "Wide pan", "Story reel", "Gentle push", "Calm cycle",
    "Memory lane", "Cinematic", "Moments", "Golden hour", "Reel loop",
    "Soft pan", "Album flip", "Heirloom", "Breeze", "Timeless",
  ],
  ["ds-kenburns", "ds-pan", "ds-strip", "ds-kenburns", "ds-fade"],
  5,
);

export const transitionPresets = motion(
  "transition",
  [
    "Crossfade", "Slide", "Push left", "Zoom through", "Dissolve",
    "Wipe", "Rise up", "Iris", "Curtain", "Flip",
    "Blur blend", "Soft slide", "Lift", "Petal", "Glide",
    "Velvet", "Drift", "Spark", "Ribbon", "Hush",
  ],
  ["ds-fade", "ds-slide-left", "ds-slide-right", "ds-zoom-in", "ds-blur", "ds-wipe", "ds-wipe-up", "ds-iris", "ds-curtain", "ds-flip"],
  1.8,
);

const musicNames: [string, string][] = [
  ["Golden Vows", "Romantic"], ["Morning Mehendi", "Joyful"], ["First Dance", "Tender"],
  ["Rose Petals", "Romantic"], ["Kerala Monsoon", "Calm"], ["Starlit Reception", "Upbeat"],
  ["Promise", "Tender"], ["Haldi Sunshine", "Joyful"], ["Silk & Strings", "Classical"],
  ["Forever Yours", "Romantic"], ["Barakah", "Spiritual"], ["Lantern Night", "Calm"],
  ["Dholak Beat", "Festive"], ["Quiet Moments", "Calm"], ["Sangeet Night", "Festive"],
  ["Ever After", "Cinematic"], ["Two Hearts", "Tender"], ["Backwaters", "Calm"],
  ["Celebration", "Upbeat"], ["Endless Love", "Cinematic"],
];

export const musicPresets: MusicPreset[] = musicNames.map(([name, mood], index) => ({
  id: `music-${index + 1}`,
  name,
  mood,
  bpm: 68 + ((index * 7) % 60),
}));

export function findMotion(list: MotionPreset[], id: string): MotionPreset {
  return list.find((preset) => preset.id === id) ?? list[0]!;
}

export function findMusic(id: string): MusicPreset {
  return musicPresets.find((preset) => preset.id === id) ?? musicPresets[0]!;
}
