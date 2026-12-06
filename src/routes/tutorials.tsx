import { createFileRoute } from "@tanstack/react-router";
import { PlayCircle } from "lucide-react";

import { AppShell } from "@/components/workspace/AppShell";
import { Card, Chip } from "@/components/workspace/kit";
import { pageHead } from "@/lib/seo";
import { TUTORIAL_GROUPS } from "@/lib/tutorials.config";

export const Route = createFileRoute("/tutorials")({
  head: () => pageHead("Tutorials", "Short videos on albums, invitations, websites and running your studio."),
  component: TutorialsPage,
});

function TutorialsPage() {
  return (
    <AppShell title="Tutorials">
      <div className="max-w-4xl space-y-8">
        <header>
          <h1 className="font-display text-[36px] leading-tight text-foreground">Tutorials</h1>
          <p className="mt-1 text-sm text-text-secondary">Videos appear here as they’re recorded.</p>
        </header>
        {TUTORIAL_GROUPS.map((g) => (
          <section key={g.id} aria-labelledby={`t-${g.id}`}>
            <h2 id={`t-${g.id}`} className="font-display text-[24px] text-foreground">{g.title}</h2>
            {g.tutorials.length ? (
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {g.tutorials.map((t) => (
                  <li key={t.id}>
                    {t.videoUrl ? (
                      <a href={t.videoUrl} target="_blank" rel="noreferrer" className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-border bg-panel px-4 text-sm text-foreground hover:border-border-strong">
                        <span className="flex items-center gap-3"><PlayCircle aria-hidden="true" className="size-4" />{t.title}</span>
                        {t.durationLabel ? <span className="text-xs text-text-secondary">{t.durationLabel}</span> : null}
                      </a>
                    ) : (
                      <div className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-border bg-panel px-4 text-sm text-text-secondary">
                        <span className="flex items-center gap-3"><PlayCircle aria-hidden="true" className="size-4" />{t.title}</span>
                        <Chip tone="soon">Coming soon</Chip>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <Card className="mt-3 p-4 text-sm text-text-secondary">Tutorials for {g.title} are coming soon.</Card>
            )}
          </section>
        ))}
      </div>
    </AppShell>
  );
}
