import { createFileRoute } from "@tanstack/react-router";

import { useBusiness } from "@/components/business/BusinessStore";
import { ClientProfile } from "@/components/business/clients/ClientProfile";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/business/clients/$id")({
  head: () => pageHead("Client · Business", "A client’s enquiries, follow-ups, weddings, notes and history."),
  component: ClientRoute,
});

function ClientRoute() {
  const { id } = Route.useParams();
  const biz = useBusiness();
  if (biz.status === "ready" && !biz.canManage) {
    return <p className="py-16 text-center text-sm text-text-secondary">Client details are visible to the studio owner and managers.</p>;
  }
  return <ClientProfile id={id} />;
}
