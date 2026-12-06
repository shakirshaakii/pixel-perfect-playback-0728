import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, MessageCircle, PlayCircle } from "lucide-react";

import { SupportFormCard } from "@/components/help/SupportFormCard";
import { AppShell } from "@/components/workspace/AppShell";
import { Card, Chip, Overline } from "@/components/workspace/kit";
import { chatDestination, HELP, isSupportForm } from "@/lib/help.config";
import { compact, str } from "@/lib/search-params";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/help")({
  validateSearch: (s: Record<string, unknown>): { form?: string } => compact({ form: str(s["form"]) }),
  head: () => pageHead("Help", "Help Centre, tutorials, support and Dreamshooter Voice."),
  component: HelpPage,
});

const VOICE = ["Share an idea", "Suggest an improvement", "Vote", "Roadmap", "Released"];
const tile = "flex min-h-14 items-center gap-3 rounded-xl border border-border bg-panel px-4 text-sm text-foreground";

function HelpPage() {
  const search = Route.useSearch();
  const form = isSupportForm(search.form) ? search.form : "support";
  const chat = chatDestination(HELP.chatUrl);
  return (
    <AppShell title="Help">
      <div className="max-w-4xl space-y-10">
        <header>
          <h1 className="font-display text-[36px] leading-tight text-foreground">Help</h1>
          <p className="mt-1 text-sm text-text-secondary">Find answers, reach support or tell us what to build next.</p>
        </header>

        <section aria-label="Get help" className="grid gap-3 sm:grid-cols-3">
          {HELP.helpCentreUrl ? (
            <a href={HELP.helpCentreUrl} target="_blank" rel="noreferrer" className={cn(tile, "hover:border-border-strong")}><BookOpen aria-hidden="true" className="size-4" />Help Centre</a>
          ) : (
            <div className={cn(tile, "justify-between text-text-secondary")}><span className="flex items-center gap-3"><BookOpen aria-hidden="true" className="size-4" />Help Centre</span><Chip tone="soon">Coming soon</Chip></div>
          )}
          <Link to="/tutorials" className={cn(tile, "hover:border-border-strong")}><PlayCircle aria-hidden="true" className="size-4" />Tutorials</Link>
          {chat.kind === "external" ? (
            <a href={chat.url} target="_blank" rel="noreferrer" className={cn(tile, "hover:border-border-strong")}><MessageCircle aria-hidden="true" className="size-4" />Chat</a>
          ) : (
            <Link to="/help" search={{ form: "support" }} className={cn(tile, "hover:border-border-strong")}><MessageCircle aria-hidden="true" className="size-4" /><span>Chat<span className="block text-xs text-text-secondary">Goes to Contact Support</span></span></Link>
          )}
        </section>

        <section aria-labelledby="contact">
          <h2 id="contact" className="font-display text-[26px] text-foreground">Contact us</h2>
          <nav aria-label="Support forms" className="mt-3 flex flex-wrap gap-2">
            {(["support", "question", "problem"] as const).map((f) => (
              <Link key={f} to="/help" search={{ form: f }} aria-current={form === f ? "page" : undefined} className={cn("inline-flex min-h-9 items-center rounded-full border px-3.5 text-[13px]", form === f ? "border-primary bg-selected text-foreground" : "border-border text-text-secondary hover:text-foreground")}>
                {f === "support" ? "Contact Support" : f === "question" ? "Ask a Question" : "Report a Problem"}
              </Link>
            ))}
          </nav>
          <div className="mt-4">{form === "idea" ? <SupportFormCard form="support" /> : <SupportFormCard key={form} form={form} />}</div>
        </section>

        <section aria-labelledby="voice">
          <div className="flex items-center justify-between gap-3">
            <h2 id="voice" className="font-display text-[26px] text-foreground">Dreamshooter Voice</h2>
            {HELP.voiceBackend ? null : <Chip tone="soon">Not connected</Chip>}
          </div>
          <p className="mt-1 text-sm text-text-secondary">Public ideas, votes and the roadmap need accounts and a server, which aren’t connected yet. Problems you report above stay private and never appear here.</p>
          <Card className="mt-3 divide-y divide-border px-5">
            {VOICE.map((v) => (
              <div key={v} className="flex min-h-12 items-center justify-between gap-3 text-sm">
                <span className="text-foreground">{v}</span>
                <span className="text-xs text-text-muted">{v === "Share an idea" || v === "Suggest an improvement" ? "By email below" : "Not connected"}</span>
              </div>
            ))}
          </Card>
          <div className="mt-4"><Overline>Share an idea or improvement</Overline><div className="mt-2"><SupportFormCard form="idea" /></div></div>
        </section>
      </div>
    </AppShell>
  );
}
