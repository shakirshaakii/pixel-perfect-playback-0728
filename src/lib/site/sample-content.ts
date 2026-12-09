/**
 * Sample content every template preview shows: wedding and photographer copy only.
 * Studio facts come from the Studio Profile when they are filled in.
 *
 * Photos use existing project asset pointers. A supplied sample bucket can replace this
 * mapping later; never hotlink stock or invent photographer portraits.
 */
import ceremony from "@/assets/dreamshooter-cover-ceremony.jpg.asset.json";
import garden from "@/assets/dreamshooter-cover-garden.jpg.asset.json";
import reception from "@/assets/dreamshooter-cover-reception.jpg.asset.json";
import type { StudioProfile } from "@/lib/workspace-model";

export const photoKinds = ["couple", "ceremony", "reception", "details", "venue", "portrait"] as const;
export type PhotoKind = (typeof photoKinds)[number];

export const photoKindLabel: Record<PhotoKind, string> = {
  couple: "Couple", ceremony: "Ceremony", reception: "Reception", details: "Details", venue: "Venue", portrait: "Photographer",
};

/** Existing project wedding assets; no photographer portrait asset has been supplied. */
export const samplePack: Record<PhotoKind, string[]> = {
  couple: [garden.url, ceremony.url, reception.url], ceremony: [ceremony.url],
  reception: [reception.url], details: [ceremony.url, reception.url], venue: [garden.url], portrait: [],
};

export function samplePhotoUrl(kind: PhotoKind, index: number): string | null {
  const files = samplePack[kind];
  if (!files.length) return null;
  const file = files[index % files.length];
  return file ?? null;
}

export type SiteContent = {
  studio: string;
  photographer: string;
  location: string;
  hero: { heading: string; subtitle: string; button: string };
  intro: string;
  bio: string;
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  instagram: string;
  socials: string[];
  services: { name: string; description: string; from: string }[];
  packages: { name: string; price: string; items: string[]; highlight: boolean }[];
  projects: { title: string; place: string; kind: PhotoKind }[];
  reviews: { couple: string; text: string; place: string }[];
  process: { name: string; description: string }[];
  journey: { year: string; text: string }[];
  philosophy: string;
  awards: string[];
  faq: { q: string; a: string }[];
  team: { name: string; role: string }[];
  journal: { title: string; date: string }[];
  cta: { heading: string; button: string };
};

type ProfileFacts = Pick<StudioProfile, "name" | "photographer" | "email" | "phone" | "address" | "instagram" | "description">;

export function sampleSiteContent(profile?: Partial<ProfileFacts>): SiteContent {
  const studio = profile?.name?.trim() || "Lumen Wedding Studio";
  const photographer = profile?.photographer?.trim() || "The Lumen team";
  const city = (profile?.address ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(-2, -1)[0] ?? "Kochi";
  return {
    studio,
    photographer,
    location: city,
    hero: {
      heading: "Wedding stories, told honestly",
      subtitle: profile?.description?.trim() || "Quiet, honest wedding photography for couples who want to remember how it felt.",
      button: "Check your date",
    },
    intro: `We are ${studio}, a small wedding photography studio. We stay close, keep out of the way and photograph the moments you would otherwise miss.`,
    bio: `${photographer} has photographed weddings for over ten years, from intimate Nikahs to three-day celebrations. Every couple gets the same calm presence, careful eye and an album that lasts for generations.`,
    email: profile?.email?.trim() || "hello@yourstudio.com",
    phone: profile?.phone?.trim() || "+91 00000 00000",
    whatsapp: profile?.phone?.trim() || "+91 00000 00000",
    address: profile?.address?.trim() || "Your studio address",
    instagram: profile?.instagram?.trim() || "@yourstudio",
    socials: ["Instagram", "WhatsApp", "YouTube", "Pinterest"],
    services: [
      { name: "Wedding photography", description: "Full-day coverage from getting ready to the last dance.", from: "From ₹1,20,000" },
      { name: "Pre-wedding sessions", description: "A relaxed session at a place that means something to you.", from: "From ₹35,000" },
      { name: "Wedding films", description: "A cinematic film and a short highlight for sharing.", from: "From ₹90,000" },
      { name: "Albums & prints", description: "Hand-bound heirloom albums, designed with you.", from: "From ₹25,000" },
    ],
    packages: [
      { name: "Essential", price: "₹1,20,000", items: ["One photographer", "8 hours of coverage", "Online gallery"], highlight: false },
      { name: "Signature", price: "₹2,40,000", items: ["Two photographers", "Two days of coverage", "Highlight film", "30-page album"], highlight: true },
      { name: "Heirloom", price: "₹3,80,000", items: ["Photo and film team", "All events", "Pre-wedding session", "Two albums"], highlight: false },
    ],
    projects: [
      { title: "Aisha & Rahul", place: "Kochi", kind: "couple" },
      { title: "Meera & Arjun", place: "Guruvayur", kind: "ceremony" },
      { title: "Sara & Daniel", place: "Kumarakom", kind: "venue" },
      { title: "Fathima & Adil", place: "Kozhikode", kind: "reception" },
      { title: "Diya & Karan", place: "Udaipur", kind: "details" },
      { title: "Anna & Joel", place: "Munnar", kind: "couple" },
    ],
    reviews: [
      { couple: "Aisha & Rahul", text: "We barely noticed them on the day, and then the photos made us cry. Every moment we cared about is there.", place: "Kochi" },
      { couple: "Meera & Arjun", text: "Calm, kind and so organised. Our families still talk about how easy they made everything.", place: "Guruvayur" },
      { couple: "Sara & Daniel", text: "The album is the most precious thing we own. Worth every rupee.", place: "Kumarakom" },
    ],
    process: [
      { name: "Meet & plan", description: "We listen to your plans, learn what matters to you and shape a calm photography timeline." },
      { name: "Celebrate", description: "Enjoy your day while we quietly capture the people, details and moments around you." },
      { name: "Relive", description: "Choose your favourites from your private gallery and create an album to share for generations." },
    ],
    journey: [
      { year: "2014", text: "First wedding, with a borrowed camera" },
      { year: "2017", text: "Opened the studio" },
      { year: "2021", text: "Two hundred weddings photographed" },
      { year: "Today", text: "A small team, a few weddings a month" },
    ],
    philosophy: "I don’t direct your day. I watch it closely, and keep what you will want to remember.",
    awards: ["Featured wedding · 2025", "Top 50 wedding photographers", "Album of the year", "Kerala wedding awards"],
    faq: [
      { q: "How far ahead should we book?", a: "Most couples book 8 to 12 months ahead. Message us with your date and we’ll tell you straight away." },
      { q: "Do you travel?", a: "Yes, anywhere in India and abroad. Travel is quoted separately." },
      { q: "When do we get our photos?", a: "A preview within a week, the full gallery within six weeks." },
      { q: "Can we choose our album design?", a: "Always. We design it with you and you approve every page." },
    ],
    team: [
      { name: photographer, role: "Lead photographer" },
      { name: "Second photographer", role: "Photography" },
      { name: "Film maker", role: "Wedding films" },
    ],
    journal: [
      { title: "A monsoon wedding in Kumarakom", date: "March 2026" },
      { title: "Five things to plan for your Nikah photos", date: "February 2026" },
      { title: "Behind the album: Meera & Arjun", date: "January 2026" },
    ],
    cta: { heading: "Now booking weddings for next season", button: "Check your date" },
  };
}
