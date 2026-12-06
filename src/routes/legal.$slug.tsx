import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { AppShell, crumbLink } from "@/components/workspace/AppShell";
import { Card } from "@/components/workspace/kit";
import { LEGAL_PAGES } from "@/lib/legal.config";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/legal/$slug")({
  loader: ({ params }) => {
    const page = LEGAL_PAGES.find((p) => p.slug === params.slug);
    if (!page) throw notFound();
    return page;
  },
  head: ({ loaderData }) => (loaderData ? pageHead(loaderData.title, loaderData.summary) : { meta: [{ title: "Policy" }, { name: "robots", content: "noindex" }] }),
  component: LegalPageView,
  errorComponent: () => <p className="p-8 text-sm">This policy couldn’t be loaded.</p>,
  notFoundComponent: () => <p className="p-8 text-sm">This policy doesn’t exist.</p>,
});

function LegalPageView() {
  const page = Route.useLoaderData();
  return (
    <AppShell crumbs={[<Link key="s" to="/settings" search={{ section: "privacy" }} className={crumbLink}>Settings</Link>, page.title]}>
      <article className="max-w-3xl">
        <h1 className="font-display text-[36px] leading-tight text-foreground">{page.title}</h1>
        {page.updatedAt ? <p className="mt-1 text-xs text-text-muted">Last updated {page.updatedAt}</p> : null}
        {page.body ? (
          <div className="mt-6 whitespace-pre-line text-sm leading-7 text-foreground">{page.body}</div>
        ) : (
          <Card className="mt-6 border-dashed p-6">
            <p className="text-[17px] font-medium text-foreground">Policy text to be supplied</p>
            <p className="mt-1 text-sm text-text-secondary">{page.summary} The studio owner will add the approved wording here.</p>
          </Card>
        )}
      </article>
    </AppShell>
  );
}
