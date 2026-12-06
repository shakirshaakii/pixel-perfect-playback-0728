import { describe, expect, it } from "vitest";

import { addDays, addMonths, formatDay, monthGrid, todayIn } from "@/lib/business/dates";
import {
  availableThisMonth,
  buildEntries,
  cancelEvent,
  changeStatus,
  dueReminders,
  entriesByDate,
  isAvailable,
  overlapsOn,
  resolveClient,
  restoreEvent,
  splitCouple,
  syncReminders,
  visibleEntries,
  type CalendarEntry,
  type Client,
  type ProjectEvent,
  type Viewer,
} from "@/lib/business/model";
import { formatMoney, parseMoney } from "@/lib/money";
import { sampleProjectEvents } from "@/lib/repos/demo/business";
import { newEventProject, sampleProjects, type Project } from "@/lib/workspace-model";

const owner: Viewer = { memberId: "m-owner", role: "owner", permissions: [] };
const rahul: Viewer = { memberId: "member-rahul", role: "member", permissions: [] };

function event(id: string, projectId: string, functionId: string, patch: Partial<ProjectEvent> = {}): ProjectEvent {
  return { id, studioId: "s1", projectId, functionId, status: "Booked", team: [], notes: "", createdAt: 0, updatedAt: 0, isSample: false, ...patch };
}

function project(id: string, fns: { id: string; name: string; date: string }[]): Project {
  const p = newEventProject({ partner1: "Riya", partner2: "Omar", date: fns[0]?.date ?? "2027-01-10" }, id, 0);
  return { ...p, details: { ...p.details, functions: fns.map((f) => ({ ...f, time: "", venue: "" })) } };
}

describe("booking entries", () => {
  it("a three-function wedding shows on three dates from one project", () => {
    const p = project("p1", [{ id: "a", name: "Mehendi", date: "2027-01-08" }, { id: "b", name: "Nikah", date: "2027-01-10" }, { id: "c", name: "Reception", date: "2027-01-11" }]);
    const entries = buildEntries([event("e1", "p1", "a"), event("e2", "p1", "b"), event("e3", "p1", "c")], [p]);
    expect(entries.map((e) => e.date)).toEqual(["2027-01-08", "2027-01-10", "2027-01-11"]);
    expect(new Set(entries.map((e) => e.projectId))).toEqual(new Set(["p1"]));
  });

  it("the sample wedding's bookings join to its three functions", () => {
    const entries = buildEntries(sampleProjectEvents(0), sampleProjects(0));
    expect(entries).toHaveLength(3);
    expect(entries.map((e) => e.type)).toEqual(["Mehendi", "Nikah", "Reception"]);
  });

  it("moving a function's date moves the entry (one source of truth)", () => {
    const p = project("p1", [{ id: "a", name: "Wedding", date: "2027-02-01" }]);
    const moved = { ...p, details: { ...p.details, functions: p.details.functions.map((f) => ({ ...f, date: "2027-02-05" })) } };
    expect(buildEntries([event("e1", "p1", "a")], [moved])[0]?.date).toBe("2027-02-05");
  });

  it("cancel hides the entry by default and restore returns its previous status", () => {
    const tentative = event("e1", "p1", "a", { status: "Tentative" });
    const cancelled = cancelEvent(tentative, 1);
    expect(cancelled.status).toBe("Cancelled");
    const p = project("p1", [{ id: "a", name: "Wedding", date: "2027-02-01" }]);
    const entries = buildEntries([cancelled], [p]);
    expect(visibleEntries(entries, owner, { showCancelled: false })).toHaveLength(0);
    expect(visibleEntries(entries, owner, { showCancelled: true })).toHaveLength(1);
    expect(restoreEvent(cancelled, 2).status).toBe("Tentative");
  });

  it("an enquiry changes status only when asked", () => {
    const enquiry = event("e1", "p1", "a", { status: "Enquiry" });
    expect(changeStatus(enquiry, "Enquiry", 1).status).toBe("Enquiry");
    expect(changeStatus(enquiry, "Tentative", 1).status).toBe("Tentative");
  });
});

describe("overlaps and availability", () => {
  const p = project("p1", [{ id: "a", name: "Nikah", date: "2027-03-10" }, { id: "b", name: "Reception", date: "2027-03-10" }]);
  const entries = buildEntries([event("e1", "p1", "a"), event("e2", "p1", "b")], [p]);

  it("warns about other live entries on the same date", () => {
    expect(overlapsOn(entries, "2027-03-10", ["e1"]).map((e) => e.id)).toEqual(["e2"]);
    expect(overlapsOn(entries, "2027-03-11")).toHaveLength(0);
  });

  it("a date with no live entries is available", () => {
    expect(isAvailable(entries, "2027-03-10")).toBe(false);
    expect(isAvailable(entries, "2027-03-09")).toBe(true);
    const free = availableThisMonth(entries, "2027-03-08");
    expect(free).not.toContain("2027-03-10");
    expect(free[0]).toBe("2027-03-08");
    expect(free.at(-1)).toBe("2027-03-31");
  });
});

