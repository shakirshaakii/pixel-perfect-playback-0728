import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowUpRight, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { useBusiness } from "@/components/business/BusinessStore";
import { Btn, ConfirmModal, Field, inputStyles, textareaStyles } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { formatDay, formatTime } from "@/lib/business/dates";
import { canEditBookings, canSeeMoney, overlapsOn, type AuditEntry } from "@/lib/business/model";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

import { BizSheet } from "./BizSheet";
import { StatusLabel, StatusSelect } from "./status";

const actionText: Partial<Record<AuditEntry["action"], string>> = { created: "Created", status: "Status changed", rescheduled: "Moved", edited: "Edited", cancelled: "Cancelled", restored: "Restored" };

export function EntrySheet({ entryId, onClose }: { entryId: string | null; onClose: () => void }) {
  const biz = useBusiness();
  const { projects } = useWorkspace();
  const entry = biz.entries.find((e) => e.id === entryId);
  const project = entry ? projects.find((p) => p.id === entry.projectId) : undefined;
  const editable = canEditBookings(biz.viewer);
  const [form, setForm] = useState({ type: "", date: "", time: "", venue: "", notes: "", team: [] as string[] });
  const [confirmCancel, setConfirmCancel] = useState(false);

  useEffect(() => {
    if (entry) setForm({ type: entry.type, date: entry.date, time: entry.time, venue: entry.venue, notes: entry.notes, team: entry.team });
    // Reset only when a different entry opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry?.id]);

  if (!entry) return <BizSheet open={false} onOpenChange={onClose} title="Booking"><span /></BizSheet>;

  const dirty = form.type !== entry.type || form.date !== entry.date || form.time !== entry.time || form.venue !== entry.venue || form.notes !== entry.notes || form.team.join() !== entry.team.join();
  const clash = form.date ? overlapsOn(biz.entries, form.date, [entry.id]) : [];
  const history = biz.audit.filter((a) => a.entityId === entry.id);
  const memberName = (id: string) => biz.team.find((m) => m.id === id)?.name ?? "Former member";
  const terms = project?.booking;

  const save = () => {
    if (!form.type.trim() || !form.date) {
      toast.error("Event type and date are needed.");
      return;
    }
    biz.updateEntry(entry.id, { type: form.type, date: form.date, time: form.time, venue: form.venue, notes: form.notes, team: form.team });
    toast.success(form.date !== entry.date ? `Moved to ${formatDay(form.date, { day: "numeric", month: "short" })}` : "Changes saved");
  };

  return (
    <BizSheet
      open
      onOpenChange={(open) => !open && onClose()}
      title={entry.couple}
      description={`${entry.type} · ${formatDay(entry.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}${entry.time ? ` · ${formatTime(entry.time)}` : ""}`}
      {...(editable ? { footer: <><Btn variant="secondary" className="flex-1" onClick={onClose}>Close</Btn><Btn className="flex-1" disabled={!dirty || entry.status === "Cancelled"} onClick={save}>Save changes</Btn></> } : {})}
    >
      <div className="grid gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {editable ? <StatusSelect status={entry.status} label="Booking status" onChange={(s) => { biz.updateEntry(entry.id, { status: s }); toast.success(`Marked ${s}`); }} /> : <StatusLabel status={entry.status} />}
          <Link to="/workspace/event/$id" params={{ id: entry.projectId }} className="inline-flex min-h-9 items-center gap-1 text-xs font-medium text-text-secondary hover:text-foreground">
            Open project <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>

        {entry.status === "Cancelled" ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5 text-sm">
            <span className="text-text-secondary">This booking is cancelled.</span>
            {editable ? <Btn size="sm" variant="secondary" onClick={() => { biz.restore(entry.id); toast.success("Booking restored"); }}><RotateCcw aria-hidden="true" />Restore</Btn> : null}
          </div>
        ) : null}

        <fieldset disabled={!editable || entry.status === "Cancelled"} className="grid gap-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Event type"><input list="ds-event-types-edit" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className={inputStyles} /></Field>
            <Field label="Date"><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={inputStyles} /></Field>
            <Field label="Time"><input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} className={inputStyles} /></Field>
            <Field label="Venue"><input value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} className={inputStyles} /></Field>
          </div>
          {clash.length ? (
            <div role="status" className="flex gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs text-text-secondary">
              <AlertTriangle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-status-warning" strokeWidth={1.8} />
              <div><p className="font-medium text-foreground">Also on this date</p><ul>{clash.map((c) => <li key={c.id}>{c.couple} · {c.type} ({c.status})</li>)}</ul></div>
            </div>
          ) : null}
          <fieldset>
            <legend className="mb-1.5 text-xs font-medium text-text-secondary">Team</legend>
            <div className="flex flex-wrap gap-1.5">
              {biz.team.map((m) => (
                <button key={m.id} type="button" aria-pressed={form.team.includes(m.id)} onClick={() => setForm({ ...form, team: form.team.includes(m.id) ? form.team.filter((x) => x !== m.id) : [...form.team, m.id] })} className={cn("min-h-9 rounded-full border px-3 text-xs disabled:opacity-60", form.team.includes(m.id) ? "border-primary bg-selected text-foreground" : "border-border text-text-secondary")}>{m.name}</button>
              ))}
            </div>
          </fieldset>
          <Field label="Notes"><textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={textareaStyles} /></Field>
        </fieldset>

        {canSeeMoney(biz.viewer) && terms ? (
          <dl className="grid grid-cols-3 gap-3 rounded-xl border border-border p-3 text-xs">
            <div><dt className="text-text-muted">Package</dt><dd className="mt-0.5 truncate text-foreground">{terms.packageName || "—"}</dd></div>
            <div><dt className="text-text-muted">Agreed price</dt><dd className="mt-0.5 text-foreground">{terms.agreedPriceMinor !== null ? formatMoney(terms.agreedPriceMinor, biz.currency) : "—"}</dd></div>
            <div><dt className="text-text-muted">Advance noted</dt><dd className="mt-0.5 text-foreground">{terms.advanceMinor !== null ? formatMoney(terms.advanceMinor, biz.currency) : "—"}</dd></div>
          </dl>
        ) : null}

        <section aria-labelledby="history-title">
          <h3 id="history-title" className="mb-2 text-xs font-medium text-text-secondary">History</h3>
          {history.length ? (
            <ol className="grid gap-2 text-xs">
              {history.map((h) => (
                <li key={h.id} className="border-l border-border pl-3">
                  <p className="text-foreground">{actionText[h.action] ?? h.summary ?? "Changed"}{h.changes.length ? ": " : ""}{h.changes.map((c) => `${c.field} ${c.from || "—"} → ${c.to || "—"}`).join(", ")}</p>
                  <p className="text-text-muted">{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: biz.timezone }).format(h.at)} · {memberName(h.actorId)}</p>
                </li>
              ))}
            </ol>
          ) : <p className="text-xs text-text-muted">No changes recorded yet.</p>}
        </section>

        {editable && entry.status !== "Cancelled" ? (
          <button type="button" onClick={() => setConfirmCancel(true)} className="min-h-11 w-fit text-sm font-medium text-destructive hover:underline">Cancel this booking</button>
        ) : null}
      </div>
      <datalist id="ds-event-types-edit"><option value="Wedding" /><option value="Nikah" /><option value="Mehendi" /><option value="Haldi" /><option value="Reception" /><option value="Engagement" /></datalist>
      <ConfirmModal open={confirmCancel} onOpenChange={setConfirmCancel} title="Cancel this booking?" description="It leaves the calendar and frees the date. You can restore it any time from Show cancelled." confirmLabel="Cancel booking" onConfirm={() => { biz.cancel(entry.id); toast.success("Booking cancelled", { action: { label: "Undo", onClick: () => biz.restore(entry.id) } }); }} />
    </BizSheet>
  );
}
