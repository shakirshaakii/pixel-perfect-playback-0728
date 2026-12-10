import { describe, expect, it } from "vitest";

import { agenda, attentionItems, todayParts, clientRows, initials, overviewStrip, upcomingShoots, defaultBusinessSettings, dueFollowUps, findDuplicates, followUpDay, isGstin, overviewFigures, setStage, type Enquiry, type FollowUp } from "@/lib/business/crm";
import { financialYear, formatDate, formatINR, normalizePhoneE164, timeAgo, whatsappLink } from "@/lib/business/format";
import type { CalendarEntry, Client } from "@/lib/business/model";
import { balanceDue, computeTotals, receivedFrom } from "@/lib/business/totals";

describe("formatINR (Indian grouping, paise)", () => {
  it("groups lakhs and drops .00", () => {
    expect(formatINR(12_500_000)).toBe("₹1,25,000");
    expect(formatINR(0)).toBe("₹0");
  });
  it("keeps paise when not whole rupees", () => {
    expect(formatINR(125_050)).toBe("₹1,250.50");
  });
});

describe("formatDate", () => {
  it("shows 09 Dec 2026", () => expect(formatDate("2026-12-09")).toBe("09 Dec 2026"));
  it("returns empty for no date", () => expect(formatDate("")).toBe(""));
});

describe("phone numbers", () => {
  it("defaults to +91 for a 10-digit mobile", () => expect(normalizePhoneE164("98950 12345")).toEqual({ ok: true, e164: "+919895012345" }));
  it("accepts 0 and 91 prefixes", () => {
    expect(normalizePhoneE164("09895012345")).toEqual({ ok: true, e164: "+919895012345" });
    expect(normalizePhoneE164("+91 98950-12345")).toEqual({ ok: true, e164: "+919895012345" });
  });
  it("rejects Indian numbers not starting 6-9 or of the wrong length", () => {
    expect(normalizePhoneE164("5895012345").ok).toBe(false);
    expect(normalizePhoneE164("989501234").ok).toBe(false);
  });
  it("keeps other countries written with a code", () => expect(normalizePhoneE164("+971 50 123 4567")).toEqual({ ok: true, e164: "+971501234567" }));
  it("builds a click-to-chat link", () => expect(whatsappLink("+919895012345", "Hi Priya")).toBe("https://wa.me/919895012345?text=Hi%20Priya"));
});

describe("financial year", () => {
  it("runs April to March by default", () => {
    expect(financialYear("2026-12-09")).toEqual({ label: "2026-27", start: "2026-04-01", end: "2027-03-31" });
    expect(financialYear("2027-02-10")).toEqual({ label: "2026-27", start: "2026-04-01", end: "2027-03-31" });
  });
  it("can start in January", () => expect(financialYear("2026-12-09", 1)).toEqual({ label: "2026", start: "2026-01-01", end: "2026-12-31" }));
});

describe("money totals", () => {
  it("multiplies items by quantity", () => {
    expect(computeTotals([{ unitPaise: 15_000_000, quantity: 1 }, { unitPaise: 2_500_000, quantity: 2 }]).total).toBe(20_000_000);
  });
  it("applies a flat discount, never below zero", () => {
    expect(computeTotals([{ unitPaise: 100_000, quantity: 1 }], { type: "flat", paise: 20_000 }).total).toBe(80_000);
    expect(computeTotals([{ unitPaise: 100_000, quantity: 1 }], { type: "flat", paise: 500_000 }).total).toBe(0);
  });
  it("rounds a percent discount to the nearest paisa", () => {
    // 10% of ₹333.33 = 3,333.3 paise → 3,333
    const t = computeTotals([{ unitPaise: 33_333, quantity: 1 }], { type: "percent", percent: 10 });
    expect(t.discount).toBe(3_333);
    expect(t.total).toBe(30_000);
  });
  it("adds tax after the discount only when a rate is set", () => {
    const items = [{ unitPaise: 100_000, quantity: 1 }];
    expect(computeTotals(items, { type: "percent", percent: 10 }, 1800)).toEqual({ subtotal: 100_000, discount: 10_000, taxable: 90_000, tax: 16_200, total: 106_200 });
    expect(computeTotals(items, null, null).tax).toBe(0);
  });
  it("rounds tax half away from zero", () => {
    // 5% of 1,010 paise = 50.5 → 51
    expect(computeTotals([{ unitPaise: 1_010, quantity: 1 }], null, 500).tax).toBe(51);
  });
  it("derives balances from payments, ignoring voided ones and subtracting refunds", () => {
    const payments = [{ amountPaise: 5_000_000, type: "payment" as const }, { amountPaise: 1_000_000, type: "payment" as const, voidedAt: 1 }, { amountPaise: 500_000, type: "refund" as const }];
    expect(receivedFrom(payments)).toBe(4_500_000);
    expect(balanceDue(20_000_000, payments)).toBe(15_500_000);
  });
});

