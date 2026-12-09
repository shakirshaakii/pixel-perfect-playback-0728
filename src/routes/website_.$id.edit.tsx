import { createFileRoute } from "@tanstack/react-router";

import { WebsiteEditor } from "@/components/site/WebsiteEditor";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/website_/$id/edit")({
  head: () => {
    const h = pageHead("Edit website", "Edit your studio website's words and sections with a live preview.");
    return { meta: [...h.meta, { name: "robots", content: "noindex" }] };
  },
  component: EditWebsitePage,
});

function EditWebsitePage() {
  const { id } = Route.useParams();
  return <WebsiteEditor id={id} />;
}
