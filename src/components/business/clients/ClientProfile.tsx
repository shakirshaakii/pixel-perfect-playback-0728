/** One client's page: who they are, their enquiries and follow-ups, weddings, notes and history. */
import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarPlus, Check, MessageCircle, NotebookPen, Pencil, Phone, Plus, UserRound } from "lucide-react";
import { toast } from "sonner";

import { useBusiness } from "@/components/business/BusinessStore";
import { useBusinessUi } from "@/components/business/frame/BusinessUi";
import { RecordHeader, RecordSection, SampleTag, StagePill } from "@/components/business/parts";
import { Btn, EmptyState, Field, inputStyles, Modal, Skeleton, textareaStyles } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { clientName, clientPhone, clientPhoneLabel, enquiryStages, followUpDay, followUpTypeLabels, followUpTypes, type Enquiry, type EnquiryStage, type FollowUpType } from "@/lib/business/crm";
import { todayIn } from "@/lib/business/dates";
import { formatDate, formatINR, formatPhone, telLink, whatsappLink } from "@/lib/business/format";
import { coupleName } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

export function ClientProfile({ id }: { id: string }) {
  const biz = useBusiness();
  const ws = useWorkspace();
  const ui = useBusinessUi();
  const [note, setNote] = useState<string | null>(null);
  const client = biz.clients.find((c) => c.id === id);
  const enquiries = useMemo(() => biz.enquiries.filter((e) => e.clientId === id).sort((a, b) => b.createdAt - a.createdAt), [biz.enquiries, id]);
  const projects = useMemo(() => ws.projects.filter((p) => p.clientId === id), [ws.projects, id]);
  const entries = useMemo(() => biz.entries.filter((e) => projects.some((p) => p.id === e.projectId)), [biz.entries, projects]);
  const history = useMemo(() => biz.audit.filter((a) => a.clientId === id || (a.entity === "booking" && entries.some((e) => e.id === a.entityId))), [biz.audit, id, entries]);
  const notes = history.filter((a) => a.action === "note" || a.action === "whatsapp-opened");

  if (biz.status === "loading") return <div aria-busy="true" aria-label="Loading client" className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-64" /></div>;
  if (biz.status === "error") {
    return <div role="alert" className="py-16 text-center"><p className="text-sm text-foreground">This client couldn’t load.</p><Btn className="mt-4" variant="secondary" onClick={biz.retry}>Retry</Btn></div>;
  }
  if (!client) {
    return (
      <EmptyState icon={UserRound} title="Client not found" body="They may have been removed, or the link is from another studio." action={<Btn asChild variant="secondary"><Link to="/business/clients">Back to Enquiries & Clients</Link></Btn>} />
    );
  }

  const phone = clientPhone(client);
  const wa = client.whatsappE164 || phone;
  const latest = enquiries[0];
  const name = clientName(client);
  const saveNote = async () => {
    const text = (note ?? "").trim();
    if (!text) return;
    try {
      await biz.addNote(client.id, text);
      setNote(null);
      toast.success("Note added");
    } catch {
      toast.error("That couldn’t be saved. Please try again.");
    }
  };
  const sections = [
    { id: "overview", label: "Overview" },
    { id: "enquiries", label: "Enquiries and follow-ups" },
    ...(projects.length ? [{ id: "projects", label: "Weddings and events" }] : []),
    { id: "communication", label: "Communication" },
    ...(history.length ? [{ id: "history", label: "History" }] : []),
  ];

  return (
    <div className="mx-auto max-w-[1000px]">
      <RecordHeader
        back={{ to: "/business/clients", label: "Enquiries & Clients" }}
        title={name}
        tags={<>{latest ? <StagePill stage={latest.stage} /> : null}{client.isSample ? <SampleTag /> : null}</>}
        facts={<>{phone ? <span>{formatPhone(phone)}</span> : client.phone ? <span>{client.phone}</span> : null}{latest?.eventDates[0] ? <span>{latest.eventType} · {formatDate(latest.eventDates[0])}</span> : null}{client.city ? <span>{client.city}</span> : null}</>}
        actions={
          <>
            {phone ? <Btn asChild size="sm" variant="secondary"><a href={telLink(phone)}><Phone aria-hidden="true" />Call</a></Btn> : null}
            {wa ? <Btn asChild size="sm" variant="secondary"><a href={whatsappLink(wa, `Hi ${client.name.split(/\s*&\s*/)[0] ?? ""},`)} target="_blank" rel="noreferrer" onClick={() => biz.logWhatsApp(client.id, "")}><MessageCircle aria-hidden="true" />WhatsApp</a></Btn> : null}
            <Btn size="sm" variant="secondary" onClick={() => setNote("")}><NotebookPen aria-hidden="true" />Add note</Btn>
            <Btn size="sm" variant="secondary" onClick={() => ui.openForm({ mode: "enquiry", clientId: client.id })}><Plus aria-hidden="true" />New enquiry</Btn>
            <Btn size="sm" variant="ghost" onClick={() => ui.openForm({ mode: "edit-client", clientId: client.id })}><Pencil aria-hidden="true" />Edit details</Btn>
          </>
        }
      />
      <nav aria-label="On this page" className="-mx-1 mb-2 flex gap-1 overflow-x-auto px-1">
        {sections.map((s) => <a key={s.id} href={`#${s.id}`} className="min-h-9 shrink-0 rounded-full px-3 py-2 text-xs text-text-secondary hover:bg-selected hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">{s.label}</a>)}
      </nav>

      <RecordSection id="overview" title="Overview">
        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
          <Fact label="Phone" value={clientPhoneLabel(client)} />
          <Fact label="WhatsApp" value={client.whatsappE164 ? formatPhone(client.whatsappE164) : ""} />
          <Fact label="Email" value={client.email ?? ""} />
          <Fact label="City" value={client.city ?? ""} />
          <Fact label="Source" value={client.source ?? latest?.source ?? ""} />
          <Fact label="Client since" value={formatDate(todayIn(biz.timezone, client.createdAt))} />
        </dl>
        {client.notes ? <p className="mt-4 text-sm whitespace-pre-line text-text-secondary">{client.notes}</p> : null}
      </RecordSection>

      <RecordSection id="enquiries" title="Enquiries and follow-ups" action={<Btn size="sm" variant="ghost" onClick={() => ui.openForm({ mode: "enquiry", clientId: client.id })}><Plus aria-hidden="true" />Add enquiry</Btn>}>
        {enquiries.length === 0 ? (
          <p className="text-sm text-text-secondary">No enquiries yet. When they ask about a date, add it here so it’s never typed twice.</p>
        ) : (
          <ul className="space-y-3">{enquiries.map((e) => <EnquiryCard key={e.id} enquiry={e} />)}</ul>
        )}
      </RecordSection>

      {projects.length ? (
        <RecordSection id="projects" title="Weddings and events">
          <ul className="space-y-3">
            {projects.map((p) => {
              const days = entries.filter((e) => e.projectId === p.id);
              return (
                <li key={p.id} className="rounded-xl border border-border p-3">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                    <p className="truncate text-sm font-medium text-foreground">{coupleName(p)}</p>
                    <Btn asChild size="sm" variant="ghost"><Link to="/workspace/event/$id" params={{ id: p.id }}>Open wedding</Link></Btn>
                  </div>
                  {days.length ? (
                    <ul className="mt-2 space-y-1 text-xs text-text-secondary">
                      {days.map((d) => <li key={d.id}><Link to="/business/calendar" search={{ view: "day", date: d.date }} className="hover:text-foreground hover:underline">{d.type} · {formatDate(d.date)}{d.venue ? ` · ${d.venue}` : ""} · {d.status}</Link></li>)}
                    </ul>
                  ) : <p className="mt-1 text-xs text-text-secondary">No shoot days on the calendar yet.</p>}
                </li>
              );
            })}
          </ul>
        </RecordSection>
      ) : null}

      <RecordSection id="communication" title="Communication" action={<Btn size="sm" variant="ghost" onClick={() => setNote("")}><NotebookPen aria-hidden="true" />Add note</Btn>}>
        {notes.length === 0 ? (
          <p className="text-sm text-text-secondary">Notes from calls and meetings, and every WhatsApp you open from here, are kept in this list.</p>
        ) : (
          <ol className="space-y-3">
            {notes.map((n) => (
              <li key={n.id} className="text-sm">
                <p className="whitespace-pre-line text-foreground">{n.action === "whatsapp-opened" ? "WhatsApp opened (sent from your phone, not tracked)" : n.summary}</p>
                <p className="mt-0.5 text-[11px] text-text-muted">{new Date(n.at).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: biz.timezone })}{biz.team.find((m) => m.id === n.actorId) ? ` · ${biz.team.find((m) => m.id === n.actorId)?.name}` : ""}</p>
              </li>
            ))}
          </ol>
        )}
      </RecordSection>

      {history.length ? (
        <RecordSection id="history" title="History">
          <ol className="space-y-2">
            {history.filter((h) => h.action !== "note").slice(0, 50).map((h) => (
              <li key={h.id} className="grid grid-cols-[110px_minmax(0,1fr)] gap-3 text-xs">
                <span className="text-text-muted">{new Date(h.at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: biz.timezone })}</span>
                <span className="text-text-secondary">{h.summary ?? `Booking ${h.action}`}</span>
              </li>
            ))}
          </ol>
        </RecordSection>
      ) : null}

      <Modal open={note !== null} onOpenChange={(o) => !o && setNote(null)} title="Add note" description={`Saved on ${name}’s record with today’s date.`} footer={<><Btn variant="secondary" onClick={() => setNote(null)}>Cancel</Btn><Btn disabled={!note?.trim()} onClick={() => void saveNote()}>Save note</Btn></>}>
        <Field label="Note"><textarea autoFocus className={textareaStyles} value={note ?? ""} onChange={(e) => setNote(e.target.value)} placeholder="Called — they want candid + drone, will confirm the reception date." /></Field>
      </Modal>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-text-secondary">{label}</dt>
      <dd className="mt-0.5 truncate text-foreground">{value || "—"}</dd>
    </div>
  );
}

