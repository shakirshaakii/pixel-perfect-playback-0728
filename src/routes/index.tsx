import { useState, type FormEvent, type KeyboardEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CalendarDays,
  Check,
  CircleCheck,
  CircleDashed,
  Heart,
  Image,
  LayoutDashboard,
  LayoutTemplate,
  MessageSquareQuote,
  Palette,
  Plus,
  Search,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CreateAlbumFlow } from "@/components/album/CreateAlbumFlow";
import gardenCover from "@/assets/dreamshooter-cover-garden.jpg.asset.json";
import receptionCover from "@/assets/dreamshooter-cover-reception.jpg.asset.json";
import ceremonyCover from "@/assets/dreamshooter-cover-ceremony.jpg.asset.json";

type AlbumStatus = "Draft" | "Live";
type Album = {
  id: string;
  title: string;
  date: string;
  status: AlbumStatus;
  views: number;
  favourites: number;
  cover: string;
  events: string[];
};

const initialAlbums: Album[] = [
  {
    id: "aisha-rahul",
    title: "Aisha & Rahul",
    date: "2026-11-14",
    status: "Live",
    views: 1284,
    favourites: 86,
    cover: ceremonyCover.url,
    events: ["Nikah / Wedding", "Reception"],
  },
  {
    id: "meera-dev",
    title: "Meera & Dev",
    date: "2026-10-24",
    status: "Draft",
    views: 0,
    favourites: 0,
    cover: gardenCover.url,
    events: ["Wedding"],
  },
  {
    id: "hana-zain",
    title: "Hana & Zain",
    date: "2026-09-06",
    status: "Live",
    views: 946,
    favourites: 63,
    cover: receptionCover.url,
    events: ["Engagement", "Wedding", "Reception"],
  },
];

const navigationItems = [
  { label: "Albums", icon: LayoutDashboard },
  { label: "Templates", icon: LayoutTemplate },
  { label: "Brand Kit", icon: Palette },
  { label: "Reviews", icon: MessageSquareQuote },
  { label: "Settings", icon: Settings },
];

const eventOptions = ["Engagement", "Mehendi", "Haldi", "Nikah / Wedding", "Reception"];
const creationSteps = ["Album details", "Upload", "Build", "Experience", "Publish"];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Your albums | Dreamshooter" },
      {
        name: "description",
        content: "Create and manage beautiful wedding albums with Dreamshooter.",
      },
      { property: "og:title", content: "Your albums | Dreamshooter" },
      {
        property: "og:description",
        content: "Create and manage beautiful wedding albums with Dreamshooter.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [albums, setAlbums] = useState(initialAlbums);
  const [screen, setScreen] = useState<"dashboard" | "create">("dashboard");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"All" | AlbumStatus>("All");
  const [notice, setNotice] = useState("");

  const showNotice = (message: string) => setNotice(message);
  const filteredAlbums = albums.filter((album) => {
    const matchesText = album.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
    return matchesText && (filter === "All" || album.status === filter);
  });

  const handleSecondaryNavigation = (label: string) => {
    if (label !== "Albums") showNotice(`${label} will be ready in a later step.`);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="app-header flex h-16 items-center justify-between border-b border-border bg-panel px-4 sm:px-6 lg:h-[72px] lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="brand-mark flex size-9 shrink-0 items-center justify-center rounded-full bg-selected text-accent-text">
            <Sparkles aria-hidden="true" className="size-[18px]" strokeWidth={1.6} />
          </div>
          <span className="font-display text-[25px] leading-none text-foreground sm:text-[27px]">
            Dreamshooter
          </span>
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="hidden items-center gap-2 text-xs text-text-secondary md:flex">
            <span className="size-2 rounded-full bg-status-complete" />
            Saved just now
          </div>
          <div className="hidden h-7 w-px bg-border sm:block" />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11 rounded-full border border-border bg-background text-foreground"
            aria-label="Studio profile"
            onClick={() => showNotice("Studio profile settings are coming soon.")}
          >
            <span className="text-xs font-semibold">DS</span>
          </Button>
        </div>
      </header>

      {screen === "dashboard" ? (
        <DashboardLayout
          albums={filteredAlbums}
          query={query}
          filter={filter}
          notice={notice}
          onQueryChange={setQuery}
          onFilterChange={setFilter}
          onCreate={() => {
            setNotice("");
            setScreen("create");
          }}
          onNavigate={handleSecondaryNavigation}
          onDismissNotice={() => setNotice("")}
        />
      ) : (
        <CreateAlbumFlow
          onBack={() => {
            setNotice("");
            setScreen("dashboard");
          }}
          onPublished={(album) => {
            setAlbums((current) => [album, ...current]);
            setQuery("");
            setFilter("All");
          }}
          onDone={() => {
            setScreen("dashboard");
            setNotice("Your album is live and on your dashboard.");
          }}
        />
      )}
    </div>
  );
}

