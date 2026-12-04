/**
 * Demo-mode sample plan and credit history. Built in memory on every read and never
 * written anywhere, so demo values can't reach a real database. Only the chosen
 * sample state ("healthy" or "low") is remembered on this device.
 */
import type { CreditEntry, CreditEntryType, Plan } from "@/lib/analytics/model";

const DAY = 24 * 60 * 60 * 1000;

export type CreditScenario = "healthy" | "low";

export function samplePlan(now: number): Plan {
  return {
    name: "Studio Pro",
    status: "Active",
    cycle: "Yearly",
    startedAt: now - 298 * DAY,
    renewsAt: now + 67 * DAY,
    limits: { storageBytes: 500 * 1024 ** 3, galleries: 50, creditsPerCycle: 2000 },
  };
}

type Step = [daysAgo: number, type: CreditEntryType, amount: number, feature?: string, gallery?: string];

const base: Step[] = [
  [58, "purchase", 1000],
  [52, "consume", -120, "Face Search", "Hana & Zain"],
  [47, "consume", -60, "Smart Selection", "Hana & Zain"],
  [41, "refund", 20, "Face Search", "Hana & Zain"],
  [33, "consume", -90, "Face Search", "Aisha & Fahad"],
  [26, "consume", -45, "Smart Selection", "Aisha & Fahad"],
  [19, "expire", -25],
  [12, "consume", -38, "Face Search", "Meera & Dev"],
  [4, "consume", -30, "Smart Selection", "Meera & Dev"],
];

// Extra usage that brings the balance under the low-balance line (≤ 20 credits).
const low: Step[] = [
  [3, "consume", -320, "Face Search", "Aisha & Fahad"],
  [1, "consume", -278, "Face Search", "Hana & Zain"],
];

export function sampleCreditEntries(now: number, scenario: CreditScenario): CreditEntry[] {
  const steps = scenario === "low" ? [...base, ...low] : base;
  let balance = 0;
  const chronological = steps.map(([daysAgo, type, amount, feature, gallery], index): CreditEntry => {
    balance += amount;
    return {
      id: `demo-credit-${index + 1}`,
      at: now - daysAgo * DAY,
      type,
      amount,
      balanceAfter: balance,
      operationId: `${type === "purchase" ? "pay" : type === "expire" ? "exp" : "op"}_demo_${String(index + 1).padStart(4, "0")}`,
      ...(feature ? { feature } : {}),
      ...(gallery ? { gallery } : {}),
    };
  });
  return chronological.reverse();
}
