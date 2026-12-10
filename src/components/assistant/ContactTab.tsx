/**
 * Contact: Share an idea, Report a problem, Ask a question. Messages open an email to the
 * configured support address; with none set the forms say Not connected and send nothing.
 */
import { useState } from "react";
import { ArrowLeft, CircleAlert, Lightbulb, MessageSquare } from "lucide-react";

import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { Chip, inputStyles, textareaStyles } from "@/components/workspace/kit";
import { HELP, supportMailto, type SupportForm } from "@/lib/help.config";
import { TUTORIAL_SECTIONS } from "@/lib/tutorials.config";
import { cn } from "@/lib/utils";

import { useAssistant } from "./AssistantProvider";

type Choice = "idea" | "problem" | "question";
const CHOICES: { id: Choice; title: string; line: string; icon: typeof Lightbulb }[] = [
  { id: "idea", title: "Share an idea", line: "Tell us what would improve Dreamshooter.", icon: Lightbulb },
  { id: "problem", title: "Report a problem", line: "Something did not work as expected.", icon: CircleAlert },
  { id: "question", title: "Ask a question", line: "Write to the support team.", icon: MessageSquare },
];

/** The three routes after unhelpful answers; always shown together, never hidden. */
export function EscalationRow() {
  const { setTab } = useAssistant()!;
  const go = (c: Choice) => { pendingChoice = c; setTab("contact"); };
  const btn = "min-h-10 rounded-full border border-border bg-panel px-3.5 text-[13px] text-foreground hover:border-border-strong focus-visible:outline-2 focus-visible:outline-ring";
  return (
    <div className="rounded-2xl border border-border p-3">
      <p className="text-[13px] text-text-secondary">Other ways to get help</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={() => go("idea")}>Share as an idea</button>
        <button type="button" className={btn} onClick={() => go("problem")}>Report a problem</button>
        <button type="button" className={btn} onClick={() => go("question")}>Contact support</button>
      </div>
    </div>
  );
}

/** Lets the Ask tab open Contact on a chosen form. */
let pendingChoice: Choice | null = null;

export function ContactTab() {
  const [choice, setChoice] = useState<Choice | null>(() => { const c = pendingChoice; pendingChoice = null; return c; });
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-4">
      {choice ? (
        <>
          <button type="button" onClick={() => setChoice(null)} className="inline-flex min-h-9 items-center gap-1.5 text-sm text-text-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
            <ArrowLeft aria-hidden="true" className="size-4" /> Back
          </button>
          <ContactForm key={choice} choice={choice} onShareIdea={() => setChoice("idea")} />
        </>
      ) : (
        <>
          <p className="font-display text-[24px] leading-tight">How can we help?</p>
          <ul className="mt-4 grid gap-2">
            {CHOICES.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => setChoice(c.id)} className="grid w-full grid-cols-[40px_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-border p-4 text-left hover:border-border-strong hover:bg-selected/40 focus-visible:outline-2 focus-visible:outline-ring">
                  <span className="grid size-10 place-items-center rounded-full bg-selected text-accent-text"><c.icon aria-hidden="true" className="size-5" strokeWidth={1.6} /></span>
                  <span className="min-w-0">
                    <span className="block text-[15px] font-medium text-foreground">{c.title}</span>
                    <span className="block text-[13px] text-text-secondary">{c.line}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <SupportDetails />
        </>
      )}
    </div>
  );
}

function SupportDetails() {
  if (!HELP.supportHours && !HELP.whatsappUrl) return null;
  return (
    <div className="mt-5 grid gap-1 text-[13px] text-text-secondary">
      {HELP.supportHours ? <p>Support hours: {HELP.supportHours}</p> : null}
      {HELP.whatsappUrl ? <a href={HELP.whatsappUrl} target="_blank" rel="noreferrer" className="text-accent-text underline-offset-4 hover:underline">Message us on WhatsApp</a> : null}
    </div>
  );
}

const FORM_OF: Record<Choice, SupportForm> = { idea: "idea", problem: "problem", question: "question" };

function ContactForm({ choice, onShareIdea }: { choice: Choice; onShareIdea: () => void }) {
  const { profile } = useWorkspace();
  const { setTab } = useAssistant()!;
  const connected = Boolean(HELP.supportEmail);
  const [email, setEmail] = useState(profile.email ?? "");
  const [section, setSection] = useState<string>(TUTORIAL_SECTIONS[0].title);
  const [message, setMessage] = useState("");
  const meta = CHOICES.find((c) => c.id === choice)!;
  const label = choice === "problem" ? "What happened?" : choice === "idea" ? "Your idea" : "Your question";

  return (
    <form
      className="mt-3 grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const body = choice === "question" ? message : `Section: ${section}\n\n${message}`;
        const link = supportMailto(HELP.supportEmail, FORM_OF[choice], { name: profile.name, email, message: body, page: window.location.pathname });
        if (link) window.location.href = link;
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-[22px] leading-tight">{meta.title}</h3>
        {connected ? null : <Chip tone="soon">Not connected</Chip>}
      </div>
      {!connected ? <p className="text-[13px] text-text-secondary">No support address is set up yet, so this cannot be sent.</p> : null}
      <label className="grid gap-1.5 text-[13px] font-medium text-foreground">
        {label}
        <textarea required maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} disabled={!connected} className={textareaStyles} placeholder={choice === "idea" ? "What problem would this solve?" : undefined} />
      </label>
      {choice !== "question" ? (
        <label className="grid gap-1.5 text-[13px] font-medium text-foreground">
          Section
          <select value={section} onChange={(e) => setSection(e.target.value)} disabled={!connected} className={inputStyles}>
            {TUTORIAL_SECTIONS.map((s) => <option key={s.id}>{s.title}</option>)}
            <option>Other</option>
          </select>
        </label>
      ) : null}
      <label className="grid gap-1.5 text-[13px] font-medium text-foreground">
        Your email
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={!connected} className={inputStyles} />
      </label>
      {choice === "problem" ? <p className="text-xs text-text-secondary">You can attach a screenshot in the email.</p> : null}
      <button type="submit" disabled={!connected} className={cn("min-h-11 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50")}>Open email</button>
      {choice === "problem" ? (
        <button type="button" onClick={onShareIdea} className="justify-self-start text-[13px] text-accent-text underline-offset-4 hover:underline">Share an idea instead</button>
      ) : null}
      {choice === "question" ? (
        <button type="button" onClick={() => setTab("ask")} className="justify-self-start text-[13px] text-accent-text underline-offset-4 hover:underline">Browse help articles</button>
      ) : null}
    </form>
  );
}
