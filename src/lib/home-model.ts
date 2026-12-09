/** Pure rules for the Home dashboard: the "Recently worked on" list and its labels. */
import type { Invitation } from "@/lib/invitation/model";
import type { Project } from "@/lib/workspace-model";

export type RecentStatus = "Draft" | "Published" | "Archived";

export type RecentItem =
  | { kind: "Album"; id: string; project: Project; updatedAt: number; status: RecentStatus }
  | { kind: "Invitation"; id: string; project: Project; invitation: Invitation; updatedAt: number; status: RecentStatus };

export function albumStatus(project: Project): RecentStatus {
  if (project.status === "Archived") return "Archived";
  if (project.status === "Published") return "Published";
  return "Draft";
}

export function invitationStatus(invitation: Invitation, project: Project): RecentStatus {
  if (project.status === "Archived") return "Archived";
  return invitation.status === "published" ? "Published" : "Draft";
}

/**
 * Latest work across products, newest edit first. Every wedding is its album's home;
 * each invitation is its own row. Websites and live events join once they are stored.
 */
export function recentItems(projects: Project[], invitations: Invitation[], limit = 5): RecentItem[] {
  const byId = new Map(projects.map((p) => [p.id, p]));
  const items: RecentItem[] = projects.map((project) => ({ kind: "Album", id: project.id, project, updatedAt: project.updatedAt, status: albumStatus(project) }));
  for (const invitation of invitations) {
    const project = byId.get(invitation.projectId);
    if (!project) continue;
    items.push({ kind: "Invitation", id: invitation.id, project, invitation, updatedAt: invitation.updatedAt, status: invitationStatus(invitation, project) });
  }
  return items.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, limit);
}

/** "Wedding 14 Dec 2026" — the event date, always shown apart from the edited time. */
export function eventDateLabel(project: Pick<Project, "category" | "date">): string {
  const parsed = project.date ? new Date(`${project.date}T12:00:00`) : null;
  if (!parsed || Number.isNaN(parsed.getTime())) return `${project.category} · date to be set`;
  return `${project.category} ${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(parsed)}`;
}

/** "14 Dec 2026" for a date-only string; "" when there is none. */
export function formatEventDate(date: string): string {
  const parsed = date ? new Date(`${date}T12:00:00`) : null;
  if (!parsed || Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(parsed);
}

/** First word of the photographer's name for the greeting; "" when none is saved. */
export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? "";
}

/** "Good morning, Riya." — or "Good morning." when no name is saved. */
export function greetingLine(hello: string, fullName: string): string {
  const name = firstName(fullName);
  return name ? `${hello}, ${name}.` : `${hello}.`;
}

export const formatLabel = { website: "Website", card: "Card", video: "Video" } as const;

/** What the item is, in a word: "Album", or the invitation's format ("Website", "Card", "Video"). */
export function recentDetail(item: RecentItem): string {
  return item.kind === "Album" ? "Album" : formatLabel[item.invitation.format];
}

/**
 * Row names that can be told apart. Names shared by several rows get their detail
 * ("The Envelope · Riya & Karthik · Card"); rows still identical after that get a counter
 * from the second one on ("… · Card 2"). Unique names are left alone.
 */
export function distinctNames(items: { base: string; detail: string }[]): string[] {
  const baseCount = new Map<string, number>();
  for (const item of items) baseCount.set(item.base, (baseCount.get(item.base) ?? 0) + 1);
  const withDetail = items.map((item) => ((baseCount.get(item.base) ?? 0) > 1 ? `${item.base} · ${item.detail}` : item.base));
  const seen = new Map<string, number>();
  return withDetail.map((name) => {
    const n = (seen.get(name) ?? 0) + 1;
    seen.set(name, n);
    return n > 1 ? `${name} ${n}` : name;
  });
}