const client = (id: string, name: string, extra: Partial<Client> = {}): Client => ({ id, studioId: "s", name, phone: "", createdAt: 0, updatedAt: 0, isSample: false, ...extra });
const enquiry = (id: string, clientId: string, extra: Partial<Enquiry> = {}): Enquiry => ({ id, studioId: "s", clientId, stage: "New Enquiry", source: "Instagram", eventType: "Wedding", eventDates: [], venue: "", city: "", services: [], budgetPaise: null, assignedTo: null, notConvertedReason: "", notes: "", createdAt: 0, updatedAt: 0, isSample: false, ...extra });
const fu = (id: string, enquiryId: string, clientId: string, dueOn: string, extra: Partial<FollowUp> = {}): FollowUp => ({ id, studioId: "s", enquiryId, clientId, dueOn, type: "call", note: "", doneAt: null, doneNote: "", createdAt: 0, isSample: false, ...extra });

describe("duplicate safety", () => {
  const clients = [client("c1", "Priya", { partnerName: "Arjun", phoneE164: "+919895012345", email: "priya@example.com" }), client("c2", "Meera & Rohan")];
  const enquiries = [enquiry("e2", "c2", { eventDates: ["2027-02-14"] })];
  it("matches the same phone however it was typed", () => {
    const p = normalizePhoneE164("098950 12345");
    expect(p.ok && findDuplicates(clients, enquiries, { name: "Someone", phoneE164: p.e164 })[0]?.client.id).toBe("c1");
  });
  it("matches email case-insensitively", () => expect(findDuplicates(clients, enquiries, { name: "X", email: "PRIYA@example.com " })[0]?.reason).toBe("email"));
  it("matches the same couple on the same date, in any order", () => expect(findDuplicates(clients, enquiries, { name: "Rohan and Meera", eventDate: "2027-02-14" })[0]?.client.id).toBe("c2"));
  it("doesn't match the same names on a different date", () => expect(findDuplicates(clients, enquiries, { name: "Meera & Rohan", eventDate: "2027-03-01" })).toEqual([]));
});

describe("stages and follow-ups", () => {
  it("records the first reply and the not-converted reason", () => {
    const next = setStage(enquiry("e", "c"), "Not Converted", 99, " Budget ");
    expect(next.notConvertedReason).toBe("Budget");
    expect(next.contactedAt).toBe(99);
  });
  it("follow-up presets", () => {
    expect(followUpDay("today", "2026-12-09")).toBe("2026-12-09");
    expect(followUpDay("tomorrow", "2026-12-09")).toBe("2026-12-10");
    expect(followUpDay("3days", "2026-12-30")).toBe("2027-01-02");
  });
  it("due = today or overdue and not done", () => {
    const list = [fu("a", "e", "c", "2026-12-08"), fu("b", "e", "c", "2026-12-09"), fu("c", "e", "c", "2026-12-10"), fu("d", "e", "c", "2026-12-01", { doneAt: 5 })];
    expect(dueFollowUps(list, "2026-12-09").map((f) => f.id)).toEqual(["a", "b"]);
  });
});

