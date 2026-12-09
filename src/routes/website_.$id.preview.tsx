import { createFileRoute } from "@tanstack/react-router";

import { WebsitePrivatePreview } from "@/components/site/WebsitePrivatePreview";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/website_/$id/preview")({
  head: () => {
    const h = pageHead("Website preview", "Private preview of your studio website. Only you can see it.");
    return { meta: [...h.meta, { name: "robots", content: "noindex" }] };
  },
  component: PreviewWebsitePage,
});

function PreviewWebsitePage() {
  const { id } = Route.useParams();
  return <WebsitePrivatePreview id={id} />;
}
