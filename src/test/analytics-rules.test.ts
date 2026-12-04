import { describe, expect, it } from "vitest";

import {
  LOW_CREDIT_FLOOR,
  creditTotals,
  isLowBalance,
  storageLevel,
  storageSummary,
  toPanel,
  toRange,
  usageByFeature,
} from "@/lib/analytics/model";
import { sampleCreditEntries, samplePlan } from "@/lib/repos/demo/billing";
import type { QueueItem } from "@/lib/upload-queue";
import type { MediaAsset } from "@/lib/workspace-model";

const NOW = 1_800_000_000_000;
const GB = 1024 ** 3;

const item = (over: Partial<QueueItem>): QueueItem => ({ id: Math.random().toString(36), projectId: "p1", event: "Wedding", name: "a.jpg", size: 100, type: "image/jpeg", url: "", isSample: false, status: "complete", sent: 100, attempts: 1, ...over });
const asset = (over: Partial<MediaAsset>): MediaAsset => ({ id: Math.random().toString(36), name: "x", category: "Other", folder: "", url: "", kind: "image", size: 50, createdAt: NOW, status: "ready", isSample: false, ...over });

describe("Storage", () => {
  it("counts only verified uploads and library files, never failed or unfinished ones", () => {
    const s = storageSummary(
      [item({ size: 300 }), item({ size: 200, type: "video/mp4", projectId: "p2" }), item({ size: 999, status: "uploading" }), item({ size: 999, status: "failed" })],
      [asset({ size: 50 }), asset({ size: 999, status: "failed" })],
      null,
    );
    expect(s.used).toBe(550);
    expect(s.photos).toBe(350);
    expect(s.videos).toBe(200);
    expect(s.files).toBe(3);
    expect(s.galleries.map((g) => g.projectId)).toEqual(["p1", "p2"]);
  });
  it("matches a recount from the file records", () => {
    const queue = [item({ size: 10 }), item({ size: 20 }), item({ size: 30, type: "video/mp4" })];
    const s = storageSummary(queue, [], null);
    expect(s.used).toBe(queue.reduce((sum, q) => sum + q.size, 0));
    expect(s.galleries.reduce((sum, g) => sum + g.bytes, 0)).toBe(s.used);
  });
  it("has no invented capacity when no limit is set", () => {
    expect(storageSummary([], [], null).limit).toBeNull();
    expect(storageLevel(10 * GB, null)).toBe("ok");
  });
  it("warns at 80%, turns red at 90% and is full at 100%", () => {
    expect(storageLevel(79, 100)).toBe("ok");
    expect(storageLevel(80, 100)).toBe("warn");
    expect(storageLevel(90, 100)).toBe("danger");
    expect(storageLevel(100, 100)).toBe("full");
  });
});

describe("AI credits", () => {
  it("low balance at ≤ 20 credits or ≤ 10% of the latest purchase", () => {
    expect(isLowBalance(LOW_CREDIT_FLOOR, null)).toBe(true);
    expect(isLowBalance(21, null)).toBe(false);
    expect(isLowBalance(100, 1000)).toBe(true);
    expect(isLowBalance(101, 1000)).toBe(false);
  });
  it("balance equals the sum of entries, and each balance-after matches the running sum", () => {
    for (const scenario of ["healthy", "low"] as const) {
      const entries = sampleCreditEntries(NOW, scenario);
      const t = creditTotals(entries);
      expect(t.balance).toBe(entries.reduce((s, e) => s + e.amount, 0));
      expect(entries[0]!.balanceAfter).toBe(t.balance);
      const chronological = [...entries].reverse();
      let running = 0;
      for (const e of chronological) {
        running += e.amount;
        expect(e.balanceAfter).toBe(running);
      }
    }
  });
  it("every deduction links to a unique operation", () => {
    const entries = sampleCreditEntries(NOW, "low");
    expect(entries.filter((e) => e.type === "consume").every((e) => e.operationId.length > 0)).toBe(true);
    expect(new Set(entries.map((e) => e.operationId)).size).toBe(entries.length);
  });
  it("the demo has one healthy state and one that triggers Low balance", () => {
    const healthy = creditTotals(sampleCreditEntries(NOW, "healthy"));
    const low = creditTotals(sampleCreditEntries(NOW, "low"));
    expect(isLowBalance(healthy.balance, healthy.latestPurchase)).toBe(false);
    expect(isLowBalance(low.balance, low.latestPurchase)).toBe(true);
    expect(low.balance).toBeGreaterThan(0);
  });
  it("usage by feature subtracts refunds", () => {
    const rows = usageByFeature(sampleCreditEntries(NOW, "healthy"));
    expect(rows.find((r) => r.feature === "Face Search")?.credits).toBe(120 - 20 + 90 + 38);
  });
});

describe("Plan and URL state", () => {
  it("sample plan renews in the future", () => {
    const plan = samplePlan(NOW);
    expect(plan.renewsAt).toBeGreaterThan(NOW);
    expect(plan.status).toBe("Active");
  });
  it("range defaults to 30 days and panel ignores unknown values", () => {
    expect(toRange("7")).toBe(7);
    expect(toRange("45")).toBe(30);
    expect(toRange(undefined)).toBe(30);
    expect(toPanel("storage")).toBe("storage");
    expect(toPanel("billing")).toBeUndefined();
  });
});
