import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CalendarDays, Clapperboard, Copy, Globe, Mail, MoreHorizontal, Trash2 } from "lucide-react";

import { InvitePreview } from "@/components/invitation/InvitePreview";
import { AppShell, crumbLink } from "@/components/workspace/AppShell";
import { Btn, Card, ConfirmModal, EmptyState, Overline } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatInfo, templateById, templatesFor, type InviteFormat } from "@/lib/invitation/catalogue";
import { invitationTitle, type Invitation } from "@/lib/invitation/model";
import { pageHead } from "@/lib/seo";
import { coupleName, relativeTime } from "@/lib/workspace-model";
import { distinctNames } from "@/lib/home-model";

export const Route = createFileRoute("/workspace/event/$id/invite/")({
  head: () => pageHead("Invitations", "Website, card and video invitations for this wedding, all from the same details."),
  component: InvitationHub,
});

const formatIcon: Record<InviteFormat, typeof Globe> = { website: Globe, card: Mail, video: Clapperboard };
const formats: InviteFormat[] = ["website", "card", "video"];

function InvitationHub() {
  const { id } = Route.useParams();
  const { project: find, invitations, saveInvitation, removeInvitation, now } = useWorkspace();
  const navigate = useNavigate();
  const project = find(id);
  const [deleting, setDeleting] = useState<Invitation | null>(null);

  if (!project) {
    return (
      <AppShell crumbs={[<Link key="w" to="/workspace" className={crumbLink}>Home</Link>, "Not found"]}>
        <EmptyState icon={CalendarDays} title="This event isn’t here" body="It may have been deleted, or the demo data was reset." action={<Btn asChild><Link to="/albums">See all projects</Link></Btn>} />
      </AppShell>
    );
  }

  const name = coupleName(project);
  const mine = invitations.filter((i) => i.projectId === id).sort((a, b) => b.updatedAt - a.updatedAt);
  const shownNames = distinctNames(mine.map((inv) => ({ base: invitationTitle(inv), detail: formatInfo[inv.format].label })));
  const duplicate = (inv: Invitation) => {
    const copy: Invitation = { ...inv, id: `inv-${Date.now().toString(36)}`, label: `${invitationTitle(inv)} (copy)`, status: "draft", publishedVersionId: null, createdAt: Date.now() };
    saveInvitation(copy);
  };

  return (
    <AppShell crumbs={[<Link key="w" to="/workspace" className={crumbLink}>Home</Link>, <Link key="e" to="/workspace/event/$id" params={{ id }} className={crumbLink}>{name}</Link>, "Invitations"]}>
      <Overline>Invitation</Overline>
      <h1 className="mt-2 font-display text-[44px] leading-tight text-foreground">Invite guests to {name}</h1>
      <p className="mt-1 max-w-xl text-sm leading-6 text-text-secondary">Pick a format. Names, date, venue and events come from this wedding, so you enter them once for every invitation.</p>

      <section aria-label="Formats" className="mt-8 grid gap-5 md:grid-cols-3">
        {formats.map((f) => {
          const Icon = formatIcon[f];
          const count = templatesFor(f).length;
          const ready = templatesFor(f).filter((t) => t.recipe).length;
          return (
            <Link key={f} to="/workspace/event/$id/invite/new" params={{ id }} search={{ format: f }} className="group rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <Card interactive className="flex h-full min-h-[230px] flex-col p-6">
                <span className="grid size-12 place-items-center rounded-full bg-selected text-accent-text"><Icon aria-hidden="true" className="size-5" strokeWidth={1.4} /></span>
                <h2 className="mt-4 font-display text-[32px] leading-none text-foreground">{formatInfo[f].label}</h2>
                <p className="mt-1 text-sm text-accent-text">{count} templates</p>
                <p className="mt-2 text-sm leading-6 text-text-secondary">{formatInfo[f].blurb}</p>
                <p className="mt-auto pt-4 text-xs text-text-muted">{ready} ready now · more on the way</p>
              </Card>
            </Link>
          );
        })}
      </section>

      <section aria-label="This wedding’s invitations" className="mt-12">
        <h2 className="mb-4 font-display text-[28px] leading-tight text-foreground">This wedding’s invitations</h2>
        {mine.length ? (
          <Card className="divide-y divide-border">
            {mine.map((inv, i) => {
              const t = templateById(inv.templateId);
              return (
                <div key={inv.id} className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-4 p-4">
                  <span className="pointer-events-none block h-20 w-16 overflow-hidden rounded-lg border border-border bg-background">
                    {t ? <InvitePreview project={project} inv={inv} template={t} mode="static" device="mobile" stillAt={1.6} /> : null}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[15px] text-foreground">{shownNames[i] ?? invitationTitle(inv)}</p>
                    <p className="truncate text-xs text-text-secondary">{formatInfo[inv.format].label} · <span className="capitalize">{inv.status}</span> · edited {relativeTime(inv.updatedAt, now)}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Btn size="sm" onClick={() => void navigate({ to: "/workspace/event/$id/invite/$inviteId", params: { id, inviteId: inv.id } })}>Continue</Btn>
                    <DropdownMenu>
                      <DropdownMenuTrigger aria-label={`More for ${invitationTitle(inv)}`} className="grid size-10 place-items-center rounded-full text-text-secondary hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring"><MoreHorizontal aria-hidden="true" className="size-4" /></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => duplicate(inv)}><Copy aria-hidden="true" className="size-4" />Duplicate</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setDeleting(inv)} className="text-status-failed"><Trash2 aria-hidden="true" className="size-4" />Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              );
            })}
          </Card>
        ) : (
          <p className="rounded-card border border-dashed border-border-strong px-5 py-8 text-center text-sm text-text-secondary">No invitations yet. Choose a format above to start one.</p>
        )}
      </section>
      <ConfirmModal open={deleting !== null} onOpenChange={(v) => { if (!v) setDeleting(null); }} title="Delete this invitation?" description="Its design and wording will be removed. The wedding details stay." confirmLabel="Delete" onConfirm={() => { if (deleting) removeInvitation(deleting.id); }} />
    </AppShell>
  );
}