describe("overview figures match their lists", () => {
  const today = "2026-12-09";
  const clients = [client("c1", "A"), client("c2", "B"), client("c3", "C")];
  const enquiries = [enquiry("e1", "c1"), enquiry("e2", "c2", { stage: "Discussion" }), enquiry("e3", "c3", { stage: "Booked" })];
  const followUps = [fu("f1", "e2", "c2", "2026-12-08"), fu("f2", "e2", "c2", "2026-12-09"), fu("f3", "e3", "c3", "2026-12-09")];
  const figures = overviewFigures(enquiries, followUps, [], today);
  it("New enquiries = rows in the New Enquiry filter", () => {
    expect(figures.newEnquiries).toBe(clientRows(clients, enquiries, followUps, { segment: "open", q: "", stage: "New Enquiry" }).length);
  });
  it("Follow-ups due = rows in the Follow-ups due list, whatever the stage", () => {
    expect(figures.followUpsDue).toBe(2);
    expect(clientRows(clients, enquiries, followUps, { segment: "open", q: "", dueBy: today }).length).toBe(2);
  });
});

describe("client list", () => {
  const clients = [client("c1", "Priya & Arjun", { phoneE164: "+919895012345", createdAt: 1 }), client("c2", "Meera", { createdAt: 2 })];
  const enquiries = [enquiry("e1", "c1", { createdAt: 1 }), enquiry("e1b", "c1", { stage: "Booked", createdAt: 3 }), enquiry("e2", "c2", { stage: "Archived", createdAt: 2 })];
  it("lists a returning client once in All, with the latest enquiry", () => {
    const rows = clientRows(clients, enquiries, [], { segment: "all", q: "" });
    expect(rows.filter((r) => r.client.id === "c1")).toHaveLength(1);
    expect(rows.find((r) => r.client.id === "c1")?.enquiry?.id).toBe("e1b");
  });
  it("searches by phone digits", () => expect(clientRows(clients, enquiries, [], { segment: "all", q: "98950" }).map((r) => r.client.id)).toEqual(["c1"]));
  it("separates open, booked and archived", () => {
    expect(clientRows(clients, enquiries, [], { segment: "open", q: "" }).map((r) => r.key)).toEqual(["e1"]);
    expect(clientRows(clients, enquiries, [], { segment: "booked", q: "" }).map((r) => r.client.id)).toEqual(["c1"]);
    expect(clientRows(clients, enquiries, [], { segment: "archived", q: "" }).map((r) => r.key)).toEqual(["e2"]);
  });
});

describe("needs attention and agenda", () => {
  const today = "2026-12-09";
  const now = Date.UTC(2026, 11, 9, 12);
  const clients = [client("c1", "Priya"), client("c2", "Meera")];
  const entry = (id: string, date: string, team: string[]): CalendarEntry => ({ id, projectId: "p", functionId: "f", couple: "Aisha & Fahad", type: "Nikah", date, time: "", venue: "", status: "Booked", team, notes: "", isSample: false });
  it("lists due follow-ups first, then unanswered enquiries past the threshold, then shoots with no team", () => {
    const items = attentionItems({
      clients,
      enquiries: [enquiry("old", "c1", { createdAt: now - 30 * 3_600_000 }), enquiry("fresh", "c2", { createdAt: now - 2 * 3_600_000 })],
      followUps: [fu("f", "x", "c2", "2026-12-08")],
      entries: [entry("s1", "2026-12-12", []), entry("s2", "2026-12-12", ["m"]), entry("s3", "2026-12-30", [])],
      today, now, settings: defaultBusinessSettings,
    });
    expect(items.map((i) => i.id)).toEqual(["fu:f", "un:old", "nt:s1"]);
  });
  it("agenda covers 14 days from today", () => {
    const items = agenda([entry("a", "2026-12-09", []), entry("b", "2026-12-22", []), entry("c", "2026-12-23", [])], [fu("f", "e", "c1", "2026-12-10")], clients, today);
    expect(items.map((i) => i.id)).toEqual(["s:a", "f:f", "s:b"]);
  });
});

