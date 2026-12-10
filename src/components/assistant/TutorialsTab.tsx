/** Tutorials: "For this page" first, then all tutorials by section with search; opens the player inline. */
import { useMemo, useRef, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, Check, Clapperboard, MousePointerClick, SquareArrowOutUpRight } from "lucide-react";

import { Chip } from "@/components/workspace/kit";
import { formatDuration, groupedTutorials, progressLabel, routeKeyFor, tutorialById, tutorialsForRoute, TUTORIALS, type Tutorial } from "@/lib/tutorials.config";
import { cn } from "@/lib/utils";

import { useAssistant } from "./AssistantProvider";

export function TutorialsTab() {
  const { tutorialId, setTutorialId, watched } = useAssistant()!;
  const loc = useRouterState({ select: (s) => ({ path: s.location.pathname, search: s.location.searchStr }) });
  const [query, setQuery] = useState("");
  const forPage = tutorialsForRoute(routeKeyFor(loc.path, loc.search));
  const groups = useMemo(() => groupedTutorials(query), [query]);
  const selected = tutorialId ? tutorialById(tutorialId) : null;

  if (selected) return <TutorialPlayer tutorial={selected} onBack={() => setTutorialId(null)} />;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-4">
      <p className="text-xs text-text-secondary">{progressLabel(watched)}</p>
      <h3 className="mt-3 text-[13px] font-medium uppercase tracking-[0.12em] text-text-secondary">For this page</h3>
      <ul className="mt-2 grid gap-2">
        {forPage.map((t) => <li key={t.id}><TutorialCard tutorial={t} watched={watched.has(t.id)} onOpen={() => setTutorialId(t.id)} /></li>)}
      </ul>
      <h3 className="mt-7 text-[13px] font-medium uppercase tracking-[0.12em] text-text-secondary">All tutorials</h3>
      <label htmlFor="tutorial-search" className="sr-only">Search tutorials</label>
      <input
        id="tutorial-search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search tutorials"
        className="mt-2 h-11 w-full rounded-full border border-border bg-background px-4 text-sm text-foreground placeholder:text-text-muted focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-ring"
      />
      {groups.length ? groups.map((g) => (
        <section key={g.id} aria-label={g.title} className="mt-5">
          <h4 className="font-display text-[18px] text-foreground">{g.title}</h4>
          <ul className="mt-2 grid gap-2">
            {g.tutorials.map((t) => <li key={t.id}><TutorialCard tutorial={t} watched={watched.has(t.id)} onOpen={() => setTutorialId(t.id)} /></li>)}
          </ul>
        </section>
      )) : <p className="mt-6 text-center text-sm text-text-secondary">No tutorials match “{query}”.</p>}
    </div>
  );
}

function Thumb({ tutorial, className }: { tutorial: Tutorial; className?: string }) {
  return (
    <div className={cn("relative aspect-video shrink-0 overflow-hidden rounded-lg bg-cream", className)}>
      {tutorial.thumbnailUrl ? <img src={tutorial.thumbnailUrl} alt="" loading="lazy" className="size-full object-cover" /> : (
        <div className="grid size-full place-items-center text-accent-text"><Clapperboard aria-hidden="true" className="size-5" strokeWidth={1.5} /></div>
      )}
      {tutorial.durationSec !== null && tutorial.videoUrl ? <span className="absolute bottom-1 right-1 rounded-full bg-foreground/80 px-1.5 text-[10px] font-medium text-background">{formatDuration(tutorial.durationSec)}</span> : null}
    </div>
  );
}

export function TutorialCard({ tutorial, watched, onOpen }: { tutorial: Tutorial; watched: boolean; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="grid w-full grid-cols-[96px_minmax(0,1fr)] items-center gap-3 rounded-xl border border-border bg-panel p-2 text-left hover:border-border-strong hover:bg-selected/40 focus-visible:outline-2 focus-visible:outline-ring">
      <Thumb tutorial={tutorial} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-foreground">{tutorial.title}</span>
        <span className="block truncate text-xs text-text-secondary">{tutorial.description}</span>
        <span className="mt-1 flex items-center gap-2 text-[11px] text-text-secondary">
          {watched ? <span className="inline-flex items-center gap-1 text-status-complete"><Check aria-hidden="true" className="size-3" strokeWidth={2} />Watched</span> : null}
          {!tutorial.videoUrl ? <span>Video coming soon</span> : null}
          {tutorial.tourId ? <span>Tour available</span> : null}
        </span>
      </span>
    </button>
  );
}

