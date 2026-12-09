import { createFileRoute } from "@tanstack/react-router";

import { NewProjectPage } from "@/components/workspace/NewProjectPage";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/invitations_/new")({
  head: () => pageHead("New invitation", "Add the couple and the wedding date to start."),
  component: () => <NewProjectPage kind="invitation" />,
});