type DashboardLayoutProps = {
  albums: Album[];
  query: string;
  filter: "All" | AlbumStatus;
  notice: string;
  onQueryChange: (value: string) => void;
  onFilterChange: (value: "All" | AlbumStatus) => void;
  onCreate: () => void;
  onNavigate: (label: string) => void;
  onDismissNotice: () => void;
};

function DashboardLayout({
  albums,
  query,
  filter,
  notice,
  onQueryChange,
  onFilterChange,
  onCreate,
  onNavigate,
  onDismissNotice,
}: DashboardLayoutProps) {
  return (
    <div className="min-h-[calc(100vh-64px)] lg:min-h-[calc(100vh-72px)]">
      <aside className="desktop-sidebar fixed inset-y-[72px] left-0 hidden w-[224px] border-r border-border bg-panel px-4 py-8 lg:block xl:w-[244px] xl:px-5">
        <div className="mb-6 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-text-muted">
          Workspace
        </div>
        <nav aria-label="Main navigation" className="space-y-1">
          {navigationItems.map(({ label, icon: Icon }) => (
            <Button
              key={label}
              type="button"
              variant="ghost"
              aria-current={label === "Albums" ? "page" : undefined}
              onClick={() => onNavigate(label)}
              className={`h-11 w-full justify-start gap-3 rounded-md px-3 text-sm ${
                label === "Albums"
                  ? "bg-selected font-semibold text-foreground hover:bg-selected"
                  : "font-medium text-text-secondary"
              }`}
            >
              <Icon aria-hidden="true" className="size-[18px]" strokeWidth={1.6} />
              {label}
            </Button>
          ))}
        </nav>
        <div className="absolute inset-x-5 bottom-6 border-t border-border pt-5">
          <div className="flex items-center gap-3 rounded-lg px-2 py-2">
            <div className="flex size-9 items-center justify-center rounded-full bg-muted text-accent-text">
              <Users aria-hidden="true" className="size-4" strokeWidth={1.6} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-foreground">Studio workspace</p>
              <p className="mt-1 text-[11px] text-text-secondary">Wedding photographer</p>
            </div>
          </div>
        </div>
      </aside>

      <div className="tablet-navigation hidden border-b border-border bg-panel px-6 py-2 sm:flex lg:hidden">
        <nav aria-label="Main navigation" className="flex w-full items-center gap-2">
          {navigationItems.map(({ label, icon: Icon }) => (
            <Button
              key={label}
              type="button"
              variant="ghost"
              aria-current={label === "Albums" ? "page" : undefined}
              onClick={() => onNavigate(label)}
              className={`h-10 gap-2 rounded-md px-3 text-xs ${
                label === "Albums" ? "bg-selected text-foreground" : "text-text-secondary"
              }`}
            >
              <Icon aria-hidden="true" className="size-4" strokeWidth={1.6} />
              {label}
            </Button>
          ))}
        </nav>
      </div>

      <main className="dashboard-main mx-auto max-w-[1600px] px-4 pb-28 pt-8 sm:px-6 sm:pt-10 lg:ml-[224px] lg:px-10 lg:pb-16 lg:pt-12 xl:ml-[244px] xl:px-12">
        {notice ? (
          <div
            className="mb-6 flex items-start justify-between gap-4 rounded-lg border border-border bg-panel px-4 py-3 text-sm text-foreground shadow-sm"
            role="status"
            aria-live="polite"
          >
            <span className="flex items-center gap-2">
              <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-status-complete" />
              {notice}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onDismissNotice}
              aria-label="Dismiss message"
              className="-mr-2 -mt-2 size-9 shrink-0 text-text-secondary"
            >
              <X aria-hidden="true" />
            </Button>
          </div>
        ) : null}

        <div className="mb-8 flex flex-col gap-4 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-text">
              <span className="size-1.5 rounded-full bg-primary" />
              Your studio
            </div>
            <h1 className="font-display text-[38px] leading-[1.05] text-foreground sm:text-[44px]">
              Your albums
            </h1>
            <p className="mt-2 text-sm leading-6 text-text-secondary">
              The stories you’ve captured, all in one place.
            </p>
          </div>
          <Button
            type="button"
            onClick={onCreate}
            className="h-11 w-full rounded-md px-6 text-sm font-semibold shadow-none sm:w-auto"
          >
            <Plus aria-hidden="true" className="size-[18px]" strokeWidth={1.8} />
            Create album
          </Button>
        </div>

        <div className="mb-6 flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter albums">
            {(["All", "Draft", "Live"] as const).map((value) => (
              <Button
                key={value}
                type="button"
                variant="ghost"
                aria-pressed={filter === value}
                onClick={() => onFilterChange(value)}
                className={`h-9 rounded-full px-4 text-xs ${
                  filter === value
                    ? "bg-selected font-semibold text-foreground hover:bg-selected"
                    : "text-text-secondary"
                }`}
              >
                {value}
              </Button>
            ))}
          </div>
          <label className="relative block w-full sm:max-w-[280px]">
            <span className="sr-only">Search albums</span>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-text-muted"
              strokeWidth={1.7}
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Search albums"
              className="h-11 rounded-md border-border bg-panel pl-10 text-sm placeholder:text-text-muted focus-visible:ring-primary"
            />
          </label>
        </div>

        {albums.length ? (
          <div className="album-grid grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {albums.map((album) => (
              <AlbumCard key={album.id} album={album} />
            ))}
          </div>
        ) : (
          <div className="flex min-h-[360px] flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-5 flex size-14 items-center justify-center rounded-full border border-border bg-panel text-accent-text">
              <Image aria-hidden="true" className="size-6" strokeWidth={1.4} />
            </div>
            <h2 className="font-display text-[30px] leading-tight text-foreground">
              {query || filter !== "All" ? "No albums found." : "Your first story starts here."}
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-text-secondary">
              {query || filter !== "All"
                ? "Try a different search or status."
                : "Create an album for the moments your couples will keep forever."}
            </p>
            {!query && filter === "All" ? (
            <Button type="button" onClick={onCreate} className="mt-6 h-11 rounded-md px-6 shadow-none">
                <Plus aria-hidden="true" className="size-4" />
                Create album
              </Button>
            ) : null}
          </div>
        )}
      </main>

      <nav
        aria-label="Mobile navigation"
        className="mobile-bottom-nav fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-panel px-2 pb-2 pt-1.5 sm:hidden"
      >
        {navigationItems.map(({ label, icon: Icon }) => (
          <Button
            key={label}
            type="button"
            variant="ghost"
            aria-current={label === "Albums" ? "page" : undefined}
            onClick={() => onNavigate(label)}
            className={`flex h-[54px] min-w-0 flex-col gap-1 rounded-md px-1 text-[10px] ${
              label === "Albums" ? "text-accent-text" : "text-text-secondary"
            }`}
          >
            <Icon aria-hidden="true" className="size-[18px]" strokeWidth={1.7} />
            <span className="max-w-full truncate">{label}</span>
          </Button>
        ))}
      </nav>
    </div>
  );
}

