import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Check, Heart, Minus, Plus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { rsvpDemoRepo, randomToken } from "@/lib/repos/demo/rsvp";
import { companionLimit, deadlinePassed, emptySubmission, submissionSchema, type Submission } from "@/lib/rsvp/model";
import { CopyButton, DemoNote, ErrorNotice, Field, Loading, demoLink, inputClass, readLinkToken, useDemoLoad } from "./shared";

import { RsvpTheme } from "./RsvpTheme";

type GuestView = Awaited<ReturnType<typeof rsvpDemoRepo.guestView>>;
export function GuestForm({ view, guestToken, editToken, reload, preview = false }: { view: GuestView; guestToken?: string; editToken?: string; reload?: () => Promise<unknown>; preview?: boolean }) {
  const prefix = useId(); const s = view.settings;
  const [value, setValue] = useState<Submission>(() => { const r = view.response; return r ? { ...emptySubmission(), ...r, companions: Math.max(0, r.attendeeCount - 1), requestId: randomToken() } : { ...emptySubmission(), name: view.guest?.name ?? "", requestId: randomToken() }; });
  const [chosen, setChosen] = useState(Boolean(view.response)), [busy, setBusy] = useState(false), [error, setError] = useState(""), [result, setResult] = useState<{ token: string; status: string } | null>(null);
  const [wish, setWish] = useState(""), [wishSaved, setWishSaved] = useState(false);
  const sending = useRef(false);
  const update = <K extends keyof Submission>(key: K, next: Submission[K]) => setValue(v => ({ ...v, [key]: next }));
  const closed = deadlinePassed(s.deadline, Date.now()) && !s.acceptLate;
  const limit = companionLimit(s, view.guest ?? undefined);
  if (!s.enabled) return <div className="p-6 text-center text-sm text-text-secondary">RSVP is not enabled for this invitation.</div>;
  if (s.mode === "guest_list" && !view.guest) return <div className="p-6 text-center text-sm text-text-secondary">Please use your personal invitation link to respond.</div>;
  if (closed) return <div role="status" className="mx-auto max-w-md p-6 text-center"><h2 className="font-display text-3xl">RSVP closed</h2>{s.keepVisible ? <p className="mt-4 text-sm leading-6">{s.closedMessage}</p> : null}</div>;
  const submit = async () => {
    if (sending.current) return; setError("");
    if (!chosen) { setError("Please choose whether you will attend."); return; }
    const parsed = submissionSchema.safeParse(value); if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Please check your answers."); return; }
    sending.current = true; setBusy(true);
    try { const saved = await rsvpDemoRepo.submit(view.invitationId, parsed.data, guestToken, editToken); setResult(saved); await reload?.(); }
    catch (e) { setError(e instanceof Error ? e.message : "Your response could not be saved."); } finally { sending.current = false; setBusy(false); }
  };
  const skin = s.style === "Champagne" ? "bg-selected border-accent" : s.style === "Classic Wedding" ? "border-double border-4 bg-panel" : s.style === "Modern Editorial" ? "rounded-none border-t-4 border-t-primary bg-panel" : s.style === "Floral Romance" ? "bg-invite-canvas border-primary" : s.style === "Royal Heritage" ? "border-4 border-primary bg-panel" : s.style === "Soft Ivory" ? "bg-cream border-border" : s.style === "Contemporary Minimal" ? "rounded-none border-0 bg-panel" : "bg-panel border-border";
  return <RsvpTheme theme={view.theme}><div className="mx-auto w-full max-w-lg pb-5">
    <div className={cn("rounded-md border p-5 sm:p-7", skin)}>
      <div className="mb-6 text-center"><Heart aria-hidden="true" className="mx-auto mb-3 size-5 text-accent-text" /><h1 dir="auto" className="break-words font-display text-2xl leading-tight">{view.title}</h1><h2 className={cn("mt-3 text-4xl", s.style === "Modern Editorial" || s.style === "Contemporary Minimal" ? "font-sans text-3xl" : "font-display")}>Kindly reply</h2>{s.deadline ? <p className="mt-2 text-xs text-text-secondary">By {new Date(s.deadline).toLocaleDateString()}</p> : null}</div>
      {result ? <div role="status" className="space-y-5 text-center"><Check aria-hidden="true" className="mx-auto size-8 text-status-complete" /><p className="text-sm leading-6">{result.status === "attending" ? "Thank you for responding! Your response has been received. We look forward to celebrating together." : "Thank you for letting us know. You will be missed, and we appreciate your response."}</p><p className="text-xs text-text-secondary">Saved in this browser’s Demo.</p><CopyButton value={demoLink(view.invitationId, "guest", "edit", result.token)} label="Save this link to change your response" />
        {s.wishesEnabled ? <form className="space-y-3 border-t border-border pt-5 text-start" onSubmit={e => { e.preventDefault(); if (busy) return; setBusy(true); void rsvpDemoRepo.wish(view.invitationId, value.name, wish).then(() => setWishSaved(true), e => setError(e instanceof Error ? e.message : "Wish could not be saved.")).finally(() => setBusy(false)); }}><h3 className="font-display text-2xl">Leave a public wish</h3><p className="text-xs text-text-secondary">Wishes are reviewed by the hosts before any public display.</p>{wishSaved ? <p role="status">Your Demo wish is awaiting approval.</p> : <><Field label="Your wish"><textarea required maxLength={2000} dir="auto" className={inputClass} value={wish} onChange={e => setWish(e.target.value)} /></Field><Button disabled={busy} type="submit">Leave a wish</Button></>}</form> : null}
      </div> : <form className="space-y-5" onSubmit={e => { e.preventDefault(); void submit(); }} aria-describedby={`${prefix}-privacy`}>
        <Field label="Your name"><input autoComplete="name" dir="auto" required maxLength={150} className={inputClass} value={value.name} onChange={e => update("name", e.target.value)} /></Field>
        {s.fields.includes("Phone") ? <Field label="Phone (optional)"><input autoComplete="tel" type="tel" maxLength={40} className={inputClass} value={value.phone} onChange={e => update("phone", e.target.value)} /></Field> : null}
        {s.fields.includes("Email") ? <Field label="Email (optional)"><input autoComplete="email" type="email" maxLength={254} className={inputClass} value={value.email} onChange={e => update("email", e.target.value)} /></Field> : null}
        <fieldset><legend className="mb-2 text-sm text-text-secondary">Will you be joining us?</legend><div className="grid gap-2 sm:grid-cols-2">{(["attending", "declining"] as const).map(status => <Button key={status} type="button" variant="outline" aria-pressed={chosen && value.status === status} className={cn("h-auto min-h-12 whitespace-normal px-3 py-3 leading-5", chosen && value.status === status && "border-primary bg-selected")} onClick={() => { update("status", status); setChosen(true); }}>{status === "attending" ? s.acceptLabel : s.declineLabel}</Button>)}</div></fieldset>
        {chosen && value.status === "attending" ? <>
          {s.perEvent ? <fieldset><legend className="text-sm text-text-secondary">Which celebrations will you attend?</legend>{s.events.filter(e => !view.guest || view.guest.eventIds.includes(e.id)).map(event => {
            const remaining = view.availability[event.id]; const unavailable = !event.enabled || (!s.acceptLate && deadlinePassed(event.deadline, Date.now())) || (remaining !== null && remaining !== undefined && remaining < value.companions + 1);
            return <label key={event.id} className="flex min-h-11 items-center gap-3 py-2 text-sm"><input type="checkbox" disabled={unavailable} checked={!unavailable && value.eventIds.includes(event.id)} onChange={e => update("eventIds", e.target.checked ? [...value.eventIds, event.id] : value.eventIds.filter(id => id !== event.id))} /><span dir="auto">{event.name}{unavailable ? <span className="text-text-secondary"> · {remaining === 0 ? "Full" : "Closed / not enough places"}</span> : null}</span></label>;
          })}</fieldset> : null}
          {s.fields.includes("Companions") && limit > 0 ? <div><p className="mb-2 text-sm text-text-secondary">Accompanying guests · up to {limit}</p><div className="flex items-center gap-4"><Button type="button" variant="outline" size="icon" aria-label="Remove accompanying guest" disabled={value.companions === 0} onClick={() => setValue(v => ({ ...v, companions: v.companions - 1, companionNames: v.companionNames.slice(0, -1) }))}><Minus /></Button><output aria-live="polite" className="min-w-5 text-center">{value.companions}</output><Button type="button" variant="outline" size="icon" aria-label="Add accompanying guest" disabled={value.companions >= limit} onClick={() => setValue(v => ({ ...v, companions: v.companions + 1, companionNames: [...v.companionNames, ""] }))}><Plus /></Button></div></div> : null}
          {s.fields.includes("Companion names") ? Array.from({ length: value.companions }, (_, i) => <Field key={i} label={`Accompanying guest ${i + 1}`}><input required dir="auto" maxLength={150} className={inputClass} value={value.companionNames[i] ?? ""} onChange={e => update("companionNames", Array.from({ length: value.companions }, (_, j) => j === i ? e.target.value : value.companionNames[j] ?? ""))} /></Field>) : null}
          {(["Dietary needs", "Accessibility needs"] as const).filter(f => s.fields.includes(f)).map(f => <Field key={f} label={`${f} (optional)`}><textarea dir="auto" maxLength={500} className={inputClass} value={f === "Dietary needs" ? value.dietary : value.accessibility} onChange={e => update(f === "Dietary needs" ? "dietary" : "accessibility", e.target.value)} /></Field>)}
          {s.questions.map(q => { const answer = value.answers[q.id] ?? ""; const set = (a: string | string[]) => update("answers", { ...value.answers, [q.id]: a });
            return <fieldset key={q.id}><legend className="mb-1 text-sm text-text-secondary">{q.title}{q.required ? " *" : " (optional)"}</legend>{q.description ? <p className="mb-2 text-xs text-text-secondary">{q.description}</p> : null}
              {q.type === "multiple" ? q.options.map(option => <label key={option} className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={Array.isArray(answer) && answer.includes(option)} onChange={e => { const values = Array.isArray(answer) ? answer : []; set(e.target.checked ? [...values, option] : values.filter(a => a !== option)); }} />{option}</label>) : ["single", "dropdown", "yesno"].includes(q.type) ? <select aria-label={q.title} required={q.required} className={inputClass} value={String(answer)} onChange={e => set(e.target.value)}><option value="">Select…</option>{(q.type === "yesno" ? ["Yes", "No"] : q.options).map(o => <option key={o}>{o}</option>)}</select> : <input aria-label={q.title} type={q.type === "number" ? "number" : "text"} dir="auto" required={q.required} maxLength={500} className={inputClass} value={String(answer)} onChange={e => set(e.target.value)} />}
            </fieldset>;
          })}
        </> : null}
        {s.fields.includes("Message to the couple") ? <Field label="Message to the couple (private, optional)"><textarea dir="auto" maxLength={2000} className={inputClass} value={value.message} onChange={e => update("message", e.target.value)} /></Field> : null}
        <div className="hidden" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={value.honeypot} onChange={e => update("honeypot", e.target.value)} /></label></div>
        <Button className="w-full" type="submit" disabled={busy || preview}>{preview ? "Preview only" : busy ? "Saving…" : view.response ? "Update response" : "Send response"}</Button>
      </form>}
      {error ? <div className="mt-4"><ErrorNotice error={error} /></div> : null}
    </div>
    <p id={`${prefix}-privacy`} className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-text-secondary"><ShieldCheck aria-hidden="true" className="size-4 shrink-0" />Your details are shared only with the hosts.</p>
    {view.wishes.length ? <section className="mt-8 space-y-4"><h3 className="text-center font-display text-3xl">Guest wishes</h3>{view.wishes.map((w, i) => <blockquote key={i} className="border-b border-border pb-4 text-sm"><p dir="auto" className="break-words">{w.message}</p><footer dir="auto" className="mt-2 text-text-secondary">{w.name}</footer></blockquote>)}</section> : null}
  </div></RsvpTheme>;
}
export function GuestDemoPage({ id }: { id: string }) {
  const [linkVersion, setLinkVersion] = useState(0);
  useEffect(() => { const changed = () => setLinkVersion(v => v + 1); window.addEventListener("hashchange", changed); return () => window.removeEventListener("hashchange", changed); }, []);
  const load = useCallback(() => rsvpDemoRepo.guestView(id, readLinkToken("guest"), readLinkToken("edit")), [id, linkVersion]);
  const { data, error, busy, refresh } = useDemoLoad(load);
  const guestToken = typeof window === "undefined" ? undefined : readLinkToken("guest"), editToken = typeof window === "undefined" ? undefined : readLinkToken("edit");
  return <div className="min-h-screen bg-invite-canvas text-foreground"><DemoNote /><main aria-label="Guest RSVP" className="mx-auto max-w-xl p-4 sm:py-10">{busy && !data ? <Loading /> : error ? <ErrorNotice error={error} retry={() => void refresh()} /> : data ? <GuestForm key={linkVersion} view={data} {...(guestToken ? { guestToken } : {})} {...(editToken ? { editToken } : {})} /> : null}</main></div>;
}