/**
 * Legal and support content. Text is supplied by the studio owner; null shows a clear
 * "Policy text to be supplied" placeholder. Dreamshooter never writes legal text itself.
 */
export type LegalPage = { slug: string; title: string; summary: string; body: string | null; updatedAt: string | null };

export const LEGAL_PAGES: readonly LegalPage[] = [
  { slug: "privacy", title: "Privacy Policy", summary: "How studio and client data is collected and used.", body: null, updatedAt: null },
  { slug: "terms", title: "Terms of Service", summary: "The terms for using Dreamshooter.", body: null, updatedAt: null },
  { slug: "photo-guest-privacy", title: "Photo & Guest Privacy", summary: "How wedding photos and guest details are shared.", body: null, updatedAt: null },
  { slug: "face-search-privacy", title: "Face Search Privacy", summary: "How face matching works and how guests can opt out.", body: null, updatedAt: null },
  { slug: "cookies", title: "Cookie Policy", summary: "Which cookies and local storage are used.", body: null, updatedAt: null },
];

export const SUPPORT = {
  /** Privacy requests open an email to this address; null shows "Not connected". */
  privacyEmail: null as string | null,
  supportEmail: null as string | null,
  helpCentreUrl: null as string | null,
};

export const PRIVACY_REQUEST_TYPES = ["Access my data", "Correct my data", "Delete my data"] as const;

/** mailto link for a privacy request, or null when no address is configured. */
export function privacyRequestLink(to: string | null, input: { type: string; name: string; email: string; details: string }): string | null {
  if (!to) return null;
  const subject = `Privacy request: ${input.type}`;
  const body = `Request: ${input.type}\nName: ${input.name}\nEmail: ${input.email}\n\n${input.details}`;
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
