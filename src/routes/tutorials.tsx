import { createFileRoute } from "@tanstack/react-router";

import { useAssistant } from "@/components/assistant/AssistantProvider";
import { TutorialCard } from "@/components/assistant/TutorialsTab";
import { AppShell } from "@/components/workspace/AppShell";
import { groupedTutorials, progressLabel } from "@/lib/tutorials.config";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/tutorials")({
  head: () => pageHead("Tutorials", "Short videos and on-screen tours on albums, invitations, websites and running your studio."),
  component: TutorialsPage,
});

function TutorialsPage() {
  const assistant = useAssistant();
  const watched = assistant?.watched ?? new Set<string>();
  return (
    <AppShell title="Tutorials">
      <div className="max-w-4xl space-y-8">
        <header>
          <h1 className="font-display text-[36px] leading-tight text-foreground">Tutorials</h1>
          <p className="mt-1 text-sm text-text-secondary">Videos appear as they are recorded. Some can be shown on screen now. {progressLabel(watched)}.</p>
        </header>
        {groupedTutorials().map((g) => (
          <section key={g.id} aria-labelledby={`t-${g.id}`}>
            <h2 id={`t-${g.id}`} className="font-display text-[24px] text-foreground">{g.title}</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {g.tutorials.map((t) => (
                <li key={t.id}>
                  <TutorialCard tutorial={t} watched={watched.has(t.id)} onOpen={() => assistant?.openAssistant({ tab: "tutorials", tutorialId: t.id })} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </AppShell>
  );
}
