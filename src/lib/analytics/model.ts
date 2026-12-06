/**
 * Business → Analytics rules (pure, tested in src/test/analytics-rules.test.ts).
 * Plan and credits arrive only through repos.billing.getPlan() and repos.credits.getCreditSummary();
 * both return null when no real source exists, and the UI then shows "Not tracked yet".
 */
import type { QueueItem } from "@/lib/upload-queue";
import type { MediaAsset } from "@/lib/workspace-model";

/* ------------------------------------------------------------------ thresholds */
export const STORAGE_WARN_RATIO = 0.8; // amber
export const STORAGE_DANGER_RATIO = 0.9; // red
export const STORAGE_FULL_RATIO = 1; // "Storage full"
export const LOW_CREDIT_RATIO = 0.1; // ≤ 10% of the latest purchase
export const LOW_CREDIT_FLOOR = 20; // or ≤ 20 credits

export const ACTIVITY_RANGES = [7, 30, 90] as const;
export type ActivityRange = (typeof ACTIVITY_RANGES)[number];
export const DEFAULT_RANGE: ActivityRange = 30;
export function toRange(value: unknown): ActivityRange {
  const n = Number(value);
  return (ACTIVITY_RANGES as readonly number[]).includes(n) ? (n as ActivityRange) : DEFAULT_RANGE;
}

export const PANELS = ["plan", "storage", "credits"] as const;
export type Panel = (typeof PANELS)[number];
export function toPanel(value: unknown): Panel | undefined {
  return (PANELS as readonly unknown[]).includes(value) ? (value as Panel) : undefined;
}

/* ------------------------------------------------------------------ plan */
export const PLAN_STATUSES = ["Active", "Trial", "Past due", "Cancelled", "Expired"] as const;
export type PlanStatus = (typeof PLAN_STATUSES)[number];

/** Times are UTC epoch ms. */
export type Plan = {
  name: string;
  status: PlanStatus;
  cycle: "Monthly" | "Yearly";
  startedAt: number;
  /** Next renewal while active/trial; the expiry for cancelled/expired plans. */
  renewsAt: number;
  limits: { storageBytes: number | null; galleries: number | null; creditsPerCycle: number | null; /** Largest single download, when the plan sets one. */ downloadBytes?: number | null };
};

/** Which date the Plan tile shows next to the status. */
export function planDateLabel(plan: Plan): string {
  return plan.status === "Cancelled" || plan.status === "Expired" ? "Ends" : plan.status === "Trial" ? "Trial ends" : "Renews";
}

/* ------------------------------------------------------------------ credits */
export type CreditEntryType = "purchase" | "consume" | "refund" | "expire" | "adjustment";
export type CreditEntry = {
  id: string;
  at: number;
  type: CreditEntryType;
  /** Signed: purchases and refunds add, consumes and expiries subtract. */
  amount: number;
  balanceAfter: number;
  feature?: string;
  gallery?: string;
  /** The operation that caused the entry (unique per operation, so retries never double-charge). */
  operationId: string;
};
export type CreditSummary = { entries: CreditEntry[] };

export type CreditTotals = { purchased: number; consumed: number; refunded: number; expired: number; adjusted: number; balance: number; latestPurchase: number | null };

export function creditTotals(entries: CreditEntry[]): CreditTotals {
  const sum = (type: CreditEntryType) => entries.filter((e) => e.type === type).reduce((s, e) => s + e.amount, 0);
  const purchases = entries.filter((e) => e.type === "purchase").sort((a, b) => b.at - a.at);
  return {
    purchased: sum("purchase"),
    consumed: -sum("consume"),
    refunded: sum("refund"),
    expired: -sum("expire"),
    adjusted: sum("adjustment"),
    balance: entries.reduce((s, e) => s + e.amount, 0),
    latestPurchase: purchases[0]?.amount ?? null,
  };
}

export function isLowBalance(balance: number, latestPurchase: number | null): boolean {
  if (balance <= LOW_CREDIT_FLOOR) return true;
  return latestPurchase !== null && latestPurchase > 0 && balance <= latestPurchase * LOW_CREDIT_RATIO;
}

/** Credits used per feature (consumes minus refunds), biggest first. */
export function usageByFeature(entries: CreditEntry[]): { feature: string; credits: number }[] {
  const map = new Map<string, number>();
  for (const e of entries) {
    if (!e.feature || (e.type !== "consume" && e.type !== "refund")) continue;
    map.set(e.feature, (map.get(e.feature) ?? 0) - e.amount);
  }
  return [...map].map(([feature, credits]) => ({ feature, credits })).filter((r) => r.credits > 0).sort((a, b) => b.credits - a.credits);
}

/** Newest first, `size` per page. */
export function pageOf<T>(rows: T[], page: number, size: number): { rows: T[]; pages: number } {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const p = Math.min(Math.max(1, page), pages);
  return { rows: rows.slice((p - 1) * size, p * size), pages };
}

/* ------------------------------------------------------------------ storage */
export type StorageLevel = "ok" | "warn" | "danger" | "full";
export type GalleryUsage = { projectId: string; bytes: number; files: number };
export type StorageSummary = {
  used: number;
  photos: number;
  videos: number;
  other: number;
  files: number;
  limit: number | null;
  galleries: GalleryUsage[];
  /** Bytes in the Media Library (not tied to a gallery). */
  library: number;
};

/**
 * Real usage, recounted from file records: verified album uploads (queue items that completed)
 * plus Media Library files that didn't fail. Nothing is estimated.
 */
export function storageSummary(queue: QueueItem[], media: MediaAsset[], limit: number | null): StorageSummary {
  let photos = 0;
  let videos = 0;
  let other = 0;
  let files = 0;
  let library = 0;
  const byGallery = new Map<string, GalleryUsage>();
  const add = (type: "image" | "video" | "other", bytes: number) => {
    files += 1;
    if (type === "image") photos += bytes;
    else if (type === "video") videos += bytes;
    else other += bytes;
  };
  for (const item of queue) {
    if (item.status !== "complete") continue;
    add(item.type.startsWith("video/") ? "video" : item.type.startsWith("image/") ? "image" : "other", item.size);
    const g = byGallery.get(item.projectId) ?? { projectId: item.projectId, bytes: 0, files: 0 };
    byGallery.set(item.projectId, { ...g, bytes: g.bytes + item.size, files: g.files + 1 });
  }
  for (const asset of media) {
    if (asset.status === "failed") continue;
    add(asset.kind === "image" ? "image" : asset.kind === "video" ? "video" : "other", asset.size);
    library += asset.size;
  }
  return {
    used: photos + videos + other,
    photos,
    videos,
    other,
    files,
    limit,
    galleries: [...byGallery.values()].sort((a, b) => b.bytes - a.bytes),
    library,
  };
}

export function storageLevel(used: number, limit: number | null): StorageLevel {
  if (!limit || limit <= 0) return "ok";
  const ratio = used / limit;
  if (ratio >= STORAGE_FULL_RATIO) return "full";
  if (ratio >= STORAGE_DANGER_RATIO) return "danger";
  if (ratio >= STORAGE_WARN_RATIO) return "warn";
  return "ok";
}
