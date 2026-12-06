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
