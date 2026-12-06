/** Project Library: one summary row per piece of work, plus pure filter/sort/group/page rules. */
import { liveVersion } from "@/lib/experience-model";
import { albumStatus, invitationStatus, type RecentStatus } from "@/lib/home-model";
import type { Invitation } from "@/lib/invitation/model";
import { coupleName, type Project } from "@/lib/workspace-model";

export const libraryTypes = ["album", "invitation", "website", "live"] as const;
export type LibraryType = (typeof libraryTypes)[number];
export const typeLabel: Record<LibraryType, string> = { album: "Album", invitation: "Invitation", website: "Website", live: "Live Event" };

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
};

export function albumSummary(p: Project): ProjectSummary {
  const live = p.album ? liveVersion(p.album.experienceVersions) : undefined;
  const at = live ? Date.parse(live.at) : NaN;
  return {
    id: p.id, type: "album", projectId: p.id, title: coupleName(p), coupleName: coupleName(p),
    eventDate: p.date || null, createdAt: p.createdAt, updatedAt: p.updatedAt,
    publishedAt: Number.isFinite(at) ? at : null, status: albumStatus(p), thumbnail: p.cover,
    venue: p.details.venue.trim() || null, expiry: null,
  };
}

export function invitationSummary(inv: Invitation, p: Project, title: string): ProjectSummary {
  return {
    id: inv.id, type: "invitation", projectId: p.id, title, coupleName: coupleName(p),
    eventDate: p.date || null, createdAt: inv.createdAt, updatedAt: inv.updatedAt, publishedAt: null,
    status: invitationStatus(inv, p), thumbnail: p.cover, venue: p.details.venue.trim() || null, expiry: null,
  };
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

export type LibrarySort = "edited" | "created" | "event" | "az";
export type LibraryFilter = { q: string; type: string; status: string; year: string };

/** Archived work stays hidden unless the status filter asks for it. */
export function filterSummaries(rows: ProjectSummary[], f: LibraryFilter): ProjectSummary[] {
  const q = f.q.trim().toLocaleLowerCase();
  return rows.filter((r) => {
    if (f.type && r.type !== f.type) return false;
    if (f.status ? r.status !== f.status : r.status === "Archived") return false;
    if (f.year && (r.eventDate ?? "").slice(0, 4) !== f.year) return false;
    return !q || [r.title, r.coupleName, r.venue ?? "", typeLabel[r.type]].join(" ").toLocaleLowerCase().includes(q);
  });
}

export function sortSummaries(rows: ProjectSummary[], sort: LibrarySort): ProjectSummary[] {
  const list = [...rows];
  if (sort === "az") return list.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === "created") return list.sort((a, b) => b.createdAt - a.createdAt);
  // Newest event first; work without an event date goes last.
  if (sort === "event") return list.sort((a, b) => (b.eventDate ?? "").localeCompare(a.eventDate ?? ""));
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
