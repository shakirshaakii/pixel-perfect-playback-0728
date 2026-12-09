/**
 * Add enquiry / Add client / Edit client. Progressive: the first screen asks only for the
 * couple, phone, event date and source; "Add more details" opens the rest. Before saving a
 * new client it checks for an existing one (same phone, email, or name + date).
 */
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ChevronDown, UserRoundCheck } from "lucide-react";
import { toast } from "sonner";

import { useBusiness } from "@/components/business/BusinessStore";
import { FormPanel } from "@/components/business/parts";
import { Btn, Field, inputStyles, textareaStyles } from "@/components/workspace/kit";
import { allSources, clientName, clientPhone, enquiryEventTypes, enquiryServices, findDuplicates, followUpDay, type DuplicateMatch } from "@/lib/business/crm";
import { formatDate, isEmail, normalizePhoneE164 } from "@/lib/business/format";
import type { Client } from "@/lib/business/model";
import { parseMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

import type { FormRequest } from "../frame/BusinessUi";

type Form = {
  name: string; phone: string; eventDate: string; source: string;
  partnerName: string; whatsapp: string; email: string; eventType: string; extraDates: string[]; venue: string; city: string;
  services: string[]; budget: string; assignedTo: string; followUp: "" | "today" | "tomorrow" | "3days" | "pick"; followUpDate: string; notes: string;
};

const blank: Form = { name: "", phone: "", eventDate: "", source: "", partnerName: "", whatsapp: "", email: "", eventType: "Wedding", extraDates: [], venue: "", city: "", services: [], budget: "", assignedTo: "", followUp: "", followUpDate: "", notes: "" };

const reasonText: Record<DuplicateMatch["reason"], string> = { phone: "same phone number", email: "same email", "name-date": "same names and event date" };

export function EnquiryForm({ request, onClose }: { request: FormRequest | null; onClose: () => void }) {
  const biz = useBusiness();
  const navigate = useNavigate();
  const open = request !== null;
  const mode = request?.mode ?? "enquiry";
  const existingId = request && request.mode !== "client" ? request.clientId : undefined;
  const existing = existingId ? biz.clients.find((c) => c.id === existingId) : undefined;
  const [form, setForm] = useState<Form>(blank);
  const [more, setMore] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof Form | "contact", string>>>({});
  const [matches, setMatches] = useState<DuplicateMatch[] | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setMatches(null);
    setSaving(false);
    if (existing) {
      setForm({ ...blank, name: existing.name, partnerName: existing.partnerName ?? "", phone: clientPhone(existing) || existing.phone, whatsapp: existing.whatsappE164 ?? "", email: existing.email ?? "", city: existing.city ?? "", source: mode === "edit-client" ? existing.source ?? "" : "Existing client", notes: mode === "edit-client" ? existing.notes ?? "" : "" });
      setMore(mode === "edit-client");
    } else {
      setForm(blank);
      setMore(false);
    }
    // Reset only when the panel opens for a different request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, existingId]);

  const sources = useMemo(() => allSources(biz.settings), [biz.settings]);
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));
  const isEnquiry = mode === "enquiry";
  const title = mode === "edit-client" ? "Edit client details" : isEnquiry ? (existing ? `New enquiry · ${clientName(existing)}` : "Add enquiry") : "Add client";

  const validate = () => {
    const next: typeof errors = {};
    if (!form.name.trim()) next.name = "Enter the couple’s or client’s name.";
    let phoneE164 = "";
    if (form.phone.trim()) {
      const p = normalizePhoneE164(form.phone);
      if (p.ok) phoneE164 = p.e164;
      else next.phone = p.error;
    }
    let whatsappE164 = "";
    if (form.whatsapp.trim()) {
      const w = normalizePhoneE164(form.whatsapp);
      if (w.ok) whatsappE164 = w.e164;
      else next.whatsapp = w.error;
    }
    if (form.email.trim() && !isEmail(form.email)) next.email = "That email doesn’t look right.";
    if (!form.phone.trim() && !form.email.trim()) next.contact = "Add a phone number or an email.";
    const budgetPaise = form.budget.trim() ? parseMoney(form.budget) : null;
    if (budgetPaise !== null && (Number.isNaN(budgetPaise) || budgetPaise < 0)) next.budget = "Enter the budget in rupees, like 2,50,000.";
    if (form.followUp === "pick" && !form.followUpDate) next.followUpDate = "Pick a date or choose another option.";
    setErrors(next);
    return Object.keys(next).length ? null : { phoneE164, whatsappE164: whatsappE164 || phoneE164, budgetPaise };
  };

  const clientFields = (v: { phoneE164: string; whatsappE164: string }): Omit<Client, "id" | "studioId" | "createdAt" | "updatedAt" | "isSample"> => ({
    name: form.name.trim(),
    phone: v.phoneE164 || form.phone.trim(),
    ...(form.partnerName.trim() ? { partnerName: form.partnerName.trim() } : {}),
    ...(v.phoneE164 ? { phoneE164: v.phoneE164 } : {}),
    ...(v.whatsappE164 ? { whatsappE164: v.whatsappE164 } : {}),
    ...(form.email.trim() ? { email: form.email.trim() } : {}),
    ...(form.city.trim() ? { city: form.city.trim() } : {}),
    ...(form.source && form.source !== "Existing client" ? { source: form.source } : {}),
    ...(form.notes.trim() && !isEnquiry ? { notes: form.notes.trim() } : {}),
  });

  const save = async (decision?: { useClientId?: string; separate?: boolean }) => {
    const v = validate();
    if (!v || saving) return;
    if (!isEnquiry && decision?.useClientId) {
      const id = decision.useClientId;
      onClose();
      void navigate({ to: "/business/clients/$id", params: { id } });
      return;
    }
    const targetId = decision?.useClientId ?? existing?.id;
    if (mode !== "edit-client" && !targetId && !decision?.separate) {
      const found = findDuplicates(biz.clients, biz.enquiries, { name: form.name, partnerName: form.partnerName, ...(v.phoneE164 ? { phoneE164: v.phoneE164 } : {}), ...(form.email.trim() ? { email: form.email } : {}), ...(form.eventDate ? { eventDate: form.eventDate } : {}) });
      if (found.length) {
        setMatches(found);
        return;
      }
    }
    setSaving(true);
    try {
      if (mode === "edit-client" && existing) {
        await biz.saveClient({ ...existing, ...clientFields(v) });
        toast.success("Client details saved");
        onClose();
        return;
      }
      if (!isEnquiry) {
        const id = biz.newClientId();
        await biz.saveClient({ ...clientFields(v), id, studioId: biz.studioId, createdAt: Date.now(), updatedAt: Date.now(), isSample: false });
        toast.success(`${clientName({ name: form.name, partnerName: form.partnerName })} added`);
        onClose();
        void navigate({ to: "/business/clients/$id", params: { id } });
        return;
      }
      const followUpOn = form.followUp === "pick" ? form.followUpDate : form.followUp ? followUpDay(form.followUp, biz.today) : undefined;
      const dates = [form.eventDate, ...form.extraDates].filter(Boolean);
      const result = await biz.addEnquiry({
        ...(targetId ? { clientId: targetId } : {}),
        client: clientFields(v),
        enquiry: { source: form.source, eventType: form.eventType, eventDates: dates, venue: form.venue.trim(), city: form.city.trim(), services: form.services, budgetPaise: v.budgetPaise, assignedTo: form.assignedTo || null, notes: form.notes.trim() },
        ...(followUpOn ? { followUpOn } : {}),
      });
      toast.success("Enquiry saved", { action: { label: "Open", onClick: () => void navigate({ to: "/business/clients/$id", params: { id: result.clientId } }) } });
      onClose();
    } catch {
      toast.error("That couldn’t be saved. Nothing was added — please try again.");
    } finally {
      setSaving(false);
    }
  };

  const err = (key: keyof Form | "contact") => (errors[key] ? <span role="alert" className="mt-1 block text-[11px] text-destructive">{errors[key]}</span> : null);

  return (
    <FormPanel
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title={title}
      description={isEnquiry ? "Only the name and a phone or email are needed." : undefined}
      footer={
        matches ? null : (
          <>
            <Btn variant="secondary" className="flex-1" onClick={onClose}>Cancel</Btn>
            <Btn className="flex-1" disabled={saving} onClick={() => void save()}>{saving ? "Saving…" : mode === "edit-client" ? "Save details" : isEnquiry ? "Save enquiry" : "Add client"}</Btn>
          </>
        )
      }
    >
      {matches ? (
        <div role="alertdialog" aria-labelledby="dup-title" className="space-y-3">
          <p id="dup-title" className="text-sm font-medium text-foreground">{matches.length === 1 && matches[0] ? `This looks like ${clientName(matches[0].client)}, already a client` : "This looks like someone already in your clients"}</p>
          {matches.map((m) => (
            <div key={m.client.id} className="rounded-xl border border-border p-3">
              <p className="flex items-center gap-2 text-sm text-foreground"><UserRoundCheck aria-hidden="true" className="size-4 text-accent-text" />{clientName(m.client)}</p>
              <p className="mt-0.5 text-xs text-text-secondary">Matched by {reasonText[m.reason]}</p>
              <Btn size="sm" className="mt-3" disabled={saving} onClick={() => void save({ useClientId: m.client.id })}>{isEnquiry ? "Use this client" : "Open this client"}</Btn>
            </div>
          ))}
          <div className="flex gap-2 pt-1">
            <Btn size="sm" variant="secondary" disabled={saving} onClick={() => void save({ separate: true })}>Create separate</Btn>
            <Btn size="sm" variant="ghost" onClick={() => setMatches(null)}>Back to the form</Btn>
          </div>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void save(); }} noValidate>
          <Field label="Couple or client name *">
            <input className={inputStyles} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Priya & Arjun" autoComplete="off" aria-invalid={!!errors.name} />
            {err("name")}
          </Field>
          <Field label="Phone" hint="Indian numbers need no +91. Other countries: start with + and the code.">
            <input className={inputStyles} inputMode="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="98950 12345" aria-invalid={!!errors.phone} />
            {err("phone")}
            {err("contact")}
          </Field>
          {isEnquiry ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Event date">
                <input type="date" className={inputStyles} value={form.eventDate} onChange={(e) => set("eventDate", e.target.value)} />
              </Field>
              <Field label="Source">
                <select className={inputStyles} value={form.source} onChange={(e) => set("source", e.target.value)}>
                  <option value="">Choose…</option>
                  {[...(existing ? ["Existing client"] : []), ...sources.filter((s) => s !== "Existing client")].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </Field>
            </div>
          ) : null}

          {mode === "edit-client" ? null : (
            <button type="button" aria-expanded={more} onClick={() => setMore((m) => !m)} className="flex min-h-10 items-center gap-1.5 text-sm font-medium text-accent-text focus-visible:outline-2 focus-visible:outline-ring">
              <ChevronDown aria-hidden="true" className={cn("size-4 transition-transform", more && "rotate-180")} />{more ? "Fewer details" : "Add more details"}
            </button>
          )}

          {more ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Partner’s name"><input className={inputStyles} value={form.partnerName} onChange={(e) => set("partnerName", e.target.value)} /></Field>
                <Field label="WhatsApp number" hint="Leave empty if it’s the same as the phone.">
                  <input className={inputStyles} inputMode="tel" value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} />
                  {err("whatsapp")}
                </Field>
                <Field label="Email">
                  <input type="email" className={inputStyles} value={form.email} onChange={(e) => set("email", e.target.value)} />
                  {err("email")}
                </Field>
                <Field label="City"><input className={inputStyles} value={form.city} onChange={(e) => set("city", e.target.value)} /></Field>
                {!isEnquiry ? (
                  <Field label="Source">
                    <select className={inputStyles} value={form.source} onChange={(e) => set("source", e.target.value)}>
                      <option value="">Choose…</option>
                      {sources.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </Field>
                ) : null}
              </div>
              {isEnquiry ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Event type">
                      <select className={inputStyles} value={form.eventType} onChange={(e) => set("eventType", e.target.value)}>
                        {enquiryEventTypes.map((t) => <option key={t}>{t}</option>)}
                      </select>
                    </Field>
                    <Field label="Venue"><input className={inputStyles} value={form.venue} onChange={(e) => set("venue", e.target.value)} /></Field>
                  </div>
                  <fieldset>
                    <legend className="mb-1.5 text-xs font-medium text-text-secondary">More event dates</legend>
                    <div className="space-y-2">
                      {form.extraDates.map((d, i) => (
                        <div key={i} className="flex gap-2">
                          <input type="date" aria-label={`Extra date ${i + 1}`} className={inputStyles} value={d} onChange={(e) => set("extraDates", form.extraDates.map((x, j) => (j === i ? e.target.value : x)))} />
                          <Btn size="sm" variant="ghost" onClick={() => set("extraDates", form.extraDates.filter((_, j) => j !== i))}>Remove</Btn>
                        </div>
                      ))}
                      <Btn size="sm" variant="secondary" onClick={() => set("extraDates", [...form.extraDates, ""])}>Add a date</Btn>
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend className="mb-1.5 text-xs font-medium text-text-secondary">Services interested in</legend>
                    <div className="flex flex-wrap gap-2">
                      {enquiryServices.map((s) => {
                        const on = form.services.includes(s);
                        return (
                          <button key={s} type="button" aria-pressed={on} onClick={() => set("services", on ? form.services.filter((x) => x !== s) : [...form.services, s])} className={cn("min-h-9 rounded-full border px-3 text-xs focus-visible:outline-2 focus-visible:outline-ring", on ? "border-primary bg-selected text-foreground" : "border-border text-text-secondary hover:border-border-strong")}>{s}</button>
                        );
                      })}
                    </div>
                  </fieldset>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Budget (₹)">
                      <input className={inputStyles} inputMode="decimal" value={form.budget} onChange={(e) => set("budget", e.target.value)} placeholder="2,50,000" />
                      {err("budget")}
                    </Field>
                    <Field label="Assigned to">
                      <select className={inputStyles} value={form.assignedTo} onChange={(e) => set("assignedTo", e.target.value)}>
                        <option value="">Nobody yet</option>
                        {biz.team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                      </select>
                    </Field>
                  </div>
                  <fieldset>
                    <legend className="mb-1.5 text-xs font-medium text-text-secondary">Follow up</legend>
                    <div className="flex flex-wrap gap-2">
                      {([["", "No follow-up"], ["today", "Today"], ["tomorrow", "Tomorrow"], ["3days", "In 3 days"], ["pick", "Pick date"]] as const).map(([value, label]) => (
                        <button key={value} type="button" aria-pressed={form.followUp === value} onClick={() => set("followUp", value)} className={cn("min-h-9 rounded-full border px-3 text-xs focus-visible:outline-2 focus-visible:outline-ring", form.followUp === value ? "border-primary bg-selected text-foreground" : "border-border text-text-secondary hover:border-border-strong")}>{label}</button>
                      ))}
                    </div>
                    {form.followUp === "pick" ? (
                      <div className="mt-2">
                        <input type="date" aria-label="Follow-up date" min={biz.today} className={inputStyles} value={form.followUpDate} onChange={(e) => set("followUpDate", e.target.value)} />
                        {err("followUpDate")}
                      </div>
                    ) : form.followUp ? <p className="mt-1.5 text-[11px] text-text-muted">{formatDate(followUpDay(form.followUp, biz.today))}</p> : null}
                  </fieldset>
                </>
              ) : null}
              <Field label="Notes"><textarea className={textareaStyles} value={form.notes} onChange={(e) => set("notes", e.target.value)} /></Field>
            </div>
          ) : null}
          <button type="submit" className="sr-only">Save</button>
        </form>
      )}
    </FormPanel>
  );
}
