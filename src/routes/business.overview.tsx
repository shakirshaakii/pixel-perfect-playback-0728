import { createFileRoute, redirect } from "@tanstack/react-router";

/** The brief names /business/overview; Overview lives at /business. */
export const Route = createFileRoute("/business/overview")({
  beforeLoad: () => {
    throw redirect({ to: "/business", replace: true });
  },
});
