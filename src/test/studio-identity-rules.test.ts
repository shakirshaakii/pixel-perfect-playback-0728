import { describe, expect, it } from "vitest";

import { templates } from "@/lib/invitation/catalogue";
import { newInvitation } from "@/lib/invitation/model";
import { applyCollected, inviteStudio, missingIdentity, needsSavePrompt, profileUpdateAvailable, projectStudio, publishInvitationStudio } from "@/lib/studio-identity";
import { identityFromProfile, sampleProfile } from "@/lib/workspace-model";

const profile = sampleProfile();
const live = identityFromProfile(profile);

describe("My Studio Profile → projects", () => {
  it("a new project's drafts use the saved identity", () => {
    expect(projectStudio({ studio: live }, live).name).toBe("Lumen Studio");
  });
  it("'This project only' changes the project and returns no profile change", () => {
    const res = applyCollected("project", live, { name: "Lumen Weddings", instagram: "@lw", logoId: null }, undefined);
    expect(res.profilePatch).toBeNull();
    expect(res.studio.name).toBe("Lumen Weddings");
  });
  it("'Save to My Studio Profile' returns the profile change", () => {
    expect(applyCollected("profile", live, { name: "Lumen Weddings", instagram: "@lw", logoId: "m-logo" }, "x").profilePatch).toEqual({ name: "Lumen Weddings", instagram: "@lw", logoId: "m-logo" });
  });
  it("asks only when collected values differ from the profile", () => {
    expect(needsSavePrompt(profile, { name: profile.name, instagram: profile.instagram, logoId: profile.logoId })).toBe(false);
    expect(needsSavePrompt(profile, { name: "Other", instagram: profile.instagram, logoId: profile.logoId })).toBe(true);
  });
  it("drafts don't change silently; an update is offered instead", () => {
    const later = identityFromProfile({ ...profile, name: "Lumen Studio Kochi" });
    expect(projectStudio({ studio: live }, later).name).toBe("Lumen Studio");
    expect(profileUpdateAvailable({ studio: live }, later)).toBe(true);
    expect(profileUpdateAvailable({ studio: live }, live)).toBe(false);
  });
  it("a published invitation keeps its studio after a profile change", () => {
    const inv = publishInvitationStudio(newInvitation("p", templates[0]!, "i", 0), live);
    const later = identityFromProfile({ ...profile, name: "Renamed", instagram: "@new" });
    expect(inviteStudio(inv, later)).toEqual({ name: "Lumen Studio", instagram: "@lumen.studio", portfolio: "lumenstudio.in" });
    expect(inviteStudio({ ...inv, status: "draft" }, later).name).toBe("Renamed");
  });
  it("requests only missing fields the workflow needs", () => {
    expect(missingIdentity({ ...live, name: "" }, ["name"])).toEqual(["name"]);
    expect(missingIdentity(live, ["name"])).toEqual([]);
  });
});
