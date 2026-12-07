import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { HelpMenu } from "@/components/workspace/AppShell";

import { Btn, Field, GlassPanel, inputStyles } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { pageHead } from "@/lib/seo";
import { canCreateEvent, coupleName } from "@/lib/workspace-model";

export const Route = createFileRoute("/workspace/event/new")({
  head: () => pageHead("New event", "Start a wedding with the couple’s names and date."),
  component: NewEvent,
});

function NewEvent() {
  const { createEvent, profile } = useWorkspace();
  const navigate = useNavigate();
  const [form, setForm] = useState({ partner1: "", partner2: "", date: "" });
  const [tried, setTried] = useState(false);
  const ok = canCreateEvent(form);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (!ok) return;
    const id = createEvent(form);
    void navigate({ to: "/workspace/event/$id", params: { id } });
  };

  return (
    <main className="ds-page relative grid min-h-screen place-items-center bg-cream px-4 py-10">
      <div className="absolute right-3 top-3"><HelpMenu /></div>
      <GlassPanel className="ds-enter w-full max-w-md p-6 sm:p-8">
        <Link to="/workspace" className="-ml-2 mb-4 inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-sm text-text-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
          <ArrowLeft aria-hidden="true" className="size-4" /> Workspace
        </Link>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-text">New event</p>
        <p aria-live="polite" className="mt-3 min-h-[52px] truncate font-display text-[42px] leading-tight text-foreground">
          {form.partner1 || form.partner2 ? coupleName(form) : <span className="text-text-muted">Aisha &amp; Fahad</span>}
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Bride / Partner 1">
              <input className={inputStyles} value={form.partner1} onChange={(e) => setForm({ ...form, partner1: e.target.value })} autoFocus autoComplete="off" aria-invalid={tried && !form.partner1.trim()} />
            </Field>
            <Field label="Partner 2">
              <input className={inputStyles} value={form.partner2} onChange={(e) => setForm({ ...form, partner2: e.target.value })} autoComplete="off" aria-invalid={tried && !form.partner2.trim()} />
            </Field>
          </div>
          <Field label="Wedding date" hint="You can change it later; linked products follow.">
            <input type="date" className={inputStyles} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </Field>
          {tried && !ok ? <p role="alert" className="text-xs text-status-failed">Add both names to create the event.</p> : null}
          <Btn type="submit" className="w-full">Create</Btn>
          <p className="text-center text-[11px] text-text-muted">{profile.name}’s studio profile is applied automatically.</p>
        </form>
      </GlassPanel>
    </main>
  );
}
