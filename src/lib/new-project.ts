/** Pure rules for the shared "New album / invitation / live share" page. */
export type NewProjectKind = "album" | "invitation" | "liveShare";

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

export function hasTyped(input: { partner1: string; partner2: string; date: string; dateUndecided: boolean }): boolean {
  return !!(input.partner1.trim() || input.partner2.trim() || input.date || input.dateUndecided);
}
