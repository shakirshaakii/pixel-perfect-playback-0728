/** My websites: a quiet grid of saved websites; a ⋯ menu holds Open, Preview, Rename, Duplicate and Delete. */
import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import type { UseQueryResult } from "@tanstack/react-query";
import { MoreHorizontal } from "lucide-react";
import { toast } from "sonner";

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Btn, ConfirmModal, inputStyles, Modal } from "@/components/workspace/kit";
import { tidyWebsiteName, WEBSITE_NAME_MAX, type Website } from "@/lib/site/websites";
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
  const navigate = useNavigate();
  const [renaming, setRenaming] = useState<Website | null>(null);
  const [deleting, setDeleting] = useState<Website | null>(null);
  const now = Date.now();
  const grid = "grid grid-cols-1 gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3";

  if (query.isPending) {
    return (
      <ul className={grid} aria-busy="true" aria-label="Loading your websites">
        {[0, 1, 2].map((i) => <li key={i}><div className="aspect-[4/3] animate-pulse rounded-[14px] bg-home-line/50 motion-reduce:animate-none" /><div className="mt-4 h-5 w-2/5 animate-pulse rounded bg-home-line/50 motion-reduce:animate-none" /></li>)}
      </ul>
    );
  }
  if (query.isError) {
    return (
      <div className="py-24 text-center">
        <p className="font-display text-[26px]">Couldn't load your websites</p>
        <Btn className="mt-5" onClick={() => void query.refetch()}>Retry</Btn>
      </div>
    );
  }
  const sites = query.data;
  if (!sites.length) {
    return (
      <div className="py-24 text-center">
        <p className="font-display text-[28px] text-home-ink">Your websites will appear here</p>
        <button type="button" onClick={onChooseTemplate} className="mt-6 inline-flex h-12 items-center rounded-[14px] bg-home-bronze px-7 text-[15px] font-medium text-home-on-bronze hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-bronze">Choose a template</button>
      </div>
    );
  }
  const names = sites.map((s) => s.name);
  return (
    <>
      <ul className={grid} aria-label="My websites">
        {sites.map((site) => {
          const live = site.status === "published";
          return (
            <li key={site.id} className="group relative">
              {/* A still of the site; it holds its own links, so the card link sits beside it. */}
              <div className="pointer-events-none relative aspect-[4/3] overflow-hidden rounded-[14px] bg-home-surface" aria-hidden="true">
                <span className="block size-full transition-transform duration-[400ms] ease-out group-hover:scale-[1.02] motion-reduce:transition-none"><ConfigThumb config={site.config} className="size-full" /></span>
              </div>
              <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <Link to="/website/$id/edit" params={{ id: site.id }} className="block truncate font-display text-[18px] leading-tight text-home-ink outline-hidden before:absolute before:inset-0 before:rounded-[14px] focus-visible:before:outline-2 focus-visible:before:outline-offset-4 focus-visible:before:outline-home-bronze">
                    {site.name}
                  </Link>
                  <p className="mt-1 flex items-center gap-2 text-[12px] text-home-ink-muted">
                    <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className={cn("size-1.5 rounded-full", live ? "bg-home-pill-live-ink" : "bg-home-ink-faint")} />{live ? "Live" : "Draft"}</span>
                    <span aria-hidden="true">·</span>
                    <span>Edited {relativeTime(Date.parse(site.updatedAt), now)}</span>
                  </p>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button type="button" aria-label={`More actions for ${site.name}`} className="relative z-[1] grid size-10 place-items-center rounded-full text-home-ink-muted opacity-100 transition-opacity hover:bg-home-nav-hover hover:text-home-ink focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-home-bronze data-[state=open]:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-has-[:focus-visible]:opacity-100">
                      <MoreHorizontal aria-hidden="true" className="size-4" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="z-[60]">
                    <DropdownMenuItem onSelect={() => void navigate({ to: "/website/$id/edit", params: { id: site.id } })}>Open</DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => window.open(`/website/${site.id}/preview`, "_blank")}>Preview</DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setRenaming(site)}>Rename</DropdownMenuItem>
                    <DropdownMenuItem disabled={duplicate.isPending} onSelect={() => duplicate.mutate({ site, taken: names }, { onSuccess: (copy) => toast.success(`Made “${copy.name}”`), onError: () => toast.error("Couldn't duplicate. Try again.") })}>Duplicate</DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setDeleting(site)}>Delete</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          );
        })}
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
    </>
  );
}
