import { useMemo } from "react";

import { usePlan, useStorage } from "@/components/business/analytics/data";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { PLANS, type PlanConfig } from "@/lib/plans.config";
import { repos } from "@/lib/repos";

/** The current plan's config, only when billing really exists. In Demo mode there is no billing, so no limits apply. */
export function usePlanUsage() {
  const plan = usePlan();
  const storage = useStorage();
  const { projects } = useWorkspace();
  const billing = repos.mode === "live" && plan.data ? plan.data : null;
  const config: PlanConfig | null = useMemo(() => (billing ? (PLANS.find((p) => p.name.toLowerCase() === billing.name.toLowerCase()) ?? null) : null), [billing]);
  const counts = useMemo(() => {
    const live = projects.filter((p) => p.status !== "Archived");
    return {
      activeGalleries: live.filter((p) => (p.album?.uploads.length ?? 0) > 0).length,
      published: live.filter((p) => p.status === "Published").length,
    };
  }, [projects]);
  return { billing, config, storage, counts, pending: plan.isPending };
}
