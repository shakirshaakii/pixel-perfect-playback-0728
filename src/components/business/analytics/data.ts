/** Analytics data hooks. Everything is read through repos; storage is recounted from real file records. */
import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { storageSummary } from "@/lib/analytics/model";
import { repos } from "@/lib/repos";

export const analyticsKey = ["analytics"] as const;

export function usePlan() {
  return useQuery({ queryKey: [...analyticsKey, "plan"], queryFn: () => repos.billing.getPlan() });
}

export function useCredits() {
  return useQuery({ queryKey: [...analyticsKey, "credits"], queryFn: () => repos.credits.getCreditSummary() });
}

export function useStorage() {
  const { queue, media, mode } = useWorkspace();
  const plan = usePlan();
  // Only a real plan sets the storage limit; a Demo-mode sample plan never invents capacity.
  const limit = mode === "live" ? (plan.data?.limits.storageBytes ?? null) : null;
  return useMemo(() => storageSummary(queue, media, limit), [queue, media, limit]);
}

export function useRefreshAnalytics() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: analyticsKey });
}

export const isDemo = () => repos.mode === "demo";

export function formatDate(at: number): string {
  return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" }).format(at);
}

export function formatTime(at: number): string {
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(at);
}
