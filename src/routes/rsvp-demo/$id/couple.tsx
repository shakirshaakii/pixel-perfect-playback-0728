import { createFileRoute } from "@tanstack/react-router";
import { CoupleDemoPage } from "@/components/invitation/rsvp/Dashboard";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/rsvp-demo/$id/couple")({ head: () => ({ ...pageHead("Demo couple RSVP dashboard", "Manage this browser’s wedding replies using a scoped Demo access link."), meta: [...pageHead("Demo couple RSVP dashboard", "Manage this browser’s wedding replies using a scoped Demo access link.").meta, { name: "robots", content: "noindex, nofollow" }, { name: "referrer", content: "no-referrer" }] }), component: Page });
function Page() { const { id } = Route.useParams(); return <CoupleDemoPage id={id} />; }