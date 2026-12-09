/** Enquiries & Clients: one list of every couple and enquiry, with stages, follow-ups and filters. */
import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { MessageCircle, MoreHorizontal, Phone, Plus, SlidersHorizontal, Users, X } from "lucide-react";
import { toast } from "sonner";

import { useBusiness } from "@/components/business/BusinessStore";
import { useBusinessUi } from "@/components/business/frame/BusinessUi";
import { PageTitle, SampleTag, StagePill } from "@/components/business/parts";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { Btn, EmptyState, Field, inputStyles, Modal, SearchField, Skeleton } from "@/components/workspace/kit";
import { allSources, clientName, clientPhone, clientPhoneLabel, clientRows, enquiryStages, followUpDay, listSegmentLabels, listSegments, type ClientRow, type EnquiryStage, type ListFilters, type ListSegment } from "@/lib/business/crm";
import { formatDate, telLink, whatsappLink } from "@/lib/business/format";
import { cn } from "@/lib/utils";

export type ClientsSearch = { seg?: ListSegment; q?: string; stage?: EnquiryStage; source?: string; assigned?: string; from?: string; to?: string; due?: string };

export function ClientsPage({ search, onSearch }: { search: ClientsSearch; onSearch: (patch: Partial<Record<keyof ClientsSearch, string | undefined>>) => void }) {
  const biz = useBusiness();
  const ui = useBusinessUi();
  const segment = search.seg ?? "open";
  const filters: ListFilters = { segment, q: search.q ?? "", ...(search.stage ? { stage: search.stage } : {}), ...(search.source ? { source: search.source } : {}), ...(search.assigned ? { assigned: search.assigned } : {}), ...(search.from ? { from: search.from } : {}), ...(search.to ? { to: search.to } : {}), ...(search.due ? { dueBy: search.due } : {}) };
  const ws = useWorkspace();
  // A client also counts as booked when one of their weddings has a Booked or Completed shoot day.
  const booked = useMemo(() => {
    const owner = new Map(ws.projects.map((p) => [p.id, p.clientId]));
    return new Set(biz.entries.filter((e) => e.status === "Booked" || e.status === "Completed").flatMap((e) => { const id = owner.get(e.projectId); return id ? [id] : []; }));
  }, [biz.entries, ws.projects]);
  const rows = useMemo(() => clientRows(biz.clients, biz.enquiries, biz.followUps, filters, booked), [biz.clients, biz.enquiries, biz.followUps, booked, segment, search.q, search.stage, search.source, search.assigned, search.from, search.to, search.due]); // eslint-disable-line react-hooks/exhaustive-deps
  const [lost, setLost] = useState<{ enquiryId: string; reason: string } | null>(null);
  const activeFilters = [search.stage, search.source, search.assigned, search.from, search.to].filter(Boolean).length;
  const memberName = (id: string | null) => (id ? biz.team.find((m) => m.id === id)?.name ?? "" : "");

  const stage = async (enquiryId: string, to: EnquiryStage) => {
    if (to === "Not Converted") return setLost({ enquiryId, reason: "" });
    try {
      await biz.changeStage(enquiryId, to);
      toast.success(`Moved to ${to}`);
    } catch {
      toast.error("That couldn’t be saved. Please try again.");
    }
  };
  const followUp = async (row: ClientRow, preset: "today" | "tomorrow" | "3days") => {
    if (!row.enquiry) return;
    try {
      const day = followUpDay(preset, biz.today);
      await biz.scheduleFollowUp({ enquiryId: row.enquiry.id, dueOn: day, type: "call", note: "" });
      toast.success(`Follow-up set for ${formatDate(day)}`);
    } catch {
      toast.error("That couldn’t be saved. Please try again.");
    }
  };

  if (biz.status === "loading") return <div aria-busy="true" aria-label="Loading clients" className="space-y-3"><Skeleton className="h-10 w-72" /><Skeleton className="h-12" /><Skeleton className="h-64" /></div>;
  if (biz.status === "error") {
    return (
      <div role="alert" className="mx-auto max-w-sm py-16 text-center">
        <p className="text-sm font-medium text-foreground">Your clients couldn’t load.</p>
        <Btn className="mt-4" variant="secondary" onClick={biz.retry}>Retry</Btn>
      </div>
    );
  }

  const nothingYet = biz.clients.length === 0 && biz.enquiries.length === 0;

  return (
    <div className="mx-auto max-w-[1200px]">
      <PageTitle title="Enquiries & Clients" action={<Btn onClick={() => ui.openForm({ mode: "enquiry" })}><Plus aria-hidden="true" />Add enquiry</Btn>} />
      {nothingYet ? (
        <EmptyState icon={Users} title="No enquiries yet" body="Add the first couple who asked about a date. Only their name and phone are needed." action={<Btn onClick={() => ui.openForm({ mode: "enquiry" })}><Plus aria-hidden="true" />Add enquiry</Btn>} />
      ) : (
        <>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div role="radiogroup" aria-label="Show" className="-mx-1 flex overflow-x-auto px-1">
              <div className="inline-flex rounded-full border border-border bg-panel p-1">
                {listSegments.map((s) => (
                  <button key={s} type="button" role="radio" aria-checked={segment === s && !search.due} onClick={() => onSearch({ seg: s === "open" ? undefined : s, due: undefined })} className={cn("min-h-9 whitespace-nowrap rounded-full px-3.5 text-[13px] focus-visible:outline-2 focus-visible:outline-ring", segment === s && !search.due ? "bg-selected font-medium text-foreground" : "text-text-secondary hover:text-foreground")}>{listSegmentLabels[s]}</button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 lg:w-[420px]">
              <SearchField value={search.q ?? ""} onChange={(q) => onSearch({ q: q || undefined })} placeholder="Search name or phone" label="Search clients" />
              <Popover>
                <PopoverTrigger asChild>
                  <Btn variant="secondary" size="sm" className="h-11"><SlidersHorizontal aria-hidden="true" />Filters{activeFilters ? ` (${activeFilters})` : ""}</Btn>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-[320px] space-y-3 border-border bg-panel">
                  <Field label="Stage">
                    <select className={inputStyles} value={search.stage ?? ""} onChange={(e) => onSearch({ stage: e.target.value || undefined })}>
                      <option value="">Any stage</option>
                      {enquiryStages.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </Field>
                  <Field label="Source">
                    <select className={inputStyles} value={search.source ?? ""} onChange={(e) => onSearch({ source: e.target.value || undefined })}>
                      <option value="">Any source</option>
                      {allSources(biz.settings).map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </Field>
                  <Field label="Assigned to">
                    <select className={inputStyles} value={search.assigned ?? ""} onChange={(e) => onSearch({ assigned: e.target.value || undefined })}>
                      <option value="">Anyone</option>
                      {biz.team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                  </Field>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Event from"><input type="date" className={inputStyles} value={search.from ?? ""} onChange={(e) => onSearch({ from: e.target.value || undefined })} /></Field>
                    <Field label="Event to"><input type="date" className={inputStyles} value={search.to ?? ""} onChange={(e) => onSearch({ to: e.target.value || undefined })} /></Field>
                  </div>
                  {activeFilters ? <Btn size="sm" variant="ghost" onClick={() => onSearch({ stage: undefined, source: undefined, assigned: undefined, from: undefined, to: undefined })}>Clear filters</Btn> : null}
                </PopoverContent>
              </Popover>
            </div>
          </div>
          {search.due ? (
            <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-border bg-panel py-1 pr-1 pl-3 text-xs text-foreground">
              Follow-ups due
              <button type="button" aria-label="Clear follow-ups due filter" onClick={() => onSearch({ due: undefined })} className="grid size-7 place-items-center rounded-full hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring"><X aria-hidden="true" className="size-3.5" /></button>
            </p>
          ) : null}

          <p className="mt-4 mb-2 text-xs text-text-secondary" aria-live="polite">{rows.length === 1 ? "1 result" : `${rows.length} results`}</p>
          {rows.length === 0 ? (
            <p className="rounded-card border border-border bg-panel px-4 py-8 text-center text-sm text-text-secondary">Nothing matches. Try another tab or clear the filters.</p>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-x-auto rounded-card border border-border bg-panel md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border text-xs text-text-secondary">
                    <tr>
                      <th scope="col" className="px-4 py-2.5 font-medium">Client</th>
                      <th scope="col" className="px-3 py-2.5 font-medium">Phone</th>
                      <th scope="col" className="px-3 py-2.5 font-medium">Event date</th>
                      <th scope="col" className="px-3 py-2.5 font-medium">Stage</th>
                      <th scope="col" className="px-3 py-2.5 font-medium">Assigned</th>
                      <th scope="col" className="px-3 py-2.5 font-medium">Next follow-up</th>
                      <th scope="col" className="w-12 px-2 py-2.5"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((r) => (
                      <tr key={r.key} className="hover:bg-selected/60">
                        <td className="max-w-[260px] px-4 py-2.5">
                          <span className="flex items-center gap-2">
                            <Link to="/business/clients/$id" params={{ id: r.client.id }} className="truncate font-medium text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring">{clientName(r.client)}</Link>
                            {r.client.isSample ? <SampleTag /> : null}
                          </span>
                          {r.enquiry?.source ? <span className="block text-xs text-text-secondary">{r.enquiry.source}</span> : null}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap text-text-secondary">{clientPhoneLabel(r.client) || "—"}</td>
                        <td className="px-3 py-2.5 whitespace-nowrap text-text-secondary">{formatDate(r.eventDate) || "—"}</td>
                        <td className="px-3 py-2.5">{r.enquiry ? <StagePill stage={r.enquiry.stage} /> : <span className="text-xs text-text-muted">No enquiry</span>}</td>
                        <td className="px-3 py-2.5 text-text-secondary">{memberName(r.enquiry?.assignedTo ?? null) || "—"}</td>
                        <td className={cn("px-3 py-2.5 whitespace-nowrap", r.nextFollowUp && r.nextFollowUp < biz.today ? "font-medium text-destructive" : "text-text-secondary")}>{r.nextFollowUp ? `${formatDate(r.nextFollowUp)}${r.nextFollowUp < biz.today ? " · overdue" : ""}` : "—"}</td>
                        <td className="px-2 py-1.5"><RowMenu row={r} onStage={stage} onFollowUp={followUp} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* Phone cards */}
              <ul className="space-y-2 md:hidden">
                {rows.map((r) => {
                  const phone = clientPhone(r.client);
                  const wa = r.client.whatsappE164 || phone;
                  return (
                    <li key={r.key} className="rounded-card border border-border bg-panel p-3">
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                        <div className="min-w-0">
                          <Link to="/business/clients/$id" params={{ id: r.client.id }} className="block truncate text-sm font-medium text-foreground">{clientName(r.client)}</Link>
                          <p className="mt-0.5 text-xs text-text-secondary">{formatDate(r.eventDate) || "Date not set"}</p>
                        </div>
                        <RowMenu row={r} onStage={stage} onFollowUp={followUp} />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {r.enquiry ? <StagePill stage={r.enquiry.stage} /> : null}
                        {r.client.isSample ? <SampleTag /> : null}
                        <span className="ml-auto flex gap-1.5">
                          {phone ? <Btn asChild size="sm" variant="secondary"><a href={telLink(phone)} aria-label={`Call ${clientName(r.client)}`}><Phone aria-hidden="true" />Call</a></Btn> : null}
                          {wa ? <Btn asChild size="sm" variant="secondary"><a href={whatsappLink(wa, "")} target="_blank" rel="noreferrer" onClick={() => biz.logWhatsApp(r.client.id, "")} aria-label={`WhatsApp ${clientName(r.client)}`}><MessageCircle aria-hidden="true" />WhatsApp</a></Btn> : null}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </>
      )}

      <Modal
        open={lost !== null}
        onOpenChange={(o) => !o && setLost(null)}
        title="Mark as not converted"
        description="Optional: why didn’t it go ahead? It helps you spot patterns later."
        footer={
          <>
            <Btn variant="secondary" onClick={() => setLost(null)}>Cancel</Btn>
            <Btn onClick={() => { if (!lost) return; const l = lost; setLost(null); void biz.changeStage(l.enquiryId, "Not Converted", l.reason).then(() => toast.success("Marked as not converted"), () => toast.error("That couldn’t be saved. Please try again.")); }}>Save</Btn>
          </>
        }
      >
        <Field label="Reason (optional)">
          <input className={inputStyles} value={lost?.reason ?? ""} onChange={(e) => setLost((l) => (l ? { ...l, reason: e.target.value } : l))} placeholder="Budget, date taken, chose another studio…" />
        </Field>
      </Modal>
    </div>
  );
}

function RowMenu({ row, onStage, onFollowUp }: { row: ClientRow; onStage: (enquiryId: string, stage: EnquiryStage) => void; onFollowUp: (row: ClientRow, preset: "today" | "tomorrow" | "3days") => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Btn size="icon" variant="ghost" aria-label={`More for ${clientName(row.client)}`}><MoreHorizontal aria-hidden="true" /></Btn>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52 border-border bg-panel">
        <DropdownMenuItem asChild><Link to="/business/clients/$id" params={{ id: row.client.id }}>Open client</Link></DropdownMenuItem>
        {row.enquiry ? (
          <>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>Change stage</DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="border-border bg-panel">
                {enquiryStages.map((s) => (
                  <DropdownMenuItem key={s} disabled={s === row.enquiry?.stage} onSelect={() => row.enquiry && onStage(row.enquiry.id, s)}>{s}</DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs font-normal text-text-secondary">Follow up</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => onFollowUp(row, "today")}>Today</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onFollowUp(row, "tomorrow")}>Tomorrow</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onFollowUp(row, "3days")}>In 3 days</DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
