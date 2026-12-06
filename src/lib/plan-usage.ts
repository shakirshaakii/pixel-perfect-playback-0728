/** Plan & Usage rules (pure, tested in src/test/plan-rules.test.ts). Limits come only from plans.config.ts. */
import type { PlanConfig, RecurringLimit } from "@/lib/plans.config";

export const NOT_SET = "Not set";

export type Meter = { used: number; limit: number; remaining: number; ratio: number; resetsAt: number | null };

/** A meter exists only when a limit is configured AND a real usage source exists; otherwise null ("Not tracked yet"). */
export function meter(used: number | null, limit: number | null, resetsAt: number | null = null): Meter | null {
  if (used === null || limit === null || limit < 0) return null;
  return { used, limit, remaining: Math.max(0, limit - used), ratio: limit === 0 ? 1 : Math.min(1, used / limit), resetsAt };
}

/** Next reset of a recurring allowance, from the cycle start. */
export function nextReset(limit: RecurringLimit, cycleStart: number | null, now: number): number | null {
  if (limit.amount === null || !limit.resets || cycleStart === null) return null;
  const d = new Date(cycleStart);
  while (d.getTime() <= now) {
    if (limit.resets === "monthly") d.setMonth(d.getMonth() + 1);
    else d.setFullYear(d.getFullYear() + 1);
  }
  return d.getTime();
}

export type LimitCheck =
  | { kind: "upload"; plan: PlanConfig | null; usedBytes: number; addingBytes: number }
  | { kind: "publish"; plan: PlanConfig | null; published: number }
  | { kind: "faceSearch"; plan: PlanConfig | null; used: number | null };

export type Notice = { tone: "info" | "blocked"; text: string };

/** What LimitNotice shows before an action. null = no configured limit, so nothing is shown. */
export function limitNotice(check: LimitCheck, fmtBytes: (n: number) => string): Notice | null {
  const limits = check.plan?.limits;
  if (!limits) return null;
  if (check.kind === "upload") {
    if (limits.storageBytes === null) return null;
    const left = Math.max(0, limits.storageBytes - check.usedBytes);
    if (check.addingBytes > left) return { tone: "blocked", text: `These files need ${fmtBytes(check.addingBytes)}, but only ${fmtBytes(left)} of storage is available.` };
    return { tone: "info", text: `${fmtBytes(left)} of storage available.` };
  }
  if (check.kind === "publish") {
    if (limits.publishedProjects === null) return null;
    const left = Math.max(0, limits.publishedProjects - check.published);
    return left === 0 ? { tone: "blocked", text: `You've used all ${limits.publishedProjects} publishing slots on your plan.` } : { tone: "info", text: `${left} of ${limits.publishedProjects} publishing slots left.` };
  }
  if (limits.faceSearches.amount === null || check.used === null) return null;
  const left = Math.max(0, limits.faceSearches.amount - check.used);
  return { tone: left === 0 ? "blocked" : "info", text: `${left} of ${limits.faceSearches.amount} Face Searches left this period.` };
}

/** Compare groups. Never says "Unlimited" unless the plan configures and defines it. */
export function compareGroups(plan: PlanConfig, all: readonly PlanConfig[]) {
  const l = plan.limits;
  const n = (v: number | null) => (v === null ? NOT_SET : v.toLocaleString());
  const r = (v: RecurringLimit) => (v.amount === null ? NOT_SET : `${v.amount.toLocaleString()}${v.resets ? ` per ${v.resets === "monthly" ? "month" : "year"}` : ""}`);
  const allowance: [string, string][] = [
    ["Storage", l.storageBytes === null ? NOT_SET : `${l.storageBytes.toLocaleString()} bytes`],
    ["Active galleries", n(l.activeGalleries)],
    ["Published projects", n(l.publishedProjects)],
    ["Team seats", n(l.teamSeats)],
    ["AI credits", r(l.aiCredits)],
    ["Face Search", r(l.faceSearches)],
    ["WhatsApp messages", r(l.whatsappMessages)],
  ];
  for (const u of plan.unlimited) allowance.push([u.feature, `Unlimited — ${u.definition}`]);
  const idx = all.findIndex((p) => p.id === plan.id);
  const higher = new Set(all.slice(idx + 1).flatMap((p) => p.included));
  for (const f of plan.included) higher.delete(f);
  return { included: plan.included, allowance, higher: [...higher] };
}
