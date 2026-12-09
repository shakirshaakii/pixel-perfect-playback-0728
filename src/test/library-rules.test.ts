import { describe, expect, it } from "vitest";

import { filterSummaries, groupByMonth, nameSuffixes, pageCount, pageRows, sortSummaries, toSummaries, type ProjectSummary } from "@/lib/library-model";
import type { Invitation } from "@/lib/invitation/model";
import { newEventProject, sampleProjects } from "@/lib/workspace-model";

const NOW = 1_800_000_000_000;
const none = { q: "", type: "", status: "", year: "" };
const many = Array.from({ length: 200 }, (_, i) => newEventProject({ partner1: `A${i}`, partner2: `B${i}`, date: `20${20 + (i % 7)}-0${(i % 9) + 1}-10` }, `p${i}`, NOW + i));

describe("Project Library", () => {
  it("keeps event date, created and edited times as separate fields", () => {
    const p = { ...sampleProjects(NOW)[0]!, createdAt: 1, updatedAt: 2, date: "2026-12-14" };
    const [s] = toSummaries([p], [], () => "x");
    expect(s).toMatchObject({ eventDate: "2026-12-14", createdAt: 1, updatedAt: 2 });
    const [noDate] = toSummaries([{ ...p, date: "" }], [], () => "x");
    expect(noDate!.eventDate).toBeNull();
  });

  it("pages 200 projects 24 at a time, quickly", () => {
    const start = performance.now();
    const rows = sortSummaries(filterSummaries(toSummaries(many, [], () => ""), none), "edited");
    expect(rows.length).toBe(200);
    expect(pageCount(rows.length)).toBe(9);
    expect(pageRows(rows, 1).length).toBe(24);
    expect(pageRows(rows, 9).length).toBe(8);
    expect(pageRows(rows, 99)).toEqual(pageRows(rows, 9));
    expect(performance.now() - start).toBeLessThan(100);
  });

  it("the Albums page equals the library filtered to albums", () => {
    const all = toSummaries(many, [], () => "");
    expect(filterSummaries(all, { ...none, type: "album" })).toEqual(filterSummaries(all, none).filter((r) => r.type === "album"));
  });

  it("hides archived work unless asked, and groups by event month", () => {
    const rows: ProjectSummary[] = toSummaries(sampleProjects(NOW), [], () => "");
    expect(filterSummaries(rows, none).some((r) => r.status === "Archived")).toBe(false);
    expect(filterSummaries(rows, { ...none, status: "Archived" }).every((r) => r.status === "Archived")).toBe(true);
    const g = groupByMonth([{ ...rows[0]!, eventDate: "2026-12-14" }, { ...rows[0]!, eventDate: null }]);
    expect(g.map((x) => x.label)).toEqual(["December 2026", "No event date"]);
  });
});

describe("Project Library · look-alike names", () => {
  it("adds the format, then a counter, only to rows whose names match", () => {
    const projects = sampleProjects(NOW);
    const p = projects[0]!;
    const invs = [
      { id: "a", projectId: p.id, format: "website" },
      { id: "b", projectId: p.id, format: "card" },
      { id: "c", projectId: p.id, format: "card" },
    ] as unknown as Invitation[];
    const rows = toSummaries([p], invs, () => "The Envelope");
    const suffixes = nameSuffixes(rows);
    expect(rows.map((r) => suffixes.get(`${r.type}-${r.id}`))).toEqual(["", " · Website", " · Card", " · Card 2"]);
  });
});
