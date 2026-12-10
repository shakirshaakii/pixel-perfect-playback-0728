/**
 * Tutorials: one list, grouped by section and mapped to app routes, so the Assistant opens
 * on "For this page". A video plays only once its URL is supplied; until then the tutorial
 * shows "Coming soon". Durations and chapter times are set with the real video, never guessed.
 * A tutorial with a tourId can be shown on the real screen with the guided tour.
 */
export type Chapter = { title: string; at: number | null };
export type Tutorial = {
  id: string;
  section: TutorialSectionId;
  title: string;
  description: string;
  videoUrl: string | null;
  thumbnailUrl: string | null;
  captionsUrl: string | null;
  durationSec: number | null;
  chapters: Chapter[];
  tourId: string | null;
  /** Where "Open this tool" goes; null when the tool lives inside a project. */
  toolPath: string | null;
};

export const TUTORIAL_SECTIONS = [
  { id: "start", title: "Getting started" },
  { id: "albums", title: "Albums" },
  { id: "build", title: "Album design" },
  { id: "experience", title: "Experience and publishing" },
  { id: "invitations", title: "Invitations" },
  { id: "website", title: "Website" },
  { id: "business", title: "Business" },
  { id: "account", title: "Analytics and settings" },
] as const;
export type TutorialSectionId = (typeof TUTORIAL_SECTIONS)[number]["id"];

const steps = (...titles: string[]): Chapter[] => titles.map((title) => ({ title, at: null }));
function t(id: string, section: TutorialSectionId, title: string, description: string, chapters: Chapter[], extra: Partial<Pick<Tutorial, "tourId" | "toolPath">> = {}): Tutorial {
  return { id, section, title, description, videoUrl: null, thumbnailUrl: null, captionsUrl: null, durationSec: null, chapters, tourId: extra.tourId ?? null, toolPath: extra.toolPath ?? null };
}

export const TUTORIALS: readonly Tutorial[] = [
  t("gs-tour", "start", "A tour of your workspace", "The menu, search, notifications and help.", steps("The side menu", "Search", "Notifications", "Help and your account"), { tourId: "workspace", toolPath: "/workspace" }),
  t("gs-profile", "start", "Set up your studio profile", "Name, logo and contacts for new projects.", steps("Studio name and logo", "Contacts", "How new projects use it"), { toolPath: "/studio" }),
  t("gs-search", "start", "Find any project quickly", "Search by couple, venue or name.", steps("Open search", "Search by couple or venue"), { tourId: "search", toolPath: "/workspace" }),
  t("al-library", "albums", "Find and sort your albums", "Search, filters and sorting in Albums.", steps("Search", "Filters", "Sort", "Open an album"), { tourId: "library", toolPath: "/albums" }),
  t("al-create", "albums", "Create a new album", "Names and a date are all you need.", steps("Couple names", "Wedding date", "What happens next"), { toolPath: "/albums/new" }),
  t("al-upload", "albums", "Upload a wedding", "Add photos and retry any that fail.", steps("Choose files", "Watch progress", "Retry failed files", "Continue to Build")),
  t("bd-looks", "build", "Choose a template and colours", "Start from a template, then adjust colour.", steps("Templates", "Colour")),
  t("bd-cover", "build", "Choose a cover", "Pick the cover photo and its layout.", steps("Choose a cover photo", "Cover layout")),
  t("bd-typography", "build", "Set the typography", "Fonts for names and titles.", steps("Title font", "Text size")),
  t("bd-watermark", "build", "Add a watermark", "Your logo on guest photos.", steps("Turn on the watermark", "Position and size", "Turn it off")),
  t("bd-faces", "build", "Group photos by face", "People, merging and face trash.", steps("People list", "Merge two people", "Face trash")),
  t("bd-organize", "build", "Organise photos", "Order, sets and trash.", steps("Reorder photos", "Move to trash", "Restore from trash")),
  t("bd-videos", "build", "Add videos and highlights", "Films and highlight reels.", steps("Add a video", "Highlights")),
  t("bd-privacy", "build", "Privacy and downloads", "Who can see and save photos.", steps("Privacy", "Allow downloads", "Download size")),
  t("ex-studio", "experience", "Build the guest experience", "Templates, music and the timeline.", steps("Choose a template", "Content", "Music and voice", "Preview")),
  t("ex-publish", "experience", "Publish an album", "Choose the address and publish.", steps("Choose a subdomain", "Check availability", "Publish")),
  t("inv-template", "invitations", "Pick an invitation template", "Website, card or video invitations.", steps("Browse templates", "Filter by type", "Use a template"), { toolPath: "/invitations" }),
  t("inv-edit", "invitations", "Edit invitation details", "Events, wording, photos and design.", steps("Details", "Events", "Wording", "Photos", "Design")),
  t("sc-live", "invitations", "Live Share with guests", "Guests share photos by QR code.", steps("What Live Share does", "When it is available"), { toolPath: "/live-event" }),
  t("web-template", "website", "Choose a website template", "Preview templates and start one.", steps("Browse categories", "Preview a template", "Use template", "Choose your colours"), { tourId: "website", toolPath: "/website" }),
  t("web-sections", "website", "Edit website sections", "Select, move, hide and add sections.", steps("Select a section", "Edit its words", "Move or hide it", "Add a section"), { toolPath: "/website" }),
  t("biz-overview", "business", "Your business overview", "What needs attention today.", steps("Figures", "Needs attention", "Upcoming shoots"), { toolPath: "/business" }),
  t("biz-clients", "business", "Enquiries and clients", "Add clients and plan follow-ups.", steps("Add a client", "Follow-ups", "Client profile"), { toolPath: "/business/clients" }),
  t("biz-booking", "business", "Add a booking to the calendar", "Book a shoot and avoid overlaps.", steps("Open the calendar", "Quick booking", "Reschedule or cancel"), { toolPath: "/business/calendar" }),
  t("an-usage", "account", "Plan, storage and credits", "Read your usage in Analytics.", steps("Plan", "Storage", "AI credits"), { toolPath: "/analytics" }),
  t("set-appearance", "account", "Appearance and language", "Theme, language and notifications.", steps("Theme", "Language", "Notifications"), { toolPath: "/settings" }),
  t("set-export", "account", "Export your data", "Download a copy of your records.", steps("Open Settings", "Export my data"), { toolPath: "/settings" }),
];

