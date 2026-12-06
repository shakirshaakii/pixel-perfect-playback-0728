/**
 * My Studio Profile → projects. The profile prefills each new project once (a snapshot on
 * project.studio); drafts change only through an explicit "Apply updated studio profile";
 * published versions keep their own snapshot. Pure rules only.
 */
import type { StudioIdentity } from "@/lib/album-model";
import type { Invitation } from "@/lib/invitation/model";
import { initialsOf, type Project, type StudioProfile } from "@/lib/workspace-model";

export type InviteStudio = { name: string; instagram: string; portfolio: string };
export type IdentityField = "name" | "instagram" | "logo";
/** What a workflow collected about the studio. */
export type CollectedIdentity = { name: string; instagram: string; logoId: string | null };

/** The identity a project's drafts use: its own snapshot, or the live profile for older projects without one. */
export function projectStudio(project: Pick<Project, "studio">, live: StudioIdentity): StudioIdentity {
  return project.studio ?? live;
}

const same = (a: StudioIdentity, b: StudioIdentity) =>
  a.name === b.name && a.instagram === b.instagram && (a.logoUrl ?? "") === (b.logoUrl ?? "") && a.website === b.website && a.phone === b.phone && a.email === b.email;

/** True when the saved profile has moved on from what this project's drafts show. */
export function profileUpdateAvailable(project: Pick<Project, "studio">, live: StudioIdentity): boolean {
  return Boolean(project.studio) && !same(project.studio as StudioIdentity, live);
}

/** Only the fields this workflow needs and doesn't have yet. */
export function missingIdentity(identity: StudioIdentity, needs: IdentityField[]): IdentityField[] {
  return needs.filter((f) => (f === "name" ? !identity.name.trim() || identity.name === "Your studio" : f === "instagram" ? !identity.instagram.trim() : !identity.logoUrl));
}

/** Did the workflow collect something different from the saved profile? Then ask before saving. */
export function needsSavePrompt(profile: Pick<StudioProfile, "name" | "instagram" | "logoId">, collected: CollectedIdentity): boolean {
  return profile.name !== collected.name || profile.instagram !== collected.instagram || profile.logoId !== collected.logoId;
}

/**
 * The two SavePrompt answers. "profile" saves to My Studio Profile and to this project;
 * "project" changes only this project and returns no profile patch.
 */
export function applyCollected(
  choice: "profile" | "project",
  current: StudioIdentity,
  collected: CollectedIdentity,
  logoUrl: string | undefined,
): { profilePatch: Partial<StudioProfile> | null; studio: StudioIdentity } {
  const studio: StudioIdentity = { ...current, name: collected.name.trim() || current.name, initials: initialsOf(collected.name.trim() || current.name), instagram: collected.instagram.trim() };
  if (logoUrl) studio.logoUrl = logoUrl;
  else delete studio.logoUrl;
  return { profilePatch: choice === "profile" ? { name: collected.name.trim(), instagram: collected.instagram.trim(), logoId: collected.logoId } : null, studio };
}

/** Published invitations show their own snapshot; drafts show the project's studio. */
export function inviteStudio(inv: Pick<Invitation, "status" | "studio">, project: StudioIdentity): InviteStudio {
  if (inv.status === "published" && inv.studio) return inv.studio;
  return { name: project.name || "Your studio", instagram: project.instagram, portfolio: project.website };
}

/** Freezes the studio into an invitation at publish time. */
export function publishInvitationStudio(inv: Invitation, project: StudioIdentity): Invitation {
  return { ...inv, status: "published", studio: inviteStudio({ status: "draft" }, project) };
}
