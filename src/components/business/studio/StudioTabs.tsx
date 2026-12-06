import { Link } from "@tanstack/react-router";

import { studioTabLabels, studioTabs, type StudioTab } from "@/lib/business/model";
import { cn } from "@/lib/utils";

/** Studio Management tabs under Business. Only Calendar is built in this phase. */
export function StudioTabs({ active }: { active: StudioTab }) {
  return (
    <nav aria-label="Studio management" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex min-w-max gap-1 border-b border-border">
        {studioTabs.map((tab) => (
          <li key={tab}>
            <Link
              to="/business"
              search={tab === "calendar" ? {} : { tab }}
              aria-current={tab === active ? "page" : undefined}
              className={cn(
                "relative inline-flex min-h-11 items-center px-3 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                tab === active ? "text-foreground after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 after:bg-primary" : "text-text-secondary hover:text-foreground",
              )}
            >
              {studioTabLabels[tab]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const later: Record<Exclude<StudioTab, "calendar">, string> = {
  clients: "Every couple and enquiry in one list, with their weddings, calls and notes.",
  billing: "Packages, proposals, invoices and payments, with a clear balance for each wedding.",
  money: "What came in, what went out, expenses and partner payments.",
  team: "Your shooters, editors and outside partners, and who is on which wedding.",
  rentals: "Gear you rent out or hire in, with dates and returns.",
  campaigns: "Messages to past and future couples for offers and anniversaries.",
};

export function ComingLater({ tab }: { tab: Exclude<StudioTab, "calendar"> }) {
  return (
    <section aria-labelledby="later-title" className="mx-auto max-w-md py-20 text-center">
      <h2 id="later-title" className="text-base font-semibold text-foreground">{studioTabLabels[tab]}</h2>
      <p className="mt-2 text-sm leading-6 text-text-secondary">{later[tab]}</p>
      <p className="mt-4 text-xs text-text-muted">Coming in a later update.</p>
    </section>
  );
}