export type RouteKey = "home" | "albums" | "upload" | "build" | "experience" | "publish" | "invitations" | "scanner" | "website" | "analytics" | "business" | "settings" | "studio" | "other";

/** Tutorials shown first for each page, in order (3 to 5 each). */
export const ROUTE_TUTORIALS: Record<RouteKey, readonly string[]> = {
  home: ["gs-tour", "gs-search", "gs-profile", "al-create"],
  albums: ["al-library", "al-create", "al-upload"],
  upload: ["al-upload", "bd-organize", "bd-looks"],
  build: ["bd-looks", "bd-cover", "bd-typography", "bd-watermark", "bd-faces"],
  experience: ["ex-studio", "ex-publish", "bd-videos"],
  publish: ["ex-publish", "bd-privacy", "ex-studio"],
  invitations: ["inv-template", "inv-edit", "sc-live"],
  scanner: ["sc-live", "inv-template", "gs-tour"],
  website: ["web-template", "web-sections", "gs-profile"],
  analytics: ["an-usage", "set-export", "gs-tour"],
  business: ["biz-overview", "biz-clients", "biz-booking"],
  settings: ["set-appearance", "set-export", "gs-profile"],
  studio: ["gs-profile", "set-appearance", "gs-tour"],
  other: ["gs-tour", "gs-search", "gs-profile"],
};

/** Page key for a path and its query string (the album flow keeps its step in ?step=). */
export function routeKeyFor(path: string, search = ""): RouteKey {
  const step = new URLSearchParams(search).get("step");
  if (/^\/workspace\/event\/[^/]+\/album\/upload/.test(path)) return "upload";
  if (/^\/workspace\/event\/[^/]+\/album\/?$/.test(path)) return step === "experience" ? "experience" : step === "publish" ? "publish" : "build";
  if (/^\/workspace\/event\/[^/]+\/invite/.test(path) || path.startsWith("/invitations")) return "invitations";
  if (path === "/" || path === "/workspace" || path === "/workspace/") return "home";
  if (path.startsWith("/albums") || path.startsWith("/projects") || path.startsWith("/workspace/projects") || path.startsWith("/workspace/event")) return "albums";
  if (path.startsWith("/live-event") || path.startsWith("/live-share")) return "scanner";
  if (path.startsWith("/website")) return "website";
  if (path.startsWith("/analytics") || path.startsWith("/plan")) return "analytics";
  if (path.startsWith("/business")) return "business";
  if (path.startsWith("/settings")) return "settings";
  if (path.startsWith("/studio")) return "studio";
  return "other";
}

export function tutorialById(id: string): Tutorial | null {
  return TUTORIALS.find((x) => x.id === id) ?? null;
}

export function tutorialsForRoute(key: RouteKey): Tutorial[] {
  return ROUTE_TUTORIALS[key].map(tutorialById).filter((x): x is Tutorial => x !== null);
}

/** "All tutorials": sections in order, filtered by a search query on title and description. */
export function groupedTutorials(query = ""): { id: TutorialSectionId; title: string; tutorials: Tutorial[] }[] {
  const q = query.trim().toLowerCase();
  return TUTORIAL_SECTIONS.map((s) => ({
    id: s.id,
    title: s.title,
    tutorials: TUTORIALS.filter((x) => x.section === s.id && (!q || `${x.title} ${x.description}`.toLowerCase().includes(q))),
  })).filter((g) => g.tutorials.length > 0);
}

/** Inline "?" icons beside complex tools open this exact tutorial. */
export const HELP_KEYS = {
  faces: "bd-faces",
  watermark: "bd-watermark",
  privacy: "bd-privacy",
  organize: "bd-organize",
  looks: "bd-looks",
  domain: "ex-publish",
} as const;
export type HelpKey = keyof typeof HELP_KEYS;

/** 80 → "1:20". */
export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** "3 of 12 watched". */
export function progressLabel(watched: ReadonlySet<string>): string {
  const n = TUTORIALS.filter((x) => watched.has(x.id)).length;
  return `${n} of ${TUTORIALS.length} watched`;
}
