import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Plus, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";

import { useBusiness } from "@/components/business/BusinessStore";
import { Btn, Field, inputStyles, textareaStyles } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { formatDay, formatTime, type Day } from "@/lib/business/dates";
import { canSeeMoney, eventTypes, findClients, overlapsOn, pickableStatuses, projectsForClient, type BookingLine, type BookingStatus } from "@/lib/business/model";
import { formatMoney, parseMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { coupleName, formatShortDate } from "@/lib/workspace-model";

import { BizSheet } from "./BizSheet";

const blankLine = (date: Day): BookingLine => ({ type: "Wedding", date, time: "", venue: "" });

export function QuickBookSheet({ open, onOpenChange, date, onSaved }: { open: boolean; onOpenChange: (open: boolean) => void; date: Day; onSaved: (date: Day) => void }) {
  const biz = useBusiness();
  const { projects } = useWorkspace();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [clientId, setClientId] = useState<string | undefined>();
  const [projectId, setProjectId] = useState<string | undefined>();
  const [lines, setLines] = useState<BookingLine[]>([blankLine(date)]);
  const [status, setStatus] = useState<BookingStatus>("Booked");
  const [more, setMore] = useState(false);
  const [pkg, setPkg] = useState("");
  const [price, setPrice] = useState("");
  const [advance, setAdvance] = useState("");
  const [team, setTeam] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(""); setPhone(""); setClientId(undefined); setProjectId(undefined);
    setLines([blankLine(date)]); setStatus("Booked"); setMore(false);
    setPkg(""); setPrice(""); setAdvance(""); setTeam([]); setNotes(""); setTried(false);
  }, [open, date]);

  const client = biz.clients.find((c) => c.id === clientId);
  const clientMatches = useMemo(() => (clientId ? [] : findClients(biz.clients, name.length >= 2 ? name : phone)), [biz.clients, clientId, name, phone]);
  const projectMatches = useMemo(() => {
    const q = name.trim().toLocaleLowerCase();
    if (clientId || q.length < 2) return [];
    return projects.filter((p) => p.status !== "Archived" && coupleName(p).toLocaleLowerCase().includes(q)).slice(0, 4);
  }, [projects, name, clientId]);
  const clientProjects = client ? projectsForClient(projects, client.id) : [];
  const linkedProject = projectId ? projects.find((p) => p.id === projectId) : undefined;
  const linkable = linkedProject && !clientProjects.some((p) => p.id === linkedProject.id) ? [linkedProject, ...clientProjects] : clientProjects;

  const money = canSeeMoney(biz.viewer);
  const priceMinor = parseMoney(price, biz.currency);
  const advanceMinor = parseMoney(advance, biz.currency);
  const moneyError = Number.isNaN(priceMinor) || Number.isNaN(advanceMinor);
  const nameError = tried && !name.trim() ? "Add the client or couple name." : "";
  const lineErrors = lines.map((l) => (tried && (!l.type.trim() ? "Pick an event type." : !l.date ? "Pick a date." : "")) || "");

  const pickClient = (id: string) => {
    const c = biz.clients.find((x) => x.id === id);
    if (!c) return;
    setClientId(c.id);
    setName(c.name);
    if (c.phone) setPhone(c.phone);
    const own = projectsForClient(projects, c.id);
    setProjectId(own[0]?.id);
  };
  const pickProject = (id: string) => {
    const p = projects.find((x) => x.id === id);
    if (!p) return;
    setProjectId(p.id);
    setName(coupleName(p));
    if (p.clientId) {
      const c = biz.clients.find((x) => x.id === p.clientId);
      if (c) { setClientId(c.id); if (c.phone) setPhone(c.phone); }
    }
  };
  const unlink = () => { setClientId(undefined); setProjectId(undefined); };

  const setLine = (i: number, patch: Partial<BookingLine>) => setLines((list) => list.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  const save = () => {
    setTried(true);
    if (!name.trim() || lines.some((l) => !l.type.trim() || !l.date) || moneyError) return;
    const result = biz.quickBook({
      ...(clientId ? { clientId } : {}),
      ...(projectId ? { projectId } : {}),
      clientName: name,
      phone,
      lines,
      status,
      terms: { packageName: pkg, agreedPriceMinor: money ? (priceMinor ?? null) : null, advanceMinor: money ? (advanceMinor ?? null) : null },
      team,
      notes,
    });
    if (!result) return;
    toast.success(lines.length > 1 ? `${lines.length} dates saved for ${name.trim()}` : `Booking saved for ${name.trim()}`);
    onSaved(lines[0]?.date ?? date);
    onOpenChange(false);
  };

  return (
    <BizSheet
      open={open}
      onOpenChange={onOpenChange}
      title="New booking"
      description="Only name, event type and date are needed."
      footer={<><Btn variant="secondary" className="flex-1" onClick={() => onOpenChange(false)}>Cancel</Btn><Btn className="flex-1" onClick={save}>Save booking</Btn></>}
    >
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div className="grid gap-1.5">
          <Field label="Client or couple name">
            <input autoFocus value={name} onChange={(e) => { setName(e.target.value); if (clientId) unlink(); }} placeholder="e.g. Aisha & Fahad" className={cn(inputStyles, nameError && "border-destructive")} aria-invalid={!!nameError} />
          </Field>
          {nameError ? <p className="text-xs text-destructive">{nameError}</p> : null}
          {client ? (
            <p className="flex items-center gap-2 text-xs text-text-secondary">
              <UserRound aria-hidden="true" className="size-3.5" strokeWidth={1.7} /> Linked to existing client <span className="font-medium text-foreground">{client.name}</span>
              <button type="button" onClick={unlink} className="ml-auto min-h-9 px-1 text-xs text-text-secondary underline underline-offset-2 hover:text-foreground">Unlink</button>
            </p>
          ) : null}
          {clientMatches.length || projectMatches.length ? (
            <ul aria-label="Existing matches" className="grid gap-1 rounded-xl border border-border p-1">
              {clientMatches.map((c) => (
                <li key={c.id}><button type="button" onClick={() => pickClient(c.id)} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 text-left text-sm hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring"><span className="truncate">{c.name}</span><span className="shrink-0 text-xs text-text-muted">Client{c.phone ? ` · ${c.phone}` : ""}</span></button></li>
              ))}
              {projectMatches.map((p) => (
                <li key={p.id}><button type="button" onClick={() => pickProject(p.id)} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 text-left text-sm hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring"><span className="truncate">{coupleName(p)}</span><span className="shrink-0 text-xs text-text-muted">Project · {formatShortDate(p.date)}</span></button></li>
              ))}
            </ul>
          ) : null}
        </div>

        <Field label="Phone (optional)">
          <input type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91" className={inputStyles} />
        </Field>

        {linkable.length ? (
          <fieldset className="grid gap-1.5">
            <legend className="mb-1.5 text-xs font-medium text-text-secondary">Wedding project</legend>
            {linkable.map((p) => (
              <label key={p.id} className="flex min-h-11 items-center gap-3 rounded-xl border border-border px-3 text-sm has-[:checked]:border-primary">
                <input type="radio" name="project" checked={projectId === p.id} onChange={() => setProjectId(p.id)} className="accent-[var(--primary)]" />
                <span className="truncate">Add to {coupleName(p)}</span><span className="ml-auto shrink-0 text-xs text-text-muted">{formatShortDate(p.date)}</span>
              </label>
            ))}
            <label className="flex min-h-11 items-center gap-3 rounded-xl border border-border px-3 text-sm has-[:checked]:border-primary">
              <input type="radio" name="project" checked={!projectId} onChange={() => setProjectId(undefined)} className="accent-[var(--primary)]" />
              New wedding project
            </label>
          </fieldset>
        ) : null}

        <div className="grid gap-3">
          {lines.map((line, i) => {
            const clash = line.date ? overlapsOn(biz.entries, line.date) : [];
            const sameForm = lines.filter((l, j) => j !== i && l.date && l.date === line.date).length;
            return (
              <fieldset key={i} className="grid gap-3 rounded-xl border border-border p-3">
                <legend className="px-1 text-xs font-medium text-text-secondary">{i === 0 ? "Event" : `Function ${i + 1}`}</legend>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Event type">
                    <input list="ds-event-types" value={line.type} onChange={(e) => setLine(i, { type: e.target.value })} className={cn(inputStyles, lineErrors[i] && !line.type.trim() && "border-destructive")} />
                  </Field>
                  <Field label="Date">
                    <input type="date" required value={line.date} onChange={(e) => setLine(i, { date: e.target.value })} className={cn(inputStyles, lineErrors[i] && !line.date && "border-destructive")} />
                  </Field>
                  <Field label="Time (optional)">
                    <input type="time" value={line.time} onChange={(e) => setLine(i, { time: e.target.value })} className={inputStyles} />
                  </Field>
                  <Field label="Venue (optional)">
                    <input value={line.venue} onChange={(e) => setLine(i, { venue: e.target.value })} className={inputStyles} />
                  </Field>
                </div>
                {lineErrors[i] ? <p className="text-xs text-destructive">{lineErrors[i]}</p> : null}
                {clash.length || sameForm ? (
                  <div role="status" className="flex gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs text-text-secondary">
                    <AlertTriangle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-status-warning" strokeWidth={1.8} />
                    <div>
                      <p className="font-medium text-foreground">Also on {formatDay(line.date, { day: "numeric", month: "short" })}</p>
                      <ul>{clash.map((c) => <li key={c.id}>{c.couple} · {c.type}{c.time ? ` · ${formatTime(c.time)}` : ""} ({c.status})</li>)}</ul>
                      {sameForm ? <p>Another function in this booking is on the same day.</p> : null}
                      <p className="mt-0.5 text-text-muted">You can still save.</p>
                    </div>
                  </div>
                ) : null}
                {lines.length > 1 ? (
                  <button type="button" onClick={() => setLines((list) => list.filter((_, j) => j !== i))} className="inline-flex min-h-9 w-fit items-center gap-1.5 text-xs text-text-secondary hover:text-foreground">
                    <Trash2 aria-hidden="true" className="size-3.5" strokeWidth={1.7} /> Remove this function
                  </button>
                ) : null}
              </fieldset>
            );
          })}
          <datalist id="ds-event-types">{eventTypes.map((t) => <option key={t} value={t} />)}</datalist>
          <Btn variant="secondary" size="sm" className="w-fit" onClick={() => setLines((list) => [...list, { ...blankLine(""), type: "" }])}>
            <Plus aria-hidden="true" /> Add function
          </Btn>
        </div>

        <fieldset>
          <legend className="mb-1.5 text-xs font-medium text-text-secondary">Status</legend>
          <div className="flex flex-wrap gap-1.5">
            {pickableStatuses.map((s) => (
              <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)} className={cn("min-h-9 rounded-full border px-3 text-xs", status === s ? "border-primary bg-selected text-foreground" : "border-border text-text-secondary hover:border-border-strong")}>{s}</button>
            ))}
          </div>
          <p className="mt-1.5 text-[11px] text-text-muted">A booking can be confirmed without an advance.</p>
        </fieldset>

        <button type="button" aria-expanded={more} onClick={() => setMore((v) => !v)} className="min-h-9 w-fit text-xs font-medium text-text-secondary underline underline-offset-2 hover:text-foreground">
          {more ? "Fewer details" : "More details (package, price, team, notes)"}
        </button>
        {more ? (
          <div className="grid gap-4">
            <Field label="Package or service">
              <input value={pkg} onChange={(e) => setPkg(e.target.value)} className={inputStyles} />
            </Field>
            {money ? (
              <div className="grid grid-cols-2 gap-3">
                <Field label={`Agreed price (${biz.currency})`} {...(priceMinor && !Number.isNaN(priceMinor) ? { hint: formatMoney(priceMinor, biz.currency) } : {})}>
                  <input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} className={cn(inputStyles, Number.isNaN(priceMinor) && "border-destructive")} />
                </Field>
                <Field label={`Advance (${biz.currency})`} hint={advanceMinor && !Number.isNaN(advanceMinor) ? formatMoney(advanceMinor, biz.currency) : "Noted only, not a payment record"}>
                  <input inputMode="decimal" value={advance} onChange={(e) => setAdvance(e.target.value)} className={cn(inputStyles, Number.isNaN(advanceMinor) && "border-destructive")} />
                </Field>
              </div>
            ) : null}
            {moneyError ? <p className="text-xs text-destructive">Amounts can only contain numbers.</p> : null}
            <fieldset>
              <legend className="mb-1.5 text-xs font-medium text-text-secondary">Team</legend>
              <div className="flex flex-wrap gap-1.5">
                {biz.team.map((m) => (
                  <button key={m.id} type="button" aria-pressed={team.includes(m.id)} onClick={() => setTeam((t) => (t.includes(m.id) ? t.filter((x) => x !== m.id) : [...t, m.id]))} className={cn("min-h-9 rounded-full border px-3 text-xs", team.includes(m.id) ? "border-primary bg-selected text-foreground" : "border-border text-text-secondary hover:border-border-strong")}>{m.name}</button>
                ))}
              </div>
            </fieldset>
            <Field label="Notes">
              <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className={textareaStyles} />
            </Field>
          </div>
        ) : null}
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
    </BizSheet>
  );
}
