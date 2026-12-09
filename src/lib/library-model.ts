/** Project Library: one summary row per piece of work, plus pure filter/sort/group/page rules. */
import { liveVersion } from "@/lib/experience-model";
import { albumStatus, distinctNames, formatLabel, invitationStatus, type RecentStatus } from "@/lib/home-model";
import type { Invitation } from "@/lib/invitation/model";
import { addDays, addMonths, startOfWeek, type Day } from "@/lib/business/dates";
import { coupleName, matchesQuery, projectSearchFields, type Project } from "@/lib/workspace-model";

export const libraryTypes = ["album", "invitation", "website", "live"] as const;
export type LibraryType = (typeof libraryTypes)[number];
export const typeLabel: Record<LibraryType, string> = { album: "Album", invitation: "Invitation", website: "Website", live: "Live Share" };

/** eventDate, createdAt and updatedAt are separate on purpose; never fall back from one to another. */
export type ProjectSummary = {
  id: string;
  type: LibraryType;
  projectId: string;
  title: string;
  coupleName: string;
  eventDate: string | null;
  createdAt: number;
  updatedAt: number;
  publishedAt: number | null;
  status: RecentStatus;
  thumbnail: string;
  venue: string | null;
  expiry: number | null;
  /** Single or multiple events, for albums with a gallery; null otherwise. */
  galleryType: "single" | "multiple" | null;
  /** Same fields the ⌘K search uses. */
  searchFields: string[];
  /** What tells look-alike rows apart: "Album", or the invitation format. */
  detail: string;
};

export function albumSummary(p: Project): ProjectSummary {
  const live = p.album ? liveVersion(p.album.experienceVersions) : undefined;
  const at = live ? Date.parse(live.at) : NaN;
  return {
    id: p.id, type: "album", projectId: p.id, title: coupleName(p), coupleName: coupleName(p),
    eventDate: p.date || null, createdAt: p.createdAt, updatedAt: p.updatedAt,
    publishedAt: Number.isFinite(at) ? at : null, status: albumStatus(p), thumbnail: p.cover,
    venue: p.details.venue.trim() || null, expiry: null,
    galleryType: p.album ? (p.album.eventMode === "Multiple events" ? "multiple" : "single") : null,
    searchFields: projectSearchFields(p), detail: "Album",
  };
}

export function invitationSummary(inv: Invitation, p: Project, title: string): ProjectSummary {
  return {
    id: inv.id, type: "invitation", projectId: p.id, title, coupleName: coupleName(p),
    eventDate: p.date || null, createdAt: inv.createdAt, updatedAt: inv.updatedAt, publishedAt: null,
    status: invitationStatus(inv, p), thumbnail: p.cover, venue: p.details.venue.trim() || null, expiry: null,
    galleryType: null, searchFields: [title, ...projectSearchFields(p)], detail: formatLabel[inv.format],
  };
}

/** The full name a row shows: invitations carry the couple after their title. */
export function summaryName(r: ProjectSummary): string {
  return r.type === "invitation" ? `${r.title} · ${r.coupleName}` : r.title;
}

/**
 * What to add after each row's name so look-alike rows in one list can be told apart
 * (same rule as Home: the detail, then a counter). Keyed by type-id; "" for unique names.
 */
export function nameSuffixes(rows: ProjectSummary[]): Map<string, string> {
  const full = rows.map(summaryName);
  const names = distinctNames(rows.map((r, i) => ({ base: full[i] ?? "", detail: r.detail })));
  return new Map(rows.map((r, i) => [`${r.type}-${r.id}`, (names[i] ?? "").slice((full[i] ?? "").length)]));
}

/** Websites and live events join here once they are stored. */
export function toSummaries(projects: Project[], invitations: Invitation[], titleOf: (inv: Invitation) => string): ProjectSummary[] {
  const byId = new Map(projects.map((p) => [p.id, p]));
  const rows = projects.map(albumSummary);
  for (const inv of invitations) {
    const p = byId.get(inv.projectId);
    if (p) rows.push(invitationSummary(inv, p, titleOf(inv)));
  }
  return rows;
}

export const librarySorts = ["edited", "event", "event-old", "created", "published", "az", "za"] as const;
export type LibrarySort = (typeof librarySorts)[number];
export const periods = ["today", "week", "month", "last-month", "year", "prev-year", "custom"] as const;
export type Period = (typeof periods)[number];
export type LibraryFilter = { q: string; type: string; status: string; year: string; period?: string; from?: string; to?: string; gallery?: string; expiry?: string; today?: Day };

