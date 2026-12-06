import { createFileRoute, redirect } from "@tanstack/react-router";

/** Integrations now live on My Studio Profile → Integrations. */
export const Route = createFileRoute("/integrations")({
  beforeLoad: () => {
    throw redirect({ to: "/studio", search: { tab: "integrations" }, replace: true });
  },
});
