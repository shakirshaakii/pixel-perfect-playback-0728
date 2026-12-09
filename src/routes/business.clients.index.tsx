import { createFileRoute } from "@tanstack/react-router";

import { useBusiness } from "@/components/business/BusinessStore";
import { ClientsPage, type ClientsSearch } from "@/components/business/clients/ClientsPage";
import { enquiryStages, listSegments } from "@/lib/business/crm";
import { isDay } from "@/lib/business/dates";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/business/clients/")({
  validateSearch: (s: Record<string, unknown>): ClientsSearch => {
    const text = (k: string) => (typeof s[k] === "string" && (s[k] as string).trim() ? (s[k] as string) : undefined);
    const seg = listSegments.find((x) => x === s["seg"]);
    const stage = enquiryStages.find((x) => x === s["stage"]);
    const out: ClientsSearch = {};
    if (seg && seg !== "open") out.seg = seg;
    const q = text("q"), source = text("source"), assigned = text("assigned");
    if (q) out.q = q;
    if (stage) out.stage = stage;
    if (source) out.source = source;
    if (assigned) out.assigned = assigned;
    if (isDay(s["from"])) out.from = s["from"];
    if (isDay(s["to"])) out.to = s["to"];
    if (isDay(s["due"])) out.due = s["due"];
    return out;
  },
  head: () => pageHead("Enquiries & Clients · Business", "Every couple and enquiry in one list, with stages, follow-ups and their full history."),
  component: ClientsRoute,
});

function ClientsRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const biz = useBusiness();
  if (biz.status === "ready" && !biz.canManage) {
    return <p className="py-16 text-center text-sm text-text-secondary">Clients and enquiries are visible to the studio owner and managers.</p>;
  }
  return (
    <ClientsPage
      search={search}
      onSearch={(patch) =>
        void navigate({
          to: ".",
          replace: "q" in patch,
          search: (prev) => {
            const next: Record<string, string | undefined> = { ...prev };
            for (const [k, v] of Object.entries(patch)) {
              if (v) next[k] = v;
              else delete next[k];
            }
            return next as ClientsSearch;
          },
        })
      }
    />
  );
}
