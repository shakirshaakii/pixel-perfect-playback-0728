/**
 * Help & Support configuration. Every destination is null until the studio owner supplies it;
 * null shows "Coming soon" or "Not connected", never a dead link.
 */
import { SUPPORT } from "@/lib/legal.config";

export const HELP = {
  helpCentreUrl: SUPPORT.helpCentreUrl,
  supportEmail: SUPPORT.supportEmail,
  /** A live-chat provider URL. Without one, Chat routes to Contact Support. */
  chatUrl: null as string | null,
  /** Support hours line shown in the Assistant's Contact tab, e.g. "Mon–Sat, 10:00–19:00 IST". Hidden while null. */
  supportHours: null as string | null,
  /** WhatsApp contact link (https://wa.me/…). Hidden while null. */
  whatsappUrl: null as string | null,
  /** Public ideas/roadmap need a backend (ideas, one vote per user, statuses). */
  voiceBackend: false,
};

export const SUPPORT_FORMS = {
  support: { title: "Contact Support", intro: "Tell us what you need help with.", subject: "Support request" },
  question: { title: "Ask a Question", intro: "Ask anything about using Dreamshooter.", subject: "Question" },
  problem: { title: "Report a Problem", intro: "Private: only the support team sees this. Tell us what happened and where.", subject: "Problem report" },
  idea: { title: "Share an idea", intro: "Ideas and improvements for Dreamshooter.", subject: "Idea" },
} as const;
export type SupportForm = keyof typeof SUPPORT_FORMS;

export function isSupportForm(v: unknown): v is SupportForm {
  return typeof v === "string" && v in SUPPORT_FORMS;
}

/** mailto link for a support form, or null when no support address is configured. */
export function supportMailto(to: string | null, form: SupportForm, input: { name: string; email: string; message: string; page?: string | undefined }): string | null {
  if (!to) return null;
  const f = SUPPORT_FORMS[form];
  const lines = [`Name: ${input.name}`, `Email: ${input.email}`, ...(input.page ? [`Page: ${input.page}`] : []), "", input.message];
  return `mailto:${to}?subject=${encodeURIComponent(`${f.subject} · Dreamshooter`)}&body=${encodeURIComponent(lines.join("\n"))}`;
}

/** Where the single Chat entry point goes. */
export function chatDestination(chatUrl: string | null): { kind: "external"; url: string } | { kind: "support" } {
  return chatUrl ? { kind: "external", url: chatUrl } : { kind: "support" };
}

/** Contextual help: one entry per page, matched by path. Text explains the screen; it promises nothing. */
export type HelpEntry = { title: string; body: string };
/** Create pages stay minimal: no "?" beside their title. */
const NO_HELP = new Set(["/albums/new", "/invitations/new", "/live-share/new"]);
const HELP_CONTENT: { match: (path: string) => boolean; entry: HelpEntry }[] = [
  { match: (p) => p === "/workspace", entry: { title: "Home", body: "Start a new album, invitation or website, or pick up your five most recent projects." } },
  { match: (p) => p.startsWith("/albums"), entry: { title: "Albums", body: "Every wedding album. Search, filter by status or event date, and open one to keep building." } },
  { match: (p) => p.startsWith("/invitations"), entry: { title: "Invitations", body: "Website, card and video invitations for each wedding." } },
  { match: (p) => p.startsWith("/projects"), entry: { title: "All projects", body: "Albums and invitations together, with the same search and filters." } },
  { match: (p) => p.startsWith("/workspace/event/"), entry: { title: "Wedding", body: "One wedding’s details, functions, uploads and the products made from it." } },
  { match: (p) => p.startsWith("/media"), entry: { title: "Media Library", body: "Logos, watermarks and files you reuse across projects." } },
  { match: (p) => p.startsWith("/business"), entry: { title: "Business", body: "Your studio’s business: what needs attention today, every enquiry and client with their follow-ups, and the booking calendar." } },
  { match: (p) => p.startsWith("/analytics"), entry: { title: "Analytics", body: "Plan, storage and credits, counted from real records. Nothing is estimated." } },
  { match: (p) => p.startsWith("/plan"), entry: { title: "Plan & Usage", body: "What your plan includes and what you’ve used. Limits show only once they’re configured." } },
  { match: (p) => p.startsWith("/studio"), entry: { title: "My Studio Profile", body: "Your studio name, logo and contacts. New projects copy them once; existing work keeps its own copy." } },
  { match: (p) => p.startsWith("/settings"), entry: { title: "Settings", body: "Appearance, language, notifications, account, privacy and support." } },
  { match: (p) => p.startsWith("/legal"), entry: { title: "Policies", body: "Dreamshooter’s policies. Text appears here once it has been supplied." } },
  { match: (p) => p.startsWith("/help"), entry: { title: "Help", body: "Contact support, report a problem privately, or share an idea." } },
  { match: (p) => p.startsWith("/tutorials"), entry: { title: "Tutorials", body: "Short videos by topic. Videos not recorded yet show Coming soon." } },
  { match: (p) => p.startsWith("/live-event"), entry: { title: "Live Share", body: "Guests sharing photos by QR during the wedding. Not built yet." } },
];

export function helpFor(path: string): HelpEntry | null {
  if (NO_HELP.has(path)) return null;
  return HELP_CONTENT.find((h) => h.match(path))?.entry ?? null;
}
