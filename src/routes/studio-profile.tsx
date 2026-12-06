import { createFileRoute, redirect } from "@tanstack/react-router";

/** Old address of My Studio Profile. */
export const Route = createFileRoute("/studio-profile")({
  beforeLoad: () => {
    throw redirect({ to: "/studio", replace: true });
  },
});
