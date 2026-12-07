import { createFileRoute } from "@tanstack/react-router";
import { GuestDemoPage } from "@/components/invitation/rsvp/GuestForm";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/rsvp-demo/$id/guest")({ head: () => ({ ...pageHead("Demo wedding RSVP", "A private browser-only preview of the wedding reply form."), meta: [...pageHead("Demo wedding RSVP", "A private browser-only preview of the wedding reply form.").meta, { name: "robots", content: "noindex, nofollow" }, { name: "referrer", content: "no-referrer" }] }), component: Page });
function Page() { const { id } = Route.useParams(); return <GuestDemoPage id={id} />; }