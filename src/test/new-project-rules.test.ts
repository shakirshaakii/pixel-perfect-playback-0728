import { describe, expect, it } from "vitest";
import { canCreate, projectTitle } from "@/lib/new-project";

describe("new project page rules", () => {
  it("title is trimmed, capitalised names joined with &", () => {
    expect(projectTitle("  shahna ", "shihab")).toBe("Shahna & Shihab");
  });
  it("needs both names and a date or 'not decided'", () => {
    const base = { partner1: "A", partner2: "B", date: "", dateUndecided: false };
    expect(canCreate(base)).toBe(false);
    expect(canCreate({ ...base, dateUndecided: true })).toBe(true);
    expect(canCreate({ ...base, date: "2026-12-11" })).toBe(true);
    expect(canCreate({ ...base, partner2: "  ", date: "2026-12-11" })).toBe(false);
  });
});
