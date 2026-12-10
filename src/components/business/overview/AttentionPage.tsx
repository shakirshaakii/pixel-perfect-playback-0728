/** /business/attention: the full Needs attention list, sorted by urgency, with a type filter. */
import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { useBusiness } from "@/components/business/BusinessStore";
import { Skeleton } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { attentionItems, attentionKindLabels, attentionKinds, type AttentionKind } from "@/lib/business/crm";
import { cn } from "@/lib/utils";

import { BizCard, QuietEmpty, bizQuiet } from "../frame/ui";
import { EntrySheet } from "../studio/EntrySheet";
import { AttentionList } from "./AttentionList";

export function AttentionPage({ type, onType }: { type: AttentionKind | undefined; onType: (type: AttentionKind | undefined) => void }) {
  const biz = useBusiness();
  const ws = useWorkspace();
  const [entryId, setEntryId] = useState<string | null>(null);
  const all = useMemo(() => attentionItems({ clients: biz.clients, enquiries: biz.enquiries, followUps: biz.followUps, entries: biz.entries, today: biz.today, now: ws.now, settings: biz.settings }), [biz.clients, biz.enquiries, biz.followUps, biz.entries, biz.today, ws.now, biz.settings]);
  const items = type ? all.filter((i) => i.kind === type) : all;
  const count = (k: AttentionKind) => all.filter((i) => i.kind === k).length;

  if (biz.status === "ready" && !biz.canManage) {
    return <p className="py-16 text-center font-display text-[20px] text-home-ink-muted">Visible to the studio owner and managers.</p>;
  }

  return (
    <div className="mx-auto max-w-[880px] space-y-8 pb-8">
      <div>
        <Link to="/business" className="inline-flex min-h-11 items-center gap-1.5 text-[13px] text-home-ink-muted hover:text-home-ink focus-visible:outline-2 focus-visible:outline-home-bronze">
          <ArrowLeft aria-hidden="true" className="size-3.5" strokeWidth={1.5} />Overview
        </Link>
        <h1 className="font-display text-[36px] leading-tight text-home-ink lg:text-[40px]">Needs attention</h1>
      </div>
      {biz.status === "loading" ? (
        <Skeleton className="h-80 rounded-[20px]" />
      ) : (
        <>
          <div role="group" aria-label="Filter by type" className="flex flex-wrap gap-1">
            <FilterButton active={!type} onClick={() => onType(undefined)} label="All" n={all.length} />
            {attentionKinds.map((k) => <FilterButton key={k} active={type === k} onClick={() => onType(k)} label={attentionKindLabels[k]} n={count(k)} />)}
          </div>
          <BizCard id="attention-all" title={type ? attentionKindLabels[type] : "All"}>
            {items.length === 0 ? <QuietEmpty line="You’re all caught up." /> : <AttentionList items={items} onOpenEntry={setEntryId} />}
          </BizCard>
        </>
      )}
      <EntrySheet entryId={entryId} onClose={() => setEntryId(null)} />
    </div>
  );
}

function FilterButton({ active, onClick, label, n }: { active: boolean; onClick: () => void; label: string; n: number }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={cn(bizQuiet, active && "bg-home-bronze-soft font-medium hover:bg-home-bronze-soft")}>
      {label}<span className="tabular-nums text-home-ink-muted">{n}</span>
    </button>
  );
}
