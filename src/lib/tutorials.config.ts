/**
 * Tutorials. A video appears only when its URL is supplied; until then the entry shows "Coming soon".
 * durationLabel is set together with the real video (e.g. "3 min"); never guessed.
 */
export type Tutorial = { id: string; title: string; videoUrl: string | null; durationLabel: string | null };
export type TutorialGroup = { id: string; title: string; tutorials: Tutorial[] };

const planned = (id: string, title: string): Tutorial => ({ id, title, videoUrl: null, durationLabel: null });

export const TUTORIAL_GROUPS: readonly TutorialGroup[] = [
  { id: "getting-started", title: "Getting Started", tutorials: [planned("gs-tour", "A tour of your workspace"), planned("gs-profile", "Set up your studio profile")] },
  { id: "albums", title: "Albums", tutorials: [planned("al-upload", "Upload a wedding"), planned("al-build", "Design and publish an album")] },
  { id: "invitations", title: "Invitations", tutorials: [planned("inv-template", "Pick and edit an invitation template")] },
  { id: "live-event", title: "Live Event", tutorials: [] },
  { id: "websites", title: "Websites", tutorials: [planned("web-template", "Choose a website template")] },
  { id: "business", title: "Business Management", tutorials: [planned("biz-booking", "Add a booking to the calendar")] },
];
