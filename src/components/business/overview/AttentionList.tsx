/** Needs attention rows, shared by Overview (first 5) and /business/attention (all). */
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { initials, type AttentionItem } from "@/lib/business/crm";
import { cn } from "@/lib/utils";

import { Initials, bizLink } from "../frame/ui";
import { FollowUpSheet } from "./FollowUpSheet";

const actionLabel: Record<AttentionItem["kind"], string> = { "follow-up": "Follow up", unanswered: "Open", "no-team": "Assign team" };

export function AttentionList({ items, onOpenEntry }: { items: AttentionItem[]; onOpenEntry: (entryId: string) => void }) {
  const [followUpId, setFollowUpId] = useState<string | null>(null);
  return (
    <>
      <ul className="divide-y divide-home-divider">
        {items.map((item) => {
          const lineTwo = (
            <span className="mt-0.5 block truncate text-[13px] text-home-ink-muted">
              {item.name}
              {" · "}
              <span className={cn(item.overdue && "font-medium text-home-danger")}>{item.due}</span>
              {item.detail ? ` · ${item.detail}` : ""}
            </span>
          );
          const title = <span className="block truncate text-[15px] font-medium text-home-ink">{item.title}</span>;
          const action = (
            <>
              {actionLabel[item.kind]}
              <ArrowRight aria-hidden="true" className="size-3.5 opacity-0 transition-opacity duration-200 group-hover/row:opacity-100 motion-reduce:transition-none" />
            </>
          );
          const actionCls = cn(bizLink, "relative z-10");
          return (
            <li key={item.id} className="group/row relative flex min-h-16 items-center gap-3 py-2.5 hover:bg-home-row-hover">
              <Initials text={initials(item.name)} />
              <div className="min-w-0 flex-1">
                {item.kind === "no-team" ? (
                  <button type="button" onClick={() => onOpenEntry(item.entryId)} className="block w-full text-left before:absolute before:inset-0 focus-visible:outline-none focus-visible:before:outline-2 focus-visible:before:-outline-offset-2 focus-visible:before:outline-home-bronze">{title}</button>
                ) : (
                  <Link to="/business/clients/$id" params={{ id: item.clientId }} className="block before:absolute before:inset-0 focus-visible:outline-none focus-visible:before:outline-2 focus-visible:before:-outline-offset-2 focus-visible:before:outline-home-bronze">{title}</Link>
                )}
                {lineTwo}
              </div>
              {item.kind === "follow-up" ? (
                <button type="button" className={actionCls} onClick={() => setFollowUpId(item.followUpId)}>{action}</button>
              ) : item.kind === "no-team" ? (
                <button type="button" className={actionCls} onClick={() => onOpenEntry(item.entryId)}>{action}</button>
              ) : (
                <Link to="/business/clients/$id" params={{ id: item.clientId }} className={actionCls}>{action}</Link>
              )}
            </li>
          );
        })}
      </ul>
      <FollowUpSheet followUpId={followUpId} onClose={() => setFollowUpId(null)} />
    </>
  );
}
