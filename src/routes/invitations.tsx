import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/workspace/AppShell";
import { Card } from "@/components/workspace/kit";
import { WeddingPickerPanel } from "@/components/workspace/WeddingPicker";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/invitations")({
  head: () => pageHead("Invitation Studio", "Website, card and video invitations, made from each wedding's details."),
  component: InvitationStudio,
});

/** Invitations belong to a wedding, so the studio starts by picking one. */
function InvitationStudio() {
  return (
    <AppShell>
      <h1 className="font-display text-[34px] leading-tight text-foreground">Invitation Studio</h1>
      <p className="mt-1 text-sm text-text-secondary">Invitations are made from a wedding’s details. Pick a wedding, or start a new one.</p>
      <Card className="mt-6 max-w-md p-4">
        <WeddingPickerPanel product="invitation" />
      </Card>
    </AppShell>
  );
}