/** Inclusive date-only range for a period, counted from today in the studio timezone. */
export function periodRange(period: string, today: Day, from = "", to = ""): { from: Day; to: Day } | null {
  const y = today.slice(0, 4);
  const month1 = `${today.slice(0, 7)}-01`;
  switch (period) {
    case "today": return { from: today, to: today };
    case "week": { const s = startOfWeek(today); return { from: s, to: addDays(s, 6) }; }
    case "month": return { from: month1, to: addDays(addMonths(month1, 1), -1) };
    case "last-month": { const s = addMonths(month1, -1); return { from: s, to: addDays(month1, -1) }; }
    case "year": return { from: `${y}-01-01`, to: `${y}-12-31` };
    case "prev-year": { const p = String(Number(y) - 1); return { from: `${p}-01-01`, to: `${p}-12-31` }; }
    case "custom": return from || to ? { from: from || "0000-01-01", to: to || "9999-12-31" } : null;
    default: return null;
  }
}

/** Archived work stays hidden unless the status filter asks for it. */
export function filterSummaries(rows: ProjectSummary[], f: LibraryFilter): ProjectSummary[] {
  const range = f.period && f.today ? periodRange(f.period, f.today, f.from, f.to) : null;
  return rows.filter((r) => {
    if (f.type && r.type !== f.type) return false;
    if (f.status ? r.status !== f.status : r.status === "Archived") return false;
    if (f.year && (r.eventDate ?? "").slice(0, 4) !== f.year) return false;
    if (range && (!r.eventDate || r.eventDate < range.from || r.eventDate > range.to)) return false;
    if (f.gallery && r.galleryType !== f.gallery) return false;
    if (f.expiry === "expired" && !(r.expiry !== null && f.today && r.expiry < Date.parse(f.today))) return false;
    if (f.expiry === "active" && !(r.expiry !== null && f.today && r.expiry >= Date.parse(f.today))) return false;
    return matchesQuery(f.q, [...r.searchFields, typeLabel[r.type]]);
  });
}

export function sortSummaries(rows: ProjectSummary[], sort: LibrarySort): ProjectSummary[] {
  const list = [...rows];
  // Work without an event date always goes last.
  const ev = (a: ProjectSummary, b: ProjectSummary, dir: 1 | -1) => (!a.eventDate ? (b.eventDate ? 1 : 0) : !b.eventDate ? -1 : dir * a.eventDate.localeCompare(b.eventDate));
  if (sort === "az") return list.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === "za") return list.sort((a, b) => b.title.localeCompare(a.title));
  if (sort === "created") return list.sort((a, b) => b.createdAt - a.createdAt);
  if (sort === "event") return list.sort((a, b) => ev(a, b, -1));
  if (sort === "event-old") return list.sort((a, b) => ev(a, b, 1));
  if (sort === "published") return list.sort((a, b) => (b.publishedAt ?? -1) - (a.publishedAt ?? -1));
  return list.sort((a, b) => b.updatedAt - a.updatedAt);
}

export const PAGE_SIZE = 24;

export function pageCount(total: number, size = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / size));
}

export function pageRows<T>(rows: T[], page: number, size = PAGE_SIZE): T[] {
  const p = Math.min(Math.max(1, Math.floor(page)), pageCount(rows.length, size));
  return rows.slice((p - 1) * size, p * size);
}

/** Group by the event's month ("December 2026"); no event date → "No event date". Order is kept. */
export function groupByMonth(rows: ProjectSummary[]): { label: string; rows: ProjectSummary[] }[] {
  const groups: { label: string; rows: ProjectSummary[] }[] = [];
  for (const r of rows) {
    const d = r.eventDate ? new Date(`${r.eventDate.slice(0, 7)}-01T12:00:00`) : null;
    const label = d && !Number.isNaN(d.getTime()) ? new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(d) : "No event date";
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.rows.push(r);
    else groups.push({ label, rows: [r] });
  }
  return groups;
}

export function eventYears(rows: ProjectSummary[]): string[] {
  return [...new Set(rows.map((r) => (r.eventDate ?? "").slice(0, 4)).filter(Boolean))].sort().reverse();
}