const SPEEDS = [0.75, 1, 1.5] as const;

function TutorialPlayer({ tutorial, onBack }: { tutorial: Tutorial; onBack: () => void }) {
  const { watched, markWatched, startTour, setTutorialId, close } = useAssistant()!;
  const navigate = useNavigate();
  const video = useRef<HTMLVideoElement>(null);
  const [speed, setSpeed] = useState<number>(1);
  const index = TUTORIALS.findIndex((t) => t.id === tutorial.id);
  const next = TUTORIALS[(index + 1) % TUTORIALS.length]!;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-3">
      <button type="button" onClick={onBack} className="inline-flex min-h-9 items-center gap-1.5 rounded-full text-sm text-text-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
        <ArrowLeft aria-hidden="true" className="size-4" /> All tutorials
      </button>
      <div className="mt-2">
        {tutorial.videoUrl ? (
          <video
            ref={video}
            key={tutorial.id}
            src={tutorial.videoUrl}
            poster={tutorial.thumbnailUrl ?? undefined}
            controls
            playsInline
            className="aspect-video w-full rounded-xl bg-preview-canvas"
            onEnded={() => markWatched(tutorial.id)}
          >
            {tutorial.captionsUrl ? <track kind="captions" src={tutorial.captionsUrl} srcLang="en" label="English" default /> : null}
          </video>
        ) : (
          <div className="grid aspect-video w-full place-items-center rounded-xl bg-cream text-center">
            <div>
              <Clapperboard aria-hidden="true" className="mx-auto size-6 text-accent-text" strokeWidth={1.5} />
              <p className="mt-2 text-sm text-foreground">Video coming soon</p>
              {tutorial.tourId ? <p className="text-xs text-text-secondary">The tour below shows it on screen.</p> : null}
            </div>
          </div>
        )}
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <h3 className="font-display text-[22px] leading-tight text-foreground">{tutorial.title}</h3>
        {watched.has(tutorial.id) ? <Chip className="shrink-0">Watched</Chip> : null}
      </div>
      <p className="mt-1 text-sm text-text-secondary">{tutorial.description}</p>

      {tutorial.videoUrl ? (
        <div className="mt-3 flex items-center gap-2" role="group" aria-label="Playback speed">
          {SPEEDS.map((s) => (
            <button key={s} type="button" aria-pressed={speed === s} onClick={() => { setSpeed(s); if (video.current) video.current.playbackRate = s; }} className={cn("min-h-8 rounded-full border px-3 text-xs", speed === s ? "border-primary bg-selected text-foreground" : "border-border text-text-secondary hover:text-foreground")}>{s}x</button>
          ))}
        </div>
      ) : null}

      {tutorial.chapters.length ? (
        <>
          <p className="mt-4 text-[13px] font-medium text-foreground">In this tutorial</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {tutorial.chapters.map((c) => (
              c.at !== null && tutorial.videoUrl ? (
                <button key={c.title} type="button" onClick={() => { if (video.current) { video.current.currentTime = c.at!; void video.current.play(); } }} className="min-h-8 rounded-full border border-border px-3 text-xs text-foreground hover:border-border-strong">{c.title} {formatDuration(c.at)}</button>
              ) : (
                <span key={c.title} className="inline-flex min-h-8 items-center rounded-full border border-border px-3 text-xs text-text-secondary">{c.title}</span>
              )
            ))}
          </div>
        </>
      ) : null}

      <div className="mt-5 grid gap-2">
        {tutorial.tourId ? (
          <button type="button" onClick={() => startTour(tutorial.tourId!, tutorial.id)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-ring">
            <MousePointerClick aria-hidden="true" className="size-4" /> Show me on screen
          </button>
        ) : null}
        {tutorial.toolPath ? (
          <button type="button" onClick={() => { close(); void navigate({ to: tutorial.toolPath! }); }} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border px-4 text-sm text-foreground hover:border-border-strong focus-visible:outline-2 focus-visible:outline-ring">
            <SquareArrowOutUpRight aria-hidden="true" className="size-4" /> Open this tool
          </button>
        ) : null}
        <button type="button" onClick={() => setTutorialId(next.id)} className="min-h-11 rounded-full px-4 py-2 text-sm text-text-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
          Next tutorial
          <span className="block text-xs">{next.title}</span>
        </button>
      </div>
    </div>
  );
}
