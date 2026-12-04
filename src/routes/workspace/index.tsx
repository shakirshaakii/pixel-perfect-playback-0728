import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Briefcase, CalendarHeart, CheckCircle2, Globe, Pencil, Plug, Plus, Sparkles, UploadCloud } from "lucide-react";

import { AppShell, HighlightsStrip } from "@/components/workspace/AppShell";
import { Btn, Card, Chip, EmptyState, Overline, SectionHeader } from "@/components/workspace/kit";
import { ProjectCard, ProjectRow } from "@/components/workspace/ProjectCard";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { isEnabled } from "@/lib/features";
import { pageHead } from "@/lib/seo";
import { greeting, recentWorks, relativeTime, type ActivityKind } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/workspace/")({
  head: () => pageHead("Workspace", "Everything your studio creates, in one workspace: events, websites and business."),
  component: Home,
});

const activityIcon: Record<ActivityKind, typeof UploadCloud> = {
  upload: UploadCloud,
  published: CheckCircle2,
  invitation: CalendarHeart,
  integration: Plug,
  created: Plus,
  edited: Pencil,
};

function CreateMenu() {
  const item = "min-h-11 cursor-pointer justify-between gap-3 rounded-xl px-3 text-sm focus:bg-selected";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Btn className="w-full sm:w-auto"><Plus aria-hidden="true" />Create new</Btn>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="ds-glass w-60 rounded-2xl border-border p-2 text-foreground">
        <DropdownMenuItem asChild className={item}>
          <Link to="/workspace/event/new">New Event <CalendarHeart aria-hidden="true" className="size-4 text-accent-text" /></Link>
        </DropdownMenuItem>
        {isEnabled("website") ? (
          <DropdownMenuItem asChild className={item}>
            <Link to="/website">New Website <Globe aria-hidden="true" className="size-4 text-accent-text" /></Link>
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem disabled className={item}>New Website <Chip tone="soon">Soon</Chip></DropdownMenuItem>
        )}
        <DropdownMenuItem disabled className={item}>New Business item <Chip tone="soon">Soon</Chip></DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type Tile = { to: "/workspace/projects" | "/website" | "/business/analytics"; title: string; body: string; icon: typeof Globe; chips: string[]; soon: boolean; primary?: boolean };

function ProductTile({ tile }: { tile: Tile }) {
  const Icon = tile.icon;
  return (
    <Card interactive className={cn("group relative flex min-h-[200px] flex-col overflow-hidden p-5 sm:min-h-[260px] sm:p-7", tile.primary && "border-t-2 border-t-primary")}>
      <span className="grid size-12 place-items-center rounded-full bg-selected text-accent-text sm:size-14">
        <Icon aria-hidden="true" className="size-6" strokeWidth={1.3} />
      </span>
      <h2 className="mt-5 font-display text-[30px] leading-none text-foreground sm:text-[34px]">
        <Link to={tile.to} className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none [&:focus-visible]:after:outline-2 [&:focus-visible]:after:outline-offset-2 [&:focus-visible]:after:outline-ring">{tile.title}</Link>
      </h2>
      <p className="mt-2 text-sm leading-6 text-text-secondary">{tile.body}</p>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
        {tile.soon ? <Chip tone="soon">Coming soon</Chip> : tile.chips.map((chip) => <Chip key={chip} tone="gold">{chip}</Chip>)}
      </div>
      <ArrowRight aria-hidden="true" className="absolute right-6 top-7 size-5 text-accent-text opacity-0 transition-all duration-200 group-hover:translate-x-1 group-hover:opacity-100 motion-reduce:transition-none" />
    </Card>
  );
}

function Home() {
  const { profile, projects, activity, now } = useWorkspace();
  const [hello, setHello] = useState("Welcome back");
  useEffect(() => setHello(greeting(new Date().getHours())), []);
  const recent = recentWorks(projects);
  const tiles: Tile[] = [
    { to: "/workspace/projects", title: "Event", body: "Create and manage wedding experiences.", icon: CalendarHeart, chips: ["Albums", "Invitations", "Live Events"], soon: false, primary: true },
    { to: "/website", title: "Website", body: "Build and manage your digital presence.", icon: Globe, chips: ["Business", "Portfolio", "One-page", "Personal brand"], soon: !isEnabled("website") },
    { to: "/business/analytics", title: "Business", body: "Manage and grow your photography business.", icon: Briefcase, chips: isEnabled("analytics") ? ["Analytics"] : [], soon: !isEnabled("business") && !isEnabled("analytics") },
  ];

  return (
    <AppShell>
      <section className="mb-8 flex flex-col gap-5 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <Overline>Welcome back</Overline>
          <h1 className="mt-2 font-display text-[38px] leading-[1.05] text-foreground sm:text-[48px]">
            {hello}, {profile.name || "your studio"}
          </h1>
          <p className="mt-2 text-sm text-text-secondary">Everything you create, in one workspace.</p>
        </div>
        <CreateMenu />
      </section>

      <HighlightsStrip items={[]} />

      <section aria-label="Products" className="mb-12 grid gap-4 md:grid-cols-3 md:gap-5">
        {tiles.map((tile) => <ProductTile key={tile.title} tile={tile} />)}
      </section>

      {projects.length ? (
        <>
          <section aria-label="Recent Works" className="mb-12">
            <SectionHeader
              title="Recent Works"
              action={<Link to="/workspace/projects" className="min-h-11 content-center text-sm text-accent-text hover:underline">View all</Link>}
            />
            {recent.length ? (
              <>
                <div className="hidden gap-5 sm:grid sm:grid-cols-2 lg:grid-cols-4">
                  {recent.map((project, index) => <ProjectCard key={project.id} project={project} priority={index === 0} />)}
                </div>
                <div className="grid gap-3 sm:hidden">
                  {recent.map((project) => <ProjectRow key={project.id} project={project} />)}
                </div>
              </>
            ) : (
              <p className="text-sm text-text-secondary">Everything here is archived. <Link to="/workspace/projects" search={{ status: "Archived" }} className="text-accent-text hover:underline">See archived work</Link></p>
            )}
          </section>

          <section aria-labelledby="recent-activity" className="max-w-2xl">
            <h2 id="recent-activity" className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Recent activity</h2>
            {activity.length ? (
              <ul className="divide-y divide-border">
                {activity.slice(0, 5).map((entry) => {
                  const Icon = activityIcon[entry.kind];
                  return (
                    <li key={entry.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2.5 text-[13px] text-text-secondary">
                      <Icon aria-hidden="true" className="size-3.5 text-text-muted" strokeWidth={1.6} />
                      <span className="truncate">{entry.text}</span>
                      <span className="text-xs text-text-muted">{relativeTime(entry.at, now)}</span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-[13px] text-text-muted">Nothing yet. Activity shows up here as you work.</p>
            )}
          </section>
        </>
      ) : (
        <EmptyState
          icon={Sparkles}
          title="Create your first wedding"
          body="Add the couple’s names and date. Albums, invitations and live events all start from there."
          action={<Btn asChild><Link to="/workspace/event/new"><Plus aria-hidden="true" />Create your first wedding</Link></Btn>}
        />
      )}
    </AppShell>
  );
}
