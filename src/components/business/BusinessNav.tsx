import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

const tab = "inline-flex min-h-9 items-center rounded-full px-4 text-[13px] font-medium text-text-secondary transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring";

/** The only navigation inside Business: Analytics | Business. */
export function BusinessNav({ className }: { className?: string }) {
  return (
    <nav aria-label="Business sections" className={cn("inline-flex rounded-full border border-border bg-panel p-1", className)}>
      <Link to="/business/analytics" className={tab} activeProps={{ className: "bg-selected text-foreground", "aria-current": "page" }}>Analytics</Link>
      <Link to="/business" activeOptions={{ exact: true, includeSearch: false }} className={tab} activeProps={{ className: "bg-selected text-foreground", "aria-current": "page" }}>Business</Link>
    </nav>
  );
}