describe("dates never shift with timezone", () => {
  it("date-only maths and formatting stay on the same day", () => {
    expect(addDays("2027-03-31", 1)).toBe("2027-04-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(formatDay("2027-01-01", { day: "numeric", month: "short", year: "numeric" })).toBe("1 Jan 2027");
    expect(monthGrid("2026-12-15")[0]).toBe("2026-11-30");
  });

  it("today follows the studio timezone, not the viewer's", () => {
    const instant = Date.UTC(2026, 11, 6, 20, 0); // 20:00 UTC = 01:30 next day in India
    expect(todayIn("Asia/Kolkata", instant)).toBe("2026-12-07");
    expect(todayIn("Europe/London", instant)).toBe("2026-12-06");
  });
});

describe("clients are linked, never duplicated", () => {
  const clients: Client[] = [{ id: "c1", studioId: "s1", name: "Aisha & Fahad", phone: "+91 98470 55501", createdAt: 0, updatedAt: 0, isSample: false }];
  it("the same phone in another format finds the existing client", () => {
    expect(resolveClient(clients, { phone: "098470-55501" })?.id).toBe("c1");
  });
  it("a picked client is used as-is", () => {
    expect(resolveClient(clients, { clientId: "c1", phone: "" })?.id).toBe("c1");
  });
  it("a new phone creates nothing until saved", () => {
    expect(resolveClient(clients, { phone: "9000000000" })).toBeUndefined();
  });
  it("splits a couple name into partners", () => {
    expect(splitCouple("Riya & Omar")).toEqual(["Riya", "Omar"]);
    expect(splitCouple("Riya and Omar")).toEqual(["Riya", "Omar"]);
  });
});

describe("roles", () => {
  const p = project("p1", [{ id: "a", name: "Mehendi", date: "2027-01-08" }, { id: "b", name: "Nikah", date: "2027-01-10" }]);
  const entries = buildEntries([event("e1", "p1", "a", { team: ["member-rahul"] }), event("e2", "p1", "b", { team: ["m-owner"] })], [p]);
  it("a restricted member sees only assigned entries", () => {
    expect(visibleEntries(entries, rahul, { showCancelled: true }).map((e) => e.id)).toEqual(["e1"]);
  });
  it("owner sees everything", () => {
    expect(visibleEntries(entries, owner, { showCancelled: true })).toHaveLength(2);
  });
});

describe("reminders", () => {
  const p = project("p1", [{ id: "a", name: "Wedding", date: "2027-01-10" }]);
  const entries = buildEntries([event("e1", "p1", "a")], [p]);
  const make = () => ({ id: "r1", studioId: "s1" });

  it("creates one shoot reminder per entry and never twice", () => {
    const first = syncReminders([], entries, make);
    expect(first).toHaveLength(1);
    expect(first[0]?.dedupeKey).toBe("shoot:e1");
    expect(first[0]?.remindOn).toBe("2027-01-09");
    expect(syncReminders(first, entries, make)).toHaveLength(0);
  });

  it("rescheduling updates the same reminder", () => {
    const first = syncReminders([], entries, make);
    const moved: CalendarEntry[] = entries.map((e) => ({ ...e, date: "2027-01-20" }));
    const next = syncReminders(first, moved, make);
    expect(next).toHaveLength(1);
    expect(next[0]?.id).toBe("r1");
    expect(next[0]?.dueDate).toBe("2027-01-20");
  });

  it("is due from the day before until the shoot, unless dismissed or cancelled", () => {
    const rem = syncReminders([], entries, make);
    expect(dueReminders(rem, entries, "2027-01-08")).toHaveLength(0);
    expect(dueReminders(rem, entries, "2027-01-09")).toHaveLength(1);
    expect(dueReminders(rem, entries, "2027-01-11")).toHaveLength(0);
    expect(dueReminders(rem.map((r) => ({ ...r, dismissedAt: 1 })), entries, "2027-01-09")).toHaveLength(0);
    expect(dueReminders(rem, entries.map((e) => ({ ...e, status: "Cancelled" as const })), "2027-01-09")).toHaveLength(0);
  });
});

describe("money in minor units", () => {
  it("reads typed amounts into paise, rounding half away from zero once", () => {
    expect(parseMoney("1,50,000")).toBe(15_000_000);
    expect(parseMoney("₹ 2500.505")).toBe(250_051);
    expect(parseMoney("2.675")).toBe(268);
    expect(parseMoney("")).toBeNull();
    expect(Number.isNaN(parseMoney("12a.3.4"))).toBe(true);
  });
  it("formats with en-IN grouping", () => {
    expect(formatMoney(15_000_000, "INR")).toBe("₹1,50,000");
    expect(formatMoney(250_051, "INR")).toBe("₹2,500.51");
  });
});

describe("speed", () => {
  it("groups 100 entries in a month quickly", () => {
    const fns = Array.from({ length: 100 }, (_, i) => ({ id: `f${i}`, name: "Wedding", date: addDays("2027-05-01", i % 31) }));
    const p = project("big", fns);
    const events = fns.map((f, i) => event(`e${i}`, "big", f.id));
    const start = performance.now();
    const grouped = entriesByDate(visibleEntries(buildEntries(events, [p]), owner, { showCancelled: false }));
    expect(performance.now() - start).toBeLessThan(50);
    expect([...grouped.values()].reduce((n, l) => n + l.length, 0)).toBe(100);
  });
});
