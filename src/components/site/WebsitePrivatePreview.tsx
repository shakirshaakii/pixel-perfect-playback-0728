/** Private preview: the saved website through the same SiteRenderer, visible only to its owner. */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { Btn, Skeleton } from "@/components/workspace/kit";

import { SiteRenderer } from "./render/SiteRender";
import { DeviceFrame, SiteDeviceToggle, type SiteDevice } from "./SitePreview";
import { websiteQuery } from "./website-data";

export function WebsitePrivatePreview({ id }: { id: string }) {
  const q = useQuery({ ...websiteQuery(id), refetchOnWindowFocus: true, staleTime: 0 });
  const [device, setDevice] = useState<SiteDevice>("desktop");
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-invite-canvas text-foreground">
      <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-panel px-3">
        <p className="min-w-0 truncate text-sm text-text-secondary">Private preview · <span className="text-foreground">{q.data?.name ?? "Website"}</span> <span className="hidden sm:inline">· Only you can see this</span></p>
        <SiteDeviceToggle device={device} onChange={setDevice} />
      </div>
      <div className="min-h-0 flex-1 p-3 sm:p-6">
        {q.isPending ? <Skeleton className="size-full rounded-xl" /> : q.isError || !q.data ? (
          <div className="grid size-full place-items-center text-center">
            <div>
              <p className="font-display text-[28px]">{q.isError ? "Couldn't load this preview" : "This website isn't available"}</p>
              <p className="mt-1 text-sm text-text-secondary">{q.isError ? "Check your connection and try again." : "It may have been deleted, or it belongs to another account."}</p>
              {q.isError ? <Btn className="mt-4" onClick={() => void q.refetch()}>Retry</Btn> : null}
            </div>
          </div>
        ) : (
          <DeviceFrame frameKey={q.data.id} name={q.data.name} device={device} label={`${q.data.name} · private preview`}>
            <SiteRenderer config={q.data.config} />
          </DeviceFrame>
        )}
      </div>
    </div>
  );
}