function EnquiryCard({ enquiry }: { enquiry: Enquiry }) {
  const biz = useBusiness();
  const [lost, setLost] = useState<string | null>(null);
  const [pick, setPick] = useState<{ dueOn: string; type: FollowUpType; note: string } | null>(null);
  const [doneId, setDoneId] = useState<{ id: string; note: string } | null>(null);
  const followUps = biz.followUps.filter((f) => f.enquiryId === enquiry.id).sort((a, b) => a.dueOn.localeCompare(b.dueOn));
  const open = followUps.filter((f) => f.doneAt === null);
  const done = followUps.filter((f) => f.doneAt !== null);
  const assigned = enquiry.assignedTo ? biz.team.find((m) => m.id === enquiry.assignedTo)?.name : "";
  const fail = () => toast.error("That couldn’t be saved. Please try again.");

  const stage = (to: EnquiryStage) => {
    if (to === "Not Converted") return setLost("");
    void biz.changeStage(enquiry.id, to).then(() => toast.success(`Moved to ${to}`), fail);
  };
  const schedule = (dueOn: string, type: FollowUpType = "call", note = "") =>
    void biz.scheduleFollowUp({ enquiryId: enquiry.id, dueOn, type, note }).then(() => toast.success(`Follow-up set for ${formatDate(dueOn)}`), fail);

  return (
    <li className="rounded-xl border border-border p-4">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">{enquiry.eventType || "Enquiry"}{enquiry.eventDates.length ? ` · ${enquiry.eventDates.map(formatDate).join(", ")}` : " · date not set"}</p>
          <p className="mt-0.5 text-xs text-text-secondary">{[enquiry.venue, enquiry.city, enquiry.source && `via ${enquiry.source}`, assigned && `with ${assigned}`, `added ${formatDate(todayIn(biz.timezone, enquiry.createdAt))}`].filter(Boolean).join(" · ")}</p>
          {enquiry.services.length || enquiry.budgetPaise !== null ? <p className="mt-1 text-xs text-text-secondary">{[enquiry.services.join(", "), enquiry.budgetPaise !== null ? `Budget ${formatINR(enquiry.budgetPaise)}` : ""].filter(Boolean).join(" · ")}</p> : null}
          {enquiry.stage === "Not Converted" && enquiry.notConvertedReason ? <p className="mt-1 text-xs text-text-secondary">Reason: {enquiry.notConvertedReason}</p> : null}
          {enquiry.notes ? <p className="mt-1 text-xs whitespace-pre-line text-text-secondary">{enquiry.notes}</p> : null}
        </div>
        <label className="block">
          <span className="sr-only">Stage</span>
          <select value={enquiry.stage} onChange={(e) => stage(e.target.value as EnquiryStage)} className="h-9 rounded-full border border-border bg-panel px-3 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring">
            {enquiryStages.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
      </div>

      <div className="mt-3 border-t border-border pt-3">
        {open.length ? (
          <ul className="mb-2 space-y-1.5">
            {open.map((f) => (
              <li key={f.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-sm">
                <span className={cn("min-w-0 truncate", f.dueOn < biz.today ? "text-destructive" : "text-foreground")}>
                  {followUpTypeLabels[f.type]} · {f.dueOn === biz.today ? "today" : formatDate(f.dueOn)}{f.dueOn < biz.today ? " (overdue)" : ""}{f.note ? ` · ${f.note}` : ""}
                </span>
                <Btn size="sm" variant="secondary" onClick={() => setDoneId({ id: f.id, note: "" })}><Check aria-hidden="true" />Done</Btn>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-text-secondary">{open.length ? "Another follow-up:" : "Follow up:"}</span>
          <Btn size="sm" variant="ghost" onClick={() => schedule(followUpDay("today", biz.today))}>Today</Btn>
          <Btn size="sm" variant="ghost" onClick={() => schedule(followUpDay("tomorrow", biz.today))}>Tomorrow</Btn>
          <Btn size="sm" variant="ghost" onClick={() => schedule(followUpDay("3days", biz.today))}>In 3 days</Btn>
          <Btn size="sm" variant="ghost" onClick={() => setPick({ dueOn: "", type: "call", note: "" })}><CalendarPlus aria-hidden="true" />Pick date</Btn>
        </div>
        {done.length ? (
          <details className="mt-2 text-xs text-text-secondary">
            <summary className="cursor-pointer py-1">{done.length} done</summary>
            <ul className="mt-1 space-y-1">{done.map((f) => <li key={f.id}>{followUpTypeLabels[f.type]} · {formatDate(f.dueOn)}{f.doneNote ? ` — ${f.doneNote}` : ""}</li>)}</ul>
          </details>
        ) : null}
      </div>

      <Modal open={lost !== null} onOpenChange={(o) => !o && setLost(null)} title="Mark as not converted" description="Optional: why didn’t it go ahead?" footer={<><Btn variant="secondary" onClick={() => setLost(null)}>Cancel</Btn><Btn onClick={() => { const r = lost ?? ""; setLost(null); void biz.changeStage(enquiry.id, "Not Converted", r).then(() => toast.success("Marked as not converted"), fail); }}>Save</Btn></>}>
        <Field label="Reason (optional)"><input className={inputStyles} value={lost ?? ""} onChange={(e) => setLost(e.target.value)} /></Field>
      </Modal>
      <Modal open={pick !== null} onOpenChange={(o) => !o && setPick(null)} title="Schedule a follow-up" footer={<><Btn variant="secondary" onClick={() => setPick(null)}>Cancel</Btn><Btn disabled={!pick?.dueOn} onClick={() => { if (!pick) return; const p = pick; setPick(null); schedule(p.dueOn, p.type, p.note); }}>Save</Btn></>}>
        <div className="space-y-3">
          <Field label="Date"><input type="date" min={biz.today} className={inputStyles} value={pick?.dueOn ?? ""} onChange={(e) => setPick((p) => (p ? { ...p, dueOn: e.target.value } : p))} /></Field>
          <Field label="How">
            <select className={inputStyles} value={pick?.type ?? "call"} onChange={(e) => setPick((p) => (p ? { ...p, type: e.target.value as FollowUpType } : p))}>
              {followUpTypes.map((t) => <option key={t} value={t}>{followUpTypeLabels[t]}</option>)}
            </select>
          </Field>
          <Field label="Note (optional)"><input className={inputStyles} value={pick?.note ?? ""} onChange={(e) => setPick((p) => (p ? { ...p, note: e.target.value } : p))} /></Field>
        </div>
      </Modal>
      <Modal open={doneId !== null} onOpenChange={(o) => !o && setDoneId(null)} title="Mark follow-up done" description="Add what happened, and set the next one if needed." footer={<>
        <Btn variant="secondary" onClick={() => { if (!doneId) return; const d = doneId; setDoneId(null); void biz.completeFollowUp(d.id, d.note).then(() => { schedule(followUpDay("3days", biz.today)); }, fail); }}>Done + follow up in 3 days</Btn>
        <Btn onClick={() => { if (!doneId) return; const d = doneId; setDoneId(null); void biz.completeFollowUp(d.id, d.note).then(() => toast.success("Follow-up done"), fail); }}>Done</Btn>
      </>}>
        <Field label="What happened? (optional)"><textarea className={textareaStyles} value={doneId?.note ?? ""} onChange={(e) => setDoneId((d) => (d ? { ...d, note: e.target.value } : d))} /></Field>
      </Modal>
    </li>
  );
}
