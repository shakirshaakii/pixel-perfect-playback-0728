import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Mail } from "lucide-react";

import { EditorProvider } from "@/components/invitation/editor/EditorContext";
import { InviteEditor } from "@/components/invitation/editor/InviteEditor";
import { AppShell, crumbLink } from "@/components/workspace/AppShell";
import { Btn, EmptyState } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { templateById, toolIds, type ToolId } from "@/lib/invitation/catalogue";
import { compact, str } from "@/lib/search-params";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/workspace/event/$id/invite/$inviteId")({
  validateSearch: (search: Record<string, unknown>): { step?: string; tool?: string } => compact({ step: str(search["step"]), tool: str(search["tool"]) }),
  head: () => pageHead("Customise invitation", "Edit the invitation’s details, wording and design with a live preview."),
  component: InvitationEditorPage,
});

function InvitationEditorPage() {
  const { id, inviteId } = Route.useParams();
  const { step, tool } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { project: find, invitations } = useWorkspace();
  const project = find(id);
  const invitation = invitations.find((i) => i.id === inviteId && i.projectId === id);
  const template = invitation ? templateById(invitation.templateId) : undefined;

  if (!project || !invitation || !template) {
    return (
      <AppShell crumbs={[<Link key="w" to="/workspace" className={crumbLink}>Home</Link>, "Not found"]}>
        <EmptyState icon={Mail} title="This invitation isn’t here" body="It may have been deleted, or the demo data was reset." action={project ? <Btn asChild><Link to="/workspace/event/$id/invite" params={{ id }}>See invitations</Link></Btn> : <Btn asChild><Link to="/albums">See all projects</Link></Btn>} />
      </AppShell>
    );
  }

  const initialTool: ToolId = toolIds.includes(tool as ToolId) && (tool === "rsvp" || template.tools.includes(tool as ToolId)) ? (tool as ToolId) : (template.tools[0] ?? "details");

  return (
    <EditorProvider key={inviteId} project={project} invitation={invitation} fallbackTemplate={template} initialTool={initialTool}>
      <InviteEditor
        step={step === "publish" ? 3 : 2}
        onBack={() => void navigate({ to: "/workspace/event/$id/invite", params: { id } })}
        onStep={(s) => void navigate({ search: s === 3 ? { step: "publish" } : {}, replace: false })}
      />
    </EditorProvider>
  );
}
