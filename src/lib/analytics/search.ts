import { DEFAULT_RANGE, toPanel, toRange, type ActivityRange, type Panel } from "./model";

export type AnalyticsSearch = { range?: ActivityRange; panel?: Panel };

/** Shared by /analytics and the old /business/analytics redirect. */
export function analyticsSearch(search: Record<string, unknown>): AnalyticsSearch {
  const range = toRange(search["range"]);
  const panel = toPanel(search["panel"]);
  return { ...(range !== DEFAULT_RANGE ? { range } : {}), ...(panel ? { panel } : {}) };
}
