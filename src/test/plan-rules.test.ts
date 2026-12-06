import { describe, expect, it } from "vitest";
import { PLANS, type PlanConfig } from "@/lib/plans.config";
import { compareGroups, limitNotice, meter, NOT_SET } from "@/lib/plan-usage";

const fmt = (n: number) => `${n}B`;
const withStorage = (bytes: number): PlanConfig => ({ ...PLANS[0]!, limits: { ...PLANS[0]!.limits, storageBytes: bytes } });

describe("plan & usage", () => {
  it("ships no hardcoded limits or prices", () => {
    for (const p of PLANS) {
      expect(p.priceMinor).toBeNull();
      const l = p.limits;
      expect([l.storageBytes, l.activeGalleries, l.publishedProjects, l.teamSeats, l.aiCredits.amount, l.faceSearches.amount, l.whatsappMessages.amount].every((v) => v === null)).toBe(true);
    }
    expect(PLANS.map((p) => p.name)).toEqual(["Free", "Starter", "Professional", "Studio", "Customize"]);
  });
  it("shows no notice when no limit is configured", () => {
    expect(limitNotice({ kind: "upload", plan: PLANS[0]!, usedBytes: 5, addingBytes: 5 }, fmt)).toBeNull();
    expect(limitNotice({ kind: "publish", plan: null, published: 3 }, fmt)).toBeNull();
  });
  it("blocks an upload larger than available storage", () => {
    expect(limitNotice({ kind: "upload", plan: withStorage(100), usedBytes: 80, addingBytes: 30 }, fmt)?.tone).toBe("blocked");
    expect(limitNotice({ kind: "upload", plan: withStorage(100), usedBytes: 80, addingBytes: 10 }, fmt)?.text).toBe("20B of storage available.");
  });
  it("needs both a limit and a real source for a meter", () => {
    expect(meter(null, 10)).toBeNull();
    expect(meter(4, null)).toBeNull();
    expect(meter(4, 10)?.remaining).toBe(6);
  });
  it("empty config compares as Not set, never Unlimited", () => {
    const g = compareGroups(PLANS[2]!, PLANS);
    expect(g.allowance.every(([, v]) => v === NOT_SET)).toBe(true);
  });
});
