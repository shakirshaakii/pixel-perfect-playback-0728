import { createFileRoute, redirect } from "@tanstack/react-router";

/** "View all" from Home. The Project Library already lives at /workspace/projects. */
export const Route = createFileRoute("/projects")({
  beforeLoad: () => {
    throw redirect({ to: "/workspace/projects", replace: true });
  },
});