describe("Overview strip (Minimal Luxury brief)", () => {
  const today = "2026-12-09";
  const now = Date.UTC(2026, 11, 9, 12);
  const clients = [client("c1", "A"), client("c2", "B"), client("c3", "C"), client("c4", "D")];
  const enquiries = [
    enquiry("e1", "c1", { createdAt: now - 2 * 86_400_000 }),
    enquiry("e2", "c2", { stage: "Negotiation", createdAt: now - 20 * 86_400_000 }),
    enquiry("e3", "c3", { stage: "Booked", createdAt: now - 1 * 86_400_000 }),
    enquiry("e4", "c4", { stage: "Not Converted", createdAt: now - 3 * 86_400_000 }),
  ];
  const entry = (id: string, date: string, status: CalendarEntry["status"], time = ""): CalendarEntry => ({ id, projectId: "p", functionId: "f", couple: "Aisha & Fahad", type: "Nikah", date, time, venue: "", status, team: [], notes: "", isSample: false });
  const entries = [entry("a", "2026-12-09", "Booked"), entry("b", "2026-12-15", "Tentative"), entry("c", "2026-12-16", "Booked"), entry("d", "2026-12-10", "Cancelled"), entry("e", "2026-12-08", "Booked"), entry("f", "2026-12-11", "Enquiry")];
  const strip = overviewStrip(enquiries, entries, today, now);
  it("Enquiries = rows in the Clients Open list", () => {
    expect(strip.openEnquiries).toBe(2);
    expect(strip.openEnquiries).toBe(clientRows(clients, enquiries, [], { segment: "open", q: "" }).length);
  });
  it("new this week counts only open enquiries from the last 7 days", () => expect(strip.newThisWeek).toBe(1));
  it("Shoots = booked or tentative from today through the next 6 days", () => expect(strip.shootsNext7).toBe(2));
  it("Upcoming lists the soonest shoots from today, skipping cancelled and enquiries", () => {
    expect(upcomingShoots([...entries, entry("g", "2026-12-09", "Booked", "09:00")], today, 3).map((e) => e.id)).toEqual(["g", "a", "b"]);
  });
  it("Today line counts today's booked or tentative shoots and due follow-ups, skipping zeros", () => {
    const fu = (id: string, dueOn: string, doneAt: number | null = null): FollowUp => ({ id, studioId: "s", enquiryId: "e1", clientId: "c1", dueOn, type: "call", note: "", doneAt, doneNote: "", createdAt: now, isSample: false });
    const parts = todayParts([...entries, entry("t", "2026-12-09", "Cancelled")], [fu("1", today), fu("2", "2026-12-01"), fu("3", "2026-12-12"), fu("4", today, now)], today);
    expect(parts.map((p) => p.text)).toEqual(["1 shoot", "2 follow-ups"]);
    expect(todayParts([], [], today)).toEqual([]);
  });
  it("initials", () => {
    expect(initials("Priya & Arjun")).toBe("PA");
    expect(initials("Meera")).toBe("ME");
  });
  it("activity times", () => {
    expect(timeAgo(now - 30_000, now)).toBe("Just now");
    expect(timeAgo(now - 2 * 3_600_000, now)).toBe("2h ago");
    expect(timeAgo(now - 3 * 86_400_000, now)).toBe("3d ago");
    expect(timeAgo(Date.UTC(2026, 10, 1), now)).toBe("01 Nov 2026");
  });
});

describe("GSTIN", () => {
  it("checks the 15-character shape", () => {
    expect(isGstin("32ABCDE1234F1Z5")).toBe(true);
    expect(isGstin("32ABCDE1234F1Y5")).toBe(false);
  });
});
