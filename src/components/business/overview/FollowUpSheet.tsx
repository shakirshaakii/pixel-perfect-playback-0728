/** Follow-up quick job from Needs attention: Call, WhatsApp, Mark done or Reschedule. */
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { MessageCircle, Phone } from "lucide-react";
import { toast } from "sonner";

import { useBusiness } from "@/components/business/BusinessStore";
import { FormPanel } from "@/components/business/parts";
import { inputStyles } from "@/components/workspace/kit";
import { clientName, clientPhone, followUpDay, followUpTypeLabels, type FollowUpPreset } from "@/lib/business/crm";
import { isDay } from "@/lib/business/dates";
import { formatDate, telLink, whatsappLink } from "@/lib/business/format";
import { cn } from "@/lib/utils";

import { bizPrimary, bizQuiet } from "../frame/ui";

const presets: { id: FollowUpPreset; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "tomorrow", label: "Tomorrow" },
  { id: "3days", label: "In 3 days" },
];

export function FollowUpSheet({ followUpId, onClose }: { followUpId: string | null; onClose: () => void }) {
  const biz = useBusiness();
  const fu = biz.followUps.find((f) => f.id === followUpId);
  const client = fu ? biz.clients.find((c) => c.id === fu.clientId) : undefined;
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState("");
  const [error, setError] = useState("");

  const name = client ? clientName(client) : "Client";
  const phone = client ? clientPhone(client) : "";
  const wa = client?.whatsappE164 || phone;

  const run = async (job: () => Promise<void>, done: string) => {
    setBusy(true);
    setError("");
    try {
      await job();
      toast.success(done);
      setPick("");
      onClose();
    } catch {
      setError("That couldn’t be saved. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormPanel
      open={!!fu}
      onOpenChange={(o) => { if (!o) { setError(""); setPick(""); onClose(); } }}
      title="Follow up"
      description={fu ? `${name} · ${followUpTypeLabels[fu.type]} · ${formatDate(fu.dueOn)}` : undefined}
      footer={fu ? <button type="button" disabled={busy} onClick={() => void run(() => biz.completeFollowUp(fu.id, ""), "Follow-up done")} className={cn(bizPrimary, "flex-1")}>{busy ? "Saving…" : "Mark done"}</button> : null}
    >
      {fu ? (
        <div className="space-y-6">
          {fu.note ? <p className="text-sm text-home-ink">{fu.note}</p> : null}
          <div className="flex flex-wrap gap-2">
            {phone ? <a href={telLink(phone)} className={cn(bizQuiet, "border border-home-line")}><Phone aria-hidden="true" strokeWidth={1.5} />Call</a> : null}
            {wa ? (
              <a href={whatsappLink(wa, `Hi ${client?.name.split(/\s*&\s*/)[0] ?? ""},`)} target="_blank" rel="noreferrer" onClick={() => biz.logWhatsApp(fu.clientId, "Follow-up")} className={cn(bizQuiet, "border border-home-line")}>
                <MessageCircle aria-hidden="true" strokeWidth={1.5} />WhatsApp
              </a>
            ) : null}
            <Link to="/business/clients/$id" params={{ id: fu.clientId }} onClick={onClose} className={bizQuiet}>Open client</Link>
          </div>
          <fieldset>
            <legend className="mb-2 text-[12px] font-medium uppercase tracking-[0.1em] text-home-ink-muted">Reschedule</legend>
            <div className="flex flex-wrap gap-2">
              {presets.map((p) => (
                <button key={p.id} type="button" disabled={busy} onClick={() => void run(() => biz.rescheduleFollowUp(fu.id, followUpDay(p.id, biz.today)), `Moved to ${formatDate(followUpDay(p.id, biz.today))}`)} className={cn(bizQuiet, "border border-home-line")}>
                  {p.label}
                </button>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <label className="sr-only" htmlFor="fu-date">Pick date</label>
              <input id="fu-date" type="date" min={biz.today} value={pick} onChange={(e) => setPick(e.target.value)} className={inputStyles} />
              <button type="button" disabled={busy || !isDay(pick)} onClick={() => void run(() => biz.rescheduleFollowUp(fu.id, pick), `Moved to ${formatDate(pick)}`)} className={cn(bizQuiet, "border border-home-line disabled:opacity-50")}>Move</button>
            </div>
          </fieldset>
          {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
        </div>
      ) : null}
    </FormPanel>
  );
}
