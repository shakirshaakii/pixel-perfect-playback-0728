import { describe, expect, it, vi } from "vitest";

// jsdom's Blob can't be streamed; the real ZIP is checked in the browser.
vi.mock("client-zip", () => ({ downloadZip: (files: unknown[]) => ({ blob: async () => new Blob([String(files.length)]) }) }));

import { filterSummaries, periodRange, sortSummaries, toSummaries } from "@/lib/library-model";
import { projectFiles, startsNewPart, zipPaths } from "@/lib/project-files";
import { buildZips } from "@/lib/zip-download";
import { matchesQuery, sampleProjects, searchWorkspace } from "@/lib/workspace-model";

const NOW = Date.UTC(2026, 11, 6);
const rows = () => toSummaries(sampleProjects(NOW), [], () => "");
const base = { q: "", type: "", status: "", year: "", today: "2026-12-06" };

describe("chronological filters", () => {
  it("computes date-only ranges from today in the studio timezone", () => {
    expect(periodRange("today", "2026-12-06")).toEqual({ from: "2026-12-06", to: "2026-12-06" });
    expect(periodRange("week", "2026-12-06")).toEqual({ from: "2026-11-30", to: "2026-12-06" });
    expect(periodRange("month", "2026-02-10")).toEqual({ from: "2026-02-01", to: "2026-02-28" });
    expect(periodRange("last-month", "2026-01-15")).toEqual({ from: "2025-12-01", to: "2025-12-31" });
    expect(periodRange("prev-year", "2026-12-06")).toEqual({ from: "2025-01-01", to: "2025-12-31" });
    expect(periodRange("custom", "2026-12-06", "2024-01-01", "2024-12-31")).toEqual({ from: "2024-01-01", to: "2024-12-31" });
  });
  it("previous year finds older demo weddings", () => {
    const hits = filterSummaries(rows(), { ...base, period: "prev-year" });
    expect(hits.map((r) => r.coupleName)).toEqual(["Riya & Karthik"]);
    expect(filterSummaries(rows(), { ...base, period: "custom", from: "2024-01-01", to: "2024-12-31" }).map((r) => r.coupleName)).toEqual(["Sara & Imran"]);
  });
  it("each sort changes the order", () => {
    const r = filterSummaries(rows(), base);
    expect(sortSummaries(r, "event")[0]?.eventDate).toBe("2026-12-20");
    expect(sortSummaries(r, "event-old")[0]?.eventDate).toBe("2024-02-10");
    expect(sortSummaries(r, "za").map((x) => x.title)).toEqual(sortSummaries(r, "az").map((x) => x.title).reverse());
  });
});

describe("search", () => {
  it("matches every word, in any field", () => {
    expect(matchesQuery("riya kumarakom", ["Riya & Karthik", "Kumarakom Lake Resort"])).toBe(true);
    expect(matchesQuery("riya kochi", ["Riya & Karthik", "Kumarakom Lake Resort"])).toBe(false);
  });
  it("palette and library find the same project by album name and venue", () => {
    const projects = sampleProjects(NOW);
    expect(searchWorkspace("Kumarakom", projects, []).some((h) => h.group === "Albums")).toBe(true);
    expect(filterSummaries(rows(), { ...base, q: "Kumarakom" }).map((r) => r.coupleName)).toEqual(["Riya & Karthik"]);
    expect(searchWorkspace("DSC_4100", projects, [], 6, [{ id: "x", name: "DSC_4100.jpg", projectId: "riya-karthik" }])[0]?.group).toBe("Files");
  });
});

describe("project downloads", () => {
  const riya = sampleProjects(NOW).find((p) => p.id === "riya-karthik");
  it("keeps event folders and numbers duplicate names", () => {
    const files = projectFiles(riya!, []);
    expect(files).toHaveLength(50);
    expect(new Set(files.map((f) => f.event))).toEqual(new Set(["Haldi", "Wedding", "Reception"]));
    const paths = zipPaths([{ id: "a", name: "x.jpg", url: "", event: "Nikah", size: 1, isSample: false }, { id: "b", name: "x.jpg", url: "", event: "Nikah", size: 1, isSample: false }]);
    expect([...paths.values()]).toEqual(["Nikah/x.jpg", "Nikah/x (2).jpg"]);
  });
  it("splits parts at the size limit", () => {
    expect(startsNewPart(0, 10, 5)).toBe(false);
    expect(startsNewPart(4, 2, 5)).toBe(true);
    expect(startsNewPart(3, 2, 5)).toBe(false);
  });
  it("reports failed files and saves the rest; splits into parts", async () => {
    const files = Array.from({ length: 4 }, (_, i) => ({ id: `f${i}`, name: `f${i}.jpg`, url: `u${i}`, event: "Wedding", size: 3, isSample: false }));
    const saved: string[] = [];
    const res = await buildZips(files, {
      read: async (url) => { if (url === "u2") throw new Error("x"); return new Blob(["abc"]); },
      save: (_b, name) => saved.push(name), name: (p) => `p${p}.zip`, onProgress: () => {}, signal: new AbortController().signal, partBytes: 6,
    });
    expect(res.failed.map((f) => f.id)).toEqual(["f2"]);
    expect(res.saved).toBe(3);
    expect(saved).toEqual(["p1.zip", "p2.zip"]);
  });
});
