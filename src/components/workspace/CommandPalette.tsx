import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { BookImage, Briefcase, CalendarDays, Clock, FileImage, Globe, Heart, Image, Plug, UserRound } from "lucide-react";

import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { projectFiles } from "@/lib/project-files";
import { searchWorkspace, type SearchHit } from "@/lib/workspace-model";

import { useWorkspace } from "./WorkspaceStore";

const groupIcon = { Couples: Heart, Albums: BookImage, Events: CalendarDays, Files: FileImage } as const;
const pages = [
  { label: "Studio Profile", to: "/studio-profile", icon: UserRound },
  { label: "Media Library", to: "/media", icon: Image },
  { label: "Integrations", to: "/integrations", icon: Plug },
  { label: "Website", to: "/website", icon: Globe },
  { label: "Business", to: "/business", icon: Briefcase },
] as const;

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { projects, media, queue, recentSearches, rememberSearch } = useWorkspace();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const files = useMemo(() => projects.flatMap((p) => projectFiles(p, queue).map((f) => ({ id: `${p.id}-${f.id}`, name: f.name, projectId: p.id }))), [projects, queue]);
  const hits = useMemo(() => searchWorkspace(query, projects, media, 6, files), [query, projects, media, files]);
  const groups = (["Couples", "Albums", "Events", "Files"] as const).map((group) => ({ group, items: hits.filter((hit) => hit.group === group) })).filter((g) => g.items.length);

  const close = () => {
    onOpenChange(false);
    setQuery("");
  };
  const openHit = (hit: SearchHit) => {
    rememberSearch(query.trim() || hit.title);
    close();
    if (hit.projectId) void navigate({ to: "/workspace/event/$id", params: { id: hit.projectId } });
    else if (hit.assetId) void navigate({ to: "/media", search: { q: hit.title } });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="ds-glass ds-glass-strong top-[12vh] w-[calc(100%-2rem)] max-w-xl translate-y-0 overflow-hidden rounded-modal border-border p-0 sm:rounded-modal [&>button:last-child]:hidden">
        <DialogTitle className="sr-only">Search your workspace</DialogTitle>
        <Command shouldFilter={false} className="bg-transparent [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.14em] [&_[cmdk-group-heading]]:text-text-muted [&_[cmdk-input-wrapper]]:h-14 [&_[cmdk-input-wrapper]]:border-border [&_[cmdk-input-wrapper]]:px-4 [&_[cmdk-input]]:h-14 [&_[cmdk-input]]:text-[15px]">
          <CommandInput value={query} onValueChange={setQuery} placeholder="Search couples, albums, events, venues, files…" aria-label="Search couples, albums, events, venues and files" />
          <CommandList className="max-h-[min(60vh,420px)] p-2">
            {query.trim() ? <CommandEmpty className="py-10 text-center text-sm text-text-secondary">Nothing matches “{query.trim()}”.</CommandEmpty> : null}
            {!query.trim() && recentSearches.length ? (
              <CommandGroup heading="Recent searches">
                {recentSearches.map((recent) => (
                  <CommandItem key={recent} value={`recent-${recent}`} onSelect={() => setQuery(recent)} className="min-h-11 gap-3 rounded-xl px-3 text-sm data-[selected=true]:bg-selected data-[selected=true]:text-foreground">
                    <Clock aria-hidden="true" className="size-4 text-text-muted" />
                    {recent}
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {!query.trim() ? (
              <CommandGroup heading="Go to">
                {pages.map(({ label, to, icon: Icon }) => (
                  <CommandItem key={to} value={label} onSelect={() => { close(); void navigate({ to }); }} className="min-h-11 gap-3 rounded-xl px-3 text-sm data-[selected=true]:bg-selected data-[selected=true]:text-foreground">
                    <Icon aria-hidden="true" className="size-4 text-accent-text" strokeWidth={1.6} />
                    {label}
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {groups.map(({ group, items }) => {
              const Icon = groupIcon[group];
              return (
                <CommandGroup key={group} heading={group === "Couples" ? "Couples & projects" : group}>
                  {items.map((hit) => (
                    <CommandItem key={hit.id} value={hit.id} onSelect={() => openHit(hit)} className="min-h-12 gap-3 rounded-xl px-3 data-[selected=true]:bg-selected data-[selected=true]:text-foreground">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-selected text-accent-text">
                        <Icon aria-hidden="true" className="size-4" strokeWidth={1.6} />
                      </span>
                      <span className="min-w-0">
                        <span className={`block truncate text-sm text-foreground ${group === "Couples" ? "font-display text-[17px]" : ""}`}>{hit.title}</span>
                        <span className="block truncate text-xs text-text-secondary">{hit.subtitle}</span>
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              );
            })}
          </CommandList>
          <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-[11px] text-text-muted">
            <span>↑↓ to move · Enter to open · Esc to close</span>
            <span>⌘K or / to search</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
