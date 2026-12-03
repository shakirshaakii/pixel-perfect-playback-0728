import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, Calendar, Check, Cloud, Globe, HardDrive, Image, MessageCircle, ShieldCheck, SlidersHorizontal } from "lucide-react";

import { AppShell, crumbLink } from "@/components/workspace/AppShell";
import { Btn, Card, Chip, Drawer } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/integrations")({
  head: () => pageHead("Integrations", "Optional connections to the tools your studio already uses."),
  component: Integrations,
});

/** Real states a connection can be in. Until a connection is actually built it is "soon", never shown as connected. */
type ConnectionState = { kind: "soon" } | { kind: "disconnected" } | { kind: "connecting" } | { kind: "connected"; lastSync: string } | { kind: "error"; message: string };

type Integration = { id: string; name: string; body: string; icon: typeof Cloud; permissions: string[]; state: ConnectionState };

const integrations: Integration[] = [
  { id: "drive", name: "Google Drive", body: "Bring wedding folders straight into an album upload.", icon: HardDrive, permissions: ["See folders you choose", "Copy photos and videos you select"], state: { kind: "soon" } },
  { id: "lightroom", name: "Lightroom", body: "Send edited collections to an album without exporting.", icon: SlidersHorizontal, permissions: ["Read collections you choose", "Read edited photos in those collections"], state: { kind: "soon" } },
  { id: "photos", name: "Google Photos", body: "Pick albums from Google Photos for a gallery.", icon: Image, permissions: ["See albums you choose"], state: { kind: "soon" } },
  { id: "dropbox", name: "Dropbox", body: "Import folders shared by second shooters.", icon: Cloud, permissions: ["See folders you choose", "Copy files you select"], state: { kind: "soon" } },
  { id: "calendar", name: "Google Calendar", body: "Add wedding functions to your calendar automatically.", icon: Calendar, permissions: ["Create events in one calendar you choose"], state: { kind: "soon" } },
  { id: "whatsapp", name: "WhatsApp Business", body: "Share album and invitation links with couples.", icon: MessageCircle, permissions: ["Send messages you approve from your business number"], state: { kind: "soon" } },
  { id: "domains", name: "Custom Domains", body: "Publish albums on your own web address.", icon: Globe, permissions: ["Check DNS records for domains you add"], state: { kind: "soon" } },
];

function StateChip({ state }: { state: ConnectionState }) {
  if (state.kind === "soon") return <Chip tone="soon">Coming soon</Chip>;
  if (state.kind === "connected") return <Chip tone="gold"><Check aria-hidden="true" className="size-3" />Connected</Chip>;
  if (state.kind === "connecting") return <Chip>Connecting…</Chip>;
  if (state.kind === "error") return <Chip className="border-status-failed/40 text-status-failed">Error</Chip>;
  return <Chip>Not connected</Chip>;
}

function Integrations() {
  const { notifyList, notifyMe } = useWorkspace();
  const [open, setOpen] = useState<Integration | null>(null);
  return (
    <AppShell crumbs={[<Link key="w" to="/workspace" className={crumbLink}>Workspace</Link>, "Integrations"]}>
      <h1 className="font-display text-[40px] leading-tight text-foreground">Integrations</h1>
      <p className="mt-1 max-w-xl text-sm text-text-secondary">Every connection is optional. None are live yet, so nothing here can reach your accounts. Ask to be told when one is ready.</p>
      <Card className="mt-6 divide-y divide-border">
        {integrations.map((integration) => {
          const Icon = integration.icon;
          const noted = notifyList.includes(integration.name);
          const s = integration.state;
          return (
            <div key={integration.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto] sm:p-5">
              <span className="grid size-11 place-items-center rounded-xl border border-border bg-background text-accent-text"><Icon aria-hidden="true" className="size-5" strokeWidth={1.5} /></span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">{integration.name}</p>
                <p className="truncate text-[13px] text-text-secondary">{s.kind === "connected" ? `Last sync ${s.lastSync}` : s.kind === "error" ? s.message : integration.body}</p>
              </div>
              <div className="col-start-2 sm:col-start-auto"><StateChip state={s} /></div>
              <div className="col-span-2 flex gap-2 sm:col-span-1">
                <Btn variant="ghost" size="sm" onClick={() => setOpen(integration)}><ShieldCheck aria-hidden="true" />Permissions</Btn>
                {s.kind === "soon" ? (
                  <Btn variant="secondary" size="sm" disabled={noted} onClick={() => notifyMe(integration.name)} className={cn(noted && "opacity-70")}>{noted ? <><Check aria-hidden="true" />On the list</> : <><Bell aria-hidden="true" />Notify me</>}</Btn>
                ) : s.kind === "connected" ? (
                  <Btn variant="secondary" size="sm">Manage</Btn>
                ) : s.kind === "error" ? (
                  <Btn size="sm">Reconnect</Btn>
                ) : (
                  <Btn size="sm" disabled={s.kind === "connecting"}>Connect</Btn>
                )}
              </div>
            </div>
          );
        })}
      </Card>
      <Drawer open={open !== null} onOpenChange={(o) => { if (!o) setOpen(null); }} title={open?.name ?? ""} description="What this connection will be able to do once it’s available.">
        {open ? (
          <div className="space-y-5">
            <ul className="space-y-2">
              {open.permissions.map((p) => (
                <li key={p} className="flex items-start gap-3 rounded-xl border border-border bg-panel p-3 text-sm text-foreground"><ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent-text" />{p}</li>
              ))}
            </ul>
            <p className="text-[13px] leading-6 text-text-secondary">You’ll be able to disconnect at any time. Disconnecting stops new syncs; files already in Dreamshooter stay where they are.</p>
            {open.state.kind === "connected" ? <Btn variant="danger" className="w-full">Disconnect</Btn> : <StateChip state={open.state} />}
          </div>
        ) : null}
      </Drawer>
    </AppShell>
  );
}