function AlbumCard({ album }: { album: Album }) {
  const date = new Date(`${album.date}T12:00:00`);
  const formattedDate = new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);

  return (
    <article className="album-card group overflow-hidden rounded-xl border border-border bg-panel transition-shadow duration-200 hover:shadow-md">
      <div className="relative aspect-[1.62/1] overflow-hidden bg-preview-canvas">
        <img
          src={album.cover}
          alt={`Wedding moments from ${album.title}`}
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.025]"
        />
        <span
          className={`absolute left-3 top-3 inline-flex h-7 items-center gap-1.5 rounded-full border border-panel/80 bg-panel/95 px-2.5 text-[11px] font-semibold ${
            album.status === "Live" ? "text-status-complete" : "text-text-secondary"
          }`}
        >
          {album.status === "Live" ? (
            <CircleCheck aria-hidden="true" className="size-3.5" strokeWidth={2} />
          ) : (
            <CircleDashed aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
          )}
          {album.status}
        </span>
        <div className="absolute bottom-3 right-3 inline-flex h-8 items-center gap-1.5 rounded-full bg-panel/95 px-2.5 text-xs font-medium text-foreground">
          <Heart aria-hidden="true" className="size-3.5 text-accent-text" strokeWidth={1.7} />
          {album.favourites}
        </div>
      </div>
      <div className="p-4 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate font-display text-[27px] leading-tight text-foreground">
              {album.title}
            </h2>
            <p className="mt-2 flex items-center gap-2 text-xs text-text-secondary">
              <CalendarDays aria-hidden="true" className="size-3.5" strokeWidth={1.7} />
              {formattedDate}
            </p>
          </div>
          <div className="mt-1.5 flex items-center gap-1 text-[11px] text-text-secondary">
            <span className="tabular-nums">{album.views.toLocaleString("en")}</span>
            <span>views</span>
          </div>
        </div>
        {album.events.length > 1 ? (
          <div className="mt-4 flex items-center gap-2 border-t border-border pt-3 text-xs text-text-secondary">
            <span>{album.events.length} events</span>
            <span aria-hidden="true" className="size-1 rounded-full bg-border" />
            <span className="truncate">{album.events.join(" · ")}</span>
          </div>
        ) : null}
      </div>
    </article>
  );
}
