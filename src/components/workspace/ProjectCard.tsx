import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Archive, ArrowRight, Copy, Eye, MoreHorizontal, Pencil, RotateCcw, Trash2 } from "lucide-react";

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { liveVersion } from "@/lib/experience-model";
import { coupleName, formatShortDate, relativeTime, type Project } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

import { Btn, Card, Chip, ConfirmModal, SmartImage, StatusBadge } from "./kit";
import { useWorkspace } from "./WorkspaceStore";

const menuItem = "min-h-11 cursor-pointer gap-3 rounded-xl px-3 text-sm focus:bg-selected";

export function ProjectMenu({ project }: { project: Project }) {
  const { duplicate, archive, restore, remove } = useWorkspace();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(false);
  const published = project.album ? liveVersion(project.album.experienceVersions) : undefined;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger className="grid size-11 shrink-0 place-items-center rounded-full text-text-secondary hover:bg-selected hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring" aria-label={`More actions for ${coupleName(project)}`}>
          <MoreHorizontal aria-hidden="true" className="size-5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="ds-glass w-56 rounded-2xl border-border p-2 text-foreground">
          <DropdownMenuItem className={menuItem} onSelect={() => void navigate({ to: "/workspace/event/$id", params: { id: project.id } })}><Pencil aria-hidden="true" className="size-4" />Open and edit</DropdownMenuItem>
          <DropdownMenuItem className={menuItem} onSelect={() => duplicate(project.id)}><Copy aria-hidden="true" className="size-4" />Duplicate</DropdownMenuItem>
          {project.status === "Archived" ? (
            <DropdownMenuItem className={menuItem} onSelect={() => restore(project.id)}><RotateCcw aria-hidden="true" className="size-4" />Restore</DropdownMenuItem>
          ) : (
            <DropdownMenuItem className={menuItem} onSelect={() => archive(project.id)}><Archive aria-hidden="true" className="size-4" />Archive</DropdownMenuItem>
          )}
          <DropdownMenuItem className={menuItem} disabled={!published} onSelect={() => void navigate({ to: "/workspace/event/$id/album", params: { id: project.id }, search: { step: "publish" } })}>
            <Eye aria-hidden="true" className="size-4" />
            {published ? `View published v${published.version}` : "No published version yet"}
          </DropdownMenuItem>
          <DropdownMenuSeparator className="bg-border" />
          <DropdownMenuItem className={cn(menuItem, "text-status-failed focus:text-status-failed")} onSelect={() => setConfirm(true)}><Trash2 aria-hidden="true" className="size-4" />Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmModal
        open={confirm}
        onOpenChange={setConfirm}
        title={`Delete ${coupleName(project)}?`}
        description="This removes the event, its album draft and any uploads in progress. Archive it instead if you might need it again."
        confirmLabel="Delete project"
        onConfirm={() => remove(project.id)}
      />
    </>
  );
}

export function ProjectCard({ project, priority }: { project: Project; priority?: boolean }) {
  const { now } = useWorkspace();
  const name = coupleName(project);
  return (
    <Card interactive className="group relative flex min-w-0 flex-col overflow-hidden">
      <SmartImage src={project.cover} alt={`Cover for ${name}`} className="aspect-[4/3] w-full" {...(priority ? { priority } : {})} />
      <StatusBadge status={project.status} className="absolute left-3 top-3" />
      <div className="flex flex-1 flex-col p-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-1">
          <h3 className="truncate font-display text-[24px] leading-tight text-foreground">
            <Link to="/workspace/event/$id" params={{ id: project.id }} className="after:absolute after:inset-0 focus-visible:outline-none">{name}</Link>
          </h3>
          <div className="relative z-10 -mr-2 -mt-1"><ProjectMenu project={project} /></div>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-text-secondary">
          <Chip>{project.category}</Chip>
          <span>Edited {relativeTime(project.updatedAt, now)}</span>
        </div>
        <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-accent-text opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
          Continue editing <ArrowRight aria-hidden="true" className="size-3.5" />
        </span>
      </div>
    </Card>
  );
}

export function ProjectRow({ project }: { project: Project }) {
  const { now } = useWorkspace();
  const name = coupleName(project);
  return (
    <Card className="relative grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-4 p-3 sm:grid-cols-[80px_minmax(0,1fr)_auto_auto]">
      <SmartImage src={project.cover} alt={`Cover for ${name}`} className="aspect-square w-full rounded-xl" />
      <div className="min-w-0">
        <h3 className="truncate font-display text-[21px] leading-tight text-foreground">
          <Link to="/workspace/event/$id" params={{ id: project.id }} className="after:absolute after:inset-0 focus-visible:outline-none">{name}</Link>
        </h3>
        <p className="mt-0.5 truncate text-xs text-text-secondary">{[project.category, formatShortDate(project.date)].filter(Boolean).join(" · ")} · Edited {relativeTime(project.updatedAt, now)}</p>
      </div>
      <StatusBadge status={project.status} className="hidden sm:inline-flex" />
      <div className="relative z-10 flex items-center gap-1">
        <Btn asChild variant="secondary" size="sm" className="hidden md:inline-flex">
          <Link to="/workspace/event/$id" params={{ id: project.id }}>Continue editing</Link>
        </Btn>
        <ProjectMenu project={project} />
      </div>
    </Card>
  );
}
