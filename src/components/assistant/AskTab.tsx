/** Ask: suggested questions for this page, a session chat answered from help articles, and the routes to people. */
import { useEffect, useRef, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { ArrowUp, PlayCircle, SquareArrowOutUpRight } from "lucide-react";

import { askAssistant, shouldOfferEscalation, suggestionsFor } from "@/lib/assistant/assistant";
import { cn } from "@/lib/utils";

import { useAssistant, type ChatMessage } from "./AssistantProvider";
import { EscalationRow } from "./ContactTab";

const uid = () => Math.random().toString(36).slice(2, 10);

export function AskTab() {
  const assistant = useAssistant()!;
  const { messages, setMessages, openAssistant, close } = assistant;
  const location = useRouterState({ select: (s) => ({ path: s.location.pathname, search: s.location.searchStr }) });
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [thinking, setThinking] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const suggestions = suggestionsFor(location.path, location.search);

  const noVotes = messages.filter((m) => m.feedback === "no").length;
  const noMatches = messages.filter((m) => m.answer?.noMatch).length;
  const escalate = shouldOfferEscalation(noVotes, noMatches);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [messages.length, thinking, escalate]);

  async function send(question: string) {
    const q = question.trim();
    if (!q || thinking) return;
    setText("");
    setMessages((m) => [...m, { id: uid(), role: "user", text: q }]);
    setThinking(true);
    try {
      const answer = await askAssistant(q, { path: location.path, search: location.search });
      setMessages((m) => [...m, { id: uid(), role: "assistant", text: answer.text, answer }]);
    } finally {
      setThinking(false);
    }
  }

  const rate = (msg: ChatMessage, feedback: "yes" | "no") => setMessages((m) => m.map((x) => (x.id === msg.id ? { ...x, feedback } : x)));

  return (
    <>
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-5 py-5" aria-live="polite">
        {!messages.length ? (
          <div>
            <p className="font-display text-[26px] leading-tight">How can we help?</p>
            <p className="mt-1 text-sm text-text-secondary">Questions people ask on this page.</p>
            <ul className="mt-4 grid gap-2">
              {suggestions.map((s) => (
                <li key={s}>
                  <button type="button" onClick={() => void send(s)} className="min-h-11 w-full rounded-xl border border-border px-3.5 text-left text-sm text-foreground hover:border-border-strong hover:bg-selected/50 focus-visible:outline-2 focus-visible:outline-ring">{s}</button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <ol className="grid gap-3">
          {messages.map((m) => (
            <li key={m.id} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-6", m.role === "user" ? "bg-foreground text-background dark:bg-primary/20 dark:text-foreground" : "bg-cream text-foreground dark:bg-selected")}>
                {m.answer?.article ? <p className="mb-0.5 text-[13px] font-medium">{m.answer.article.title}</p> : null}
                <p>{m.text}</p>
                {m.answer && (m.answer.tutorial || m.answer.toolPath) ? (
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                    {m.answer.tutorial ? (
                      <button type="button" onClick={() => openAssistant({ tab: "tutorials", tutorialId: m.answer!.tutorial!.id })} className="inline-flex min-h-8 items-center gap-1.5 text-[13px] text-accent-text underline-offset-4 hover:underline">
                        <PlayCircle aria-hidden="true" className="size-3.5" /> Watch tutorial
                      </button>
                    ) : null}
                    {m.answer.toolPath ? (
                      <button type="button" onClick={() => { close(); void navigate({ to: m.answer!.toolPath! }); }} className="inline-flex min-h-8 items-center gap-1.5 text-[13px] text-accent-text underline-offset-4 hover:underline">
                        <SquareArrowOutUpRight aria-hidden="true" className="size-3.5" /> Open this tool
                      </button>
                    ) : null}
                  </div>
                ) : null}
                {m.role === "assistant" && !m.answer?.noMatch ? (
                  <div className="mt-2 flex items-center gap-2 text-xs text-text-secondary">
                    {m.feedback ? (
                      <span>{m.feedback === "yes" ? "Thank you." : "Thank you. Other options are below."}</span>
                    ) : (
                      <>
                        <span>Was this helpful?</span>
                        <button type="button" onClick={() => rate(m, "yes")} className="min-h-8 rounded-full px-2 text-foreground hover:bg-panel/70 focus-visible:outline-2 focus-visible:outline-ring">Yes</button>
                        <button type="button" onClick={() => rate(m, "no")} className="min-h-8 rounded-full px-2 text-foreground hover:bg-panel/70 focus-visible:outline-2 focus-visible:outline-ring">No</button>
                      </>
                    )}
                  </div>
                ) : null}
              </div>
            </li>
          ))}
          {thinking ? (
            <li className="flex">
              <div className="flex gap-1.5 rounded-2xl bg-cream px-4 py-3.5 dark:bg-selected" role="status" aria-label="Looking for an answer">
                {[0, 1, 2].map((i) => <span key={i} aria-hidden="true" className="ds-typing-dot size-1.5 rounded-full bg-text-secondary" style={{ animationDelay: `${i * 200}ms` }} />)}
              </div>
            </li>
          ) : null}
        </ol>
        {escalate ? <div className="mt-4"><EscalationRow /></div> : null}
      </div>
      <form
        onSubmit={(e) => { e.preventDefault(); void send(text); }}
        className="shrink-0 border-t border-border px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3"
      >
        <div className="flex items-center gap-2">
          <label htmlFor="assistant-input" className="sr-only">Ask a question</label>
          <input
            id="assistant-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ask a question"
            autoComplete="off"
            maxLength={300}
            className="h-12 min-w-0 flex-1 rounded-full border border-border bg-background px-4 text-sm text-foreground placeholder:text-text-muted focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-ring"
          />
          <button type="submit" disabled={!text.trim() || thinking} aria-label="Send" className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50">
            <ArrowUp aria-hidden="true" className="size-5" strokeWidth={1.8} />
          </button>
        </div>
        <p className="mt-1.5 text-[11px] text-text-secondary">Answers come from Dreamshooter help articles.</p>
      </form>
    </>
  );
}
