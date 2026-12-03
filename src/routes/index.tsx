import { createFileRoute, redirect } from "@tanstack/react-router";

import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/workspace" });
  },
  head: () => pageHead("Workspace", "Wedding albums, experiences and your studio, in one calm workspace."),
});
