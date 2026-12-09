/** My websites: every saved website with its status, and Open, Preview, Rename, Duplicate and Delete. */
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import type { UseQueryResult } from "@tanstack/react-query";
import { Globe, MoreHorizontal } from "lucide-react";
import { toast } from "sonner";

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Btn, buttonStyles, ConfirmModal, EmptyState, inputStyles, Modal, Skeleton } from "@/components/workspace/kit";
import { siteCategoryCopy } from "@/lib/site/catalogue";
import { templateNameOf, tidyWebsiteName, WEBSITE_NAME_MAX, type Website } from "@/lib/site/websites";
import { relativeTime } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

import { ConfigThumb } from "./SitePreview";
import { useWebsiteActions } from "./website-data";

function RenameDialog({ site, onClose }: { site: Website; onClose: () => void }) {
  const { update } = useWebsiteActions();
  const [name, setName] = useState(site.name);
  const clean = tidyWebsiteName(name);
  const save = () => {
    if (!clean) return;
    update.mutate({ id: site.id, patch: { name: clean } }, { onSuccess: onClose, onError: () => toast.error("Couldn't rename. Try again.") });
  };
  return (
    <Modal open onOpenChange={(o) => !o && onClose()} title="Rename website" footer={<><Btn variant="secondary" onClick={onClose}>Cancel</Btn><Btn onClick={save} disabled={!clean || update.isPending}>Save name</Btn></>}>
      <form onSubmit={(e) => { e.preventDefault(); save(); }}>
        <label htmlFor="rename-website" className="sr-only">Website name</label>
        <input id="rename-website" autoFocus value={name} maxLength={WEBSITE_NAME_MAX} onChange={(e) => setName(e.target.value)} className={inputStyles} />
        {!clean ? <p className="mt-1.5 text-xs text-destructive">Enter a name for your website.</p> : null}
      </form>
    </Modal>
  );
}

export function MyWebsites({ query, onChooseTemplate }: { query: UseQueryResult<Website[]>; onChooseTemplate: () => void }) {
  const { duplicate, remove } = useWebsiteActions();
  const [renaming, setRenaming] = useState<Website | null>(null);
  const [deleting, setDeleting] = useState<Website | null>(null);
  const now = Date.now();

  if (query.isPending) {
    return <div className="mx-auto w-full max-w-[960px] space-y-3 p-4 sm:p-6" aria-busy="true" aria-label="Loading your websites">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-[112px] rounded-xl" />)}</div>;
  }
  if (query.isError) {
    return (
      <div className="grid flex-1 place-items-center p-6 text-center">
        <div><p className="font-display text-[26px]">Couldn't load your websites</p><p className="mt-1 text-sm text-text-secondary">Check your connection and try again.</p><Btn className="mt-4" onClick={() => void query.refetch()}>Retry</Btn></div>
      </div>
    );
  }
  const sites = query.data;
  if (!sites.length) {
    return <div className="grid flex-1 place-items-center p-6"><EmptyState icon={Globe} title="No websites yet" body="Choose a template to start your studio website. Nothing is created until you name it." action={<Btn onClick={onChooseTemplate}>Choose a template</Btn>} /></div>;
  }
  const names = sites.map((s) => s.name);
  return (
    <main className="min-h-0 flex-1 overflow-y-auto">
      <ul className="mx-auto w-full max-w-[960px] divide-y divide-home-divider p-4 sm:p-6" aria-label="My websites">
        {sites.map((site) => (
          <li key={site.id} className="grid grid-cols-[96px_minmax(0,1fr)] items-center gap-4 py-4 sm:grid-cols-[160px_minmax(0,1fr)_auto]">
            {/* A still picture of the site (it contains its own links, so it isn't wrapped in one). */}
            <div className="aspect-[16/10] overflow-hidden rounded-lg border border-home-line bg-home-surface" aria-hidden="true">
              <ConfigThumb config={site.config} />
            </div>
            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-2">
                <p className="truncate text-[15px] font-medium text-home-ink">{site.name}</p>
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium", site.status === "published" ? "bg-home-pill-live text-home-pill-live-ink" : "bg-home-pill-draft text-home-pill-draft-ink")}>{site.status === "published" ? "Published" : "Draft"}</span>
              </div>
              <p className="mt-0.5 truncate text-[13px] text-home-ink-muted">{templateNameOf(site)} · {siteCategoryCopy[site.category].title}</p>
              <p className="mt-0.5 text-xs text-home-ink-muted">Edited {relativeTime(Date.parse(site.updatedAt), now)}</p>
            </div>
            <div className="col-span-2 flex items-center gap-2 sm:col-span-1 sm:justify-end">
              <Link to="/website/$id/edit" params={{ id: site.id }} className={buttonStyles({ size: "sm" })}>Open editor</Link>
              <Link to="/website/$id/preview" params={{ id: site.id }} target="_blank" className={buttonStyles({ variant: "secondary", size: "sm" })}>Preview</Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button type="button" aria-label={`More actions for ${site.name}`} className="grid size-9 place-items-center rounded-full text-text-secondary hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring"><MoreHorizontal aria-hidden="true" className="size-4" /></button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="z-[60]">
                  <DropdownMenuItem onSelect={() => setRenaming(site)}>Rename</DropdownMenuItem>
                  <DropdownMenuItem disabled={duplicate.isPending} onSelect={() => duplicate.mutate({ site, taken: names }, { onSuccess: (copy) => toast.success(`Made “${copy.name}”`), onError: () => toast.error("Couldn't duplicate. Try again.") })}>Duplicate</DropdownMenuItem>
                  <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setDeleting(site)}>Delete</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </li>
        ))}
      </ul>
      {renaming ? <RenameDialog site={renaming} onClose={() => setRenaming(null)} /> : null}
      <ConfirmModal
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete “${deleting?.name ?? ""}”?`}
        description="This removes the website and all its edits. It can't be undone."
        confirmLabel="Delete website"
        onConfirm={() => { if (deleting) remove.mutate(deleting.id, { onSuccess: () => toast.success("Website deleted"), onError: () => toast.error("Couldn't delete. Try again.") }); }}
      />
    </main>
  );
}
