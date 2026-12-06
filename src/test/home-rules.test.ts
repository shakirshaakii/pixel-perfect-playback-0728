import { describe, expect, it } from "vitest";

import { eventDateLabel, recentItems } from "@/lib/home-model";
import type { Invitation } from "@/lib/invitation/model";
import { sampleProjects, type Project } from "@/lib/workspace-model";

const NOW = 1_800_000_000_000;

function invite(project: Project, id: string, updatedAt: number, status: "draft" | "published" = "draft"): Invitation {
  return { id, projectId: project.id, format: "card", templateId: "x", label: "", status, design: {} as Invitation["design"], wording: {}, hidden: [], order: [], photos: {}, language: "English", publishedVersionId: null, createdAt: updatedAt, updatedAt };
}

describe("Home · Recently worked on", () => {
  it("shows at most 5 items across albums and invitations, newest edit first", () => {
    const projects = sampleProjects(NOW);
    const first = projects[0]!;
    const items = recentItems(projects, [invite(first, "i1", NOW + 10, "published"), invite(first, "i2", NOW + 5)]);
    expect(items.length).toBeLessThanOrEqual(5);
    expect(items[0]).toMatchObject({ kind: "Invitation", id: "i1", status: "Published" });
    expect(items[1]).toMatchObject({ kind: "Invitation", id: "i2", status: "Draft" });
    for (let i = 1; i < items.length; i += 1) expect(items[i - 1]!.updatedAt).toBeGreaterThanOrEqual(items[i]!.updatedAt);
  });

  it("only uses Draft, Published or Archived and skips invitations whose wedding is gone", () => {
    const projects = sampleProjects(NOW);
    const archived = { ...projects[0]!, status: "Archived" as const, updatedAt: NOW + 99 };
    const orphan = invite({ ...projects[0]!, id: "gone" }, "orphan", NOW + 100);
    const items = recentItems([archived, ...projects.slice(1)], [orphan]);
    expect(items.some((i) => i.id === "orphan")).toBe(false);
    expect(items[0]).toMatchObject({ id: archived.id, status: "Archived" });
    expect(items.every((i) => ["Draft", "Published", "Archived"].includes(i.status))).toBe(true);
  });

  it("labels the event date separately, e.g. Wedding 14 Dec 2026", () => {
    expect(eventDateLabel({ category: "Wedding", date: "2026-12-14" })).toBe("Wedding 14 Dec 2026");
    expect(eventDateLabel({ category: "Reception", date: "" })).toBe("Reception · date to be set");
  });
});
