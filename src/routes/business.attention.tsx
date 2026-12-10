import { createFileRoute } from "@tanstack/react-router";

import { AttentionPage } from "@/components/business/overview/AttentionPage";
import { attentionKinds, type AttentionKind } from "@/lib/business/crm";
import { pageHead } from "@/lib/seo";

type Search = { type?: AttentionKind };

export const Route = createFileRoute("/business/attention")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const type = attentionKinds.find((k) => k === search["type"]);
    return type ? { type } : {};
  },
  head: () => pageHead("Needs attention · Business", "Follow-ups, unanswered enquiries and shoots without a team, most urgent first."),
  component: AttentionRoute,
});

function AttentionRoute() {
  const { type } = Route.useSearch();
  const navigate = Route.useNavigate();
  return <AttentionPage type={type} onType={(next) => void navigate({ to: ".", replace: true, search: next ? { type: next } : {} })} />;
}
