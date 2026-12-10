/** The Assistant panel: a 400×640 floating card on desktop, a full-screen sheet on phones. */
import { useEffect, useRef } from "react";
import { Minus, X } from "lucide-react";

import { cn } from "@/lib/utils";

import { AskTab } from "./AskTab";
import { ContactTab } from "./ContactTab";
import { TutorialsTab } from "./TutorialsTab";
import { useAssistant, type AssistantTab } from "./AssistantProvider";

const TABS: { id: AssistantTab; label: string }[] = [
  { id: "ask", label: "Ask" },
  { id: "tutorials", label: "Tutorials" },
  { id: "contact", label: "Contact" },
];

export function AssistantPanel() {
  const assistant = useAssistant()!;
  const { tab, setTab, close } = assistant;
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => { titleRef.current?.focus(); }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  return (
    <section
      data-assistant
      role="dialog"
      aria-labelledby="assistant-title"
      className={cn(
        "fixed inset-0 z-[70] flex flex-col bg-panel text-foreground",
        "sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[min(640px,calc(100dvh-120px))] sm:w-[400px] sm:rounded-[24px] sm:border sm:border-border sm:shadow-[0_24px_80px_rgba(43,38,34,0.18)] dark:sm:shadow-none",
        "ds-enter",
      )}
    >
      <button type="button" onClick={close} aria-label="Close" className="mx-auto mt-2 h-5 w-16 shrink-0 sm:hidden">
        <span aria-hidden="true" className="mx-auto block h-1 w-10 rounded-full bg-border-strong" />
      </button>
      <header className="flex shrink-0 items-center gap-3 px-5 pb-2 pt-3 sm:pt-5">
        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full border border-primary/60 font-display text-[13px] font-medium tracking-wide text-accent-text">DS</span>
        <h2 id="assistant-title" ref={titleRef} tabIndex={-1} className="min-w-0 flex-1 truncate font-display text-[22px] leading-tight outline-hidden">Dreamshooter Assistant</h2>
        <button type="button" onClick={close} aria-label="Minimise" className="hidden size-9 place-items-center rounded-full text-text-secondary hover:bg-selected hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring sm:grid">
          <Minus aria-hidden="true" className="size-4" strokeWidth={1.7} />
        </button>
        <button type="button" onClick={close} aria-label="Close" className="grid size-9 place-items-center rounded-full text-text-secondary hover:bg-selected hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
          <X aria-hidden="true" className="size-4" strokeWidth={1.7} />
        </button>
      </header>
      <div role="tablist" aria-label="Assistant" className="flex shrink-0 gap-6 border-b border-border px-5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`assistant-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`assistant-panel-${t.id}`}
            onClick={() => setTab(t.id)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              const i = TABS.findIndex((x) => x.id === tab);
              const next = TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length]!;
              setTab(next.id);
              document.getElementById(`assistant-tab-${next.id}`)?.focus();
            }}
            tabIndex={tab === t.id ? 0 : -1}
            className={cn(
              "-mb-px min-h-11 border-b-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring",
              tab === t.id ? "border-primary font-medium text-foreground" : "border-transparent text-text-secondary hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`assistant-panel-${tab}`} aria-labelledby={`assistant-tab-${tab}`} className="flex min-h-0 flex-1 flex-col">
        {tab === "ask" ? <AskTab /> : tab === "tutorials" ? <TutorialsTab /> : <ContactTab />}
      </div>
    </section>
  );
}
