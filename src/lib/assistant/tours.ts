/**
 * Guided tours on the real interface. Each step names CSS selectors tried in order; the
 * first visible match is spotlighted, and a step whose element is not on screen is skipped.
 */
export type TourStep = { title: string; body: string; selectors: string[] };
export type Tour = { id: string; path: string; steps: TourStep[] };

export const TOURS: Record<string, Tour> = {
  workspace: {
    id: "workspace",
    path: "/workspace",
    steps: [
      { title: "The side menu", body: "Every part of Dreamshooter, in one place.", selectors: ['nav[aria-label="Main"]', 'button[aria-label="Open menu"]'] },
      { title: "Search", body: "Find any project by couple, venue or name.", selectors: ['[data-tour="search"]', 'button[aria-label="Search"]'] },
      { title: "Notifications", body: "Due shoots and recent changes appear here.", selectors: ['button[aria-label^="Notifications"]'] },
      { title: "Help", body: "Opens tutorials, answers and support.", selectors: ['button[aria-label="Help"]'] },
      { title: "Your account", body: "Studio profile, settings and sign out.", selectors: ['button[aria-label="Studio menu"]', 'button[aria-label="User menu"]'] },
    ],
  },
  search: {
    id: "search",
    path: "/workspace",
    steps: [
      { title: "Open search", body: "Click here, or press ⌘K or / on any page.", selectors: ['[data-tour="search"]', 'button[aria-label="Search"]'] },
      { title: "Recent work", body: "Your latest projects are listed here too.", selectors: ['[data-tour="recent"]'] },
    ],
  },
  library: {
    id: "library",
    path: "/albums",
    steps: [
      { title: "Search albums", body: "Type a couple’s name, venue or project.", selectors: ['input[aria-label^="Search "]'] },
      { title: "Filters", body: "Narrow by status or event date.", selectors: ['[data-tour="library-filters"]', 'button[aria-label^="Filter"]'] },
      { title: "Sort", body: "Choose the order of the list.", selectors: ['[aria-label="Sort"]'] },
      { title: "New album", body: "Start an album with names and a date.", selectors: ['a[href="/albums/new"]'] },
    ],
  },
  website: {
    id: "website",
    path: "/website",
    steps: [
      { title: "Templates and your websites", body: "Switch between templates and saved websites.", selectors: ['[data-tour="website-tabs"]', '[role="tablist"]'] },
      { title: "Categories", body: "Jump to a category of templates.", selectors: ['[data-tour="website-index"]'] },
      { title: "Preview a template", body: "Open any card to preview it on each device.", selectors: ['[data-tour="template-card"]'] },
    ],
  },
};

/** The steps that can be shown, given which selectors resolve to a visible element. */
export function visibleSteps(tour: Tour, isVisible: (selector: string) => boolean): { step: TourStep; selector: string }[] {
  return tour.steps.flatMap((step) => {
    const selector = step.selectors.find(isVisible);
    return selector ? [{ step, selector }] : [];
  });
}
