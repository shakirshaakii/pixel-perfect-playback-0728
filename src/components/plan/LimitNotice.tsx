import { Link } from "@tanstack/react-router";
import { AlertTriangle, Info } from "lucide-react";

import { limitNotice, type LimitCheck } from "@/lib/plan-usage";
import { formatBytes } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

import { usePlanUsage } from "./usePlanUsage";

type Props = { className?: string } & ({ kind: "upload"; addingBytes?: number } | { kind: "publish" } | { kind: "faceSearch"; used: number | null });

/** Shown before an affected action. Renders nothing unless the current plan configures that limit. */
export function LimitNotice(props: Props) {
  const { config, storage, counts } = usePlanUsage();
  const check: LimitCheck =
    props.kind === "upload" ? { kind: "upload", plan: config, usedBytes: storage.used, addingBytes: props.addingBytes ?? 0 }
    : props.kind === "publish" ? { kind: "publish", plan: config, published: counts.published }
    : { kind: "faceSearch", plan: config, used: props.used };
  const notice = limitNotice(check, formatBytes);
  if (!notice) return null;
  const Icon = notice.tone === "blocked" ? AlertTriangle : Info;
  return (
    <p role="status" className={cn("flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs leading-5", notice.tone === "blocked" ? "border-destructive/40 text-foreground" : "border-border text-text-secondary", props.className)}>
      <Icon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
      <span>{notice.text} <Link to="/plan" className="text-accent-text underline-offset-2 hover:underline">Plan &amp; Usage</Link></span>
    </p>
  );
}
