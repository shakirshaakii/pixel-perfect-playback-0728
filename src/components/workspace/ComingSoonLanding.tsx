import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Bell, Check, Lightbulb } from "lucide-react";

import { isEnabled, type FeatureName } from "@/lib/features";

import { AppShell, crumbLink } from "./AppShell";
import { Btn, Card, Chip, Overline } from "./kit";
import { useWorkspace } from "./WorkspaceStore";

/** Entry screen for a product that isn't built yet: a calm landing, never a broken page. */
export function ComingSoonLanding({ feature, icon: Icon, title, body, coming, nav }: { feature: FeatureName; icon: typeof Bell; title: string; body: string; coming: string[]; nav?: ReactNode }) {
  const { notifyList, notifyMe } = useWorkspace();
  const noted = notifyList.includes(title);
  return (
    <AppShell crumbs={[<Link key="w" to="/workspace" className={crumbLink}>Workspace</Link>, title]}>
      {nav}
      <Card className="mx-auto max-w-3xl px-6 py-12 text-center sm:px-12 sm:py-16">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-selected text-accent-text"><Icon aria-hidden="true" className="size-7" strokeWidth={1.3} /></span>
        <Overline className="mt-6">{isEnabled(feature) ? "Now available" : "Coming soon"}</Overline>
        <h1 className="mt-2 font-display text-[44px] leading-tight text-foreground sm:text-[52px]">{title}</h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-text-secondary">{body}</p>
        <ul className="mx-auto mt-8 flex max-w-lg flex-wrap justify-center gap-2" aria-label="What's coming">
          {coming.map((item) => <li key={item}><Chip tone="gold">{item}</Chip></li>)}
        </ul>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Btn onClick={() => notifyMe(title)} disabled={noted}>{noted ? <><Check aria-hidden="true" />You’re on the list</> : <><Bell aria-hidden="true" />Notify me</>}</Btn>
          {isEnabled("ideaBoard") ? (
            <Btn variant="ghost"><Lightbulb aria-hidden="true" />Share your idea</Btn>
          ) : (
            <span className="inline-flex min-h-11 items-center gap-2 text-[13px] text-text-muted"><Lightbulb aria-hidden="true" className="size-4" />Share your idea · coming soon</span>
          )}
        </div>
      </Card>
    </AppShell>
  );
}
