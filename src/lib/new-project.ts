/** Pure rules for the shared "New album / invitation / live share" page. */
export type NewProjectKind = "album" | "invitation" | "liveShare";

export const COVER_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const COVER_MAX_BYTES = 10 * 1024 * 1024;

/** Trim and capitalise the first letter of a name. */
export function tidyName(name: string): string {
  const t = name.trim();
  return t ? t.charAt(0).toLocaleUpperCase() + t.slice(1) : "";
}

export function projectTitle(p1: string, p2: string): string {
  return [tidyName(p1), tidyName(p2)].filter(Boolean).join(" & ");
}

export function canCreate(input: { partner1: string; partner2: string; date: string; dateUndecided: boolean }): boolean {
  return !!input.partner1.trim() && !!input.partner2.trim() && (input.dateUndecided || !!input.date);
}

export function coverError(file: { type: string; size: number }): string | null {
  if (!(COVER_TYPES as readonly string[]).includes(file.type)) return "Please choose a JPG, PNG or WebP photo.";
  if (file.size > COVER_MAX_BYTES) return "That photo is over 10 MB. Please choose a smaller one.";
  return null;
}

export function hasTyped(input: { partner1: string; partner2: string; date: string; dateUndecided: boolean; hasCover: boolean }): boolean {
  return !!(input.partner1.trim() || input.partner2.trim() || input.date || input.dateUndecided || input.hasCover);
}

export function formatBytes(n: number): string {
  return n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}
