import { Outlet, createFileRoute, useRouterState } from "@tanstack/react-router";

import { BusinessFrame } from "@/components/business/frame/BusinessFrame";

export const Route = createFileRoute("/business")({
  component: BusinessLayout,
});

function BusinessLayout() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  // /business/analytics only redirects to /analytics; it gets no Business frame.
  if (path.startsWith("/business/analytics")) return <Outlet />;
  return (
    <BusinessFrame>
      <Outlet />
    </BusinessFrame>
  );
}
