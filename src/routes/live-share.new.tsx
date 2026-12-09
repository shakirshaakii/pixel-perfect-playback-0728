import { createFileRoute } from "@tanstack/react-router";

import { NewProjectPage } from "@/components/workspace/NewProjectPage";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/live-share/new")({
  head: () => pageHead("New live share", "Add the couple and the wedding date to start."),
  component: () => <NewProjectPage kind="liveShare" />,
});
