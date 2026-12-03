/**
 * Built-in wording suggestions. Everything goes through suggestWording() so a real AI
 * writer can replace it later without touching the editor. Suggestions are offered,
 * never applied without the photographer choosing one.
 */
import type { SlotId } from "./catalogue";

export type Tone = "classic" | "warm" | "modern" | "faith";
export const tones: { id: Tone; label: string }[] = [
  { id: "classic", label: "Classic" },
  { id: "warm", label: "Warm" },
  { id: "modern", label: "Modern" },
  { id: "faith", label: "Faith" },
];

export const languages = [
  { id: "en", label: "English", rtl: false },
  { id: "ar", label: "Arabic", rtl: true },
  { id: "ur", label: "Urdu", rtl: true },
  { id: "hi", label: "Hindi", rtl: false },
  { id: "ml", label: "Malayalam", rtl: false },
  { id: "ta", label: "Tamil", rtl: false },
  { id: "kn", label: "Kannada", rtl: false },
  { id: "te", label: "Telugu", rtl: false },
  { id: "bn", label: "Bengali", rtl: false },
  { id: "mr", label: "Marathi", rtl: false },
] as const;

type Library = Partial<Record<SlotId, Partial<Record<Tone, string[]>>>>;

const english: Library = {
  headline: {
    classic: ["Wedding Invitation", "Save the Date"],
    warm: ["We're getting married!", "Join us as we say I do"],
    modern: ["Save our date", "It's happening"],
    faith: ["Nikah Invitation", "Muhurtham Invitation", "With the blessings of God"],
  },
  blessing: {
    classic: ["Shubh Vivah", "With the blessings of our elders"],
    warm: ["With love from our families"],
    modern: [""],
    faith: ["بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", "Bismillah ir-Rahman ir-Rahim", "Shubha Muhurtham", "Om Shri Ganeshaya Namah", "In the name of the Father"],
  },
  intro: {
    classic: ["Together with their families", "Together with our families", "Mr. & Mrs. … request the honour of your presence"],
    warm: ["With joy in our hearts", "Two families, one celebration"],
    modern: ["You're invited", "Good news!"],
    faith: ["With the blessings of Allah", "With the blessings of our parents", "By the grace of God"],
  },
  connector: { classic: ["&", "and"], warm: ["and"], modern: ["+", "&"], faith: ["weds", "&"] },
  invite: {
    classic: ["request the honour of your presence at their wedding", "request the pleasure of your company", "invite you to celebrate their marriage"],
    warm: ["joyfully invite you to celebrate their wedding", "would love for you to join their celebration"],
    modern: ["are getting married", "are tying the knot — come celebrate"],
    faith: ["request the pleasure of your company at their Nikah", "solicit your gracious presence at the wedding", "invite you to witness their holy matrimony"],
  },
  closing: {
    classic: ["Reception to follow", "Black tie"],
    warm: ["Dinner, drinks and dancing to follow", "Your presence is the greatest gift"],
    modern: ["See you there", "Party to follow"],
    faith: ["Walima to follow", "Sadya lunch to follow", "Your blessings are our gift"],
  },
  message: {
    classic: ["We would be honoured to have you with us as we begin our life together."],
    warm: ["Our story is better with you in it. Come celebrate with us!", "Pour a cup of chai and save the date — we can't wait to see you."],
    modern: ["Big day. Small favour: be there."],
    faith: ["And among His signs is that He created for you mates, that you may find tranquillity in them.", "What God has joined together, let no one separate."],
  },
  rsvp: { classic: ["Kindly reply by", "RSVP"], warm: ["Let us know you're coming"], modern: ["Tap to RSVP"], faith: ["Kindly confirm your presence"] },
};

/**
 * Suggested phrases for one text line. Only English has a phrase library today;
 * other languages return nothing rather than a machine translation.
 */
export function suggestWording(slot: SlotId, tone: Tone, language: string): string[] {
  if (language !== "en") return [];
  const forSlot = english[slot];
  if (!forSlot) return [];
  const own = forSlot[tone] ?? [];
  const others = (Object.keys(forSlot) as Tone[]).filter((t) => t !== tone).flatMap((t) => forSlot[t] ?? []);
  return [...new Set([...own, ...others])].filter((p) => p.trim().length > 0);
}

export const slotLabels: Record<SlotId, string> = {
  monogram: "Monogram",
  blessing: "Top blessing",
  intro: "Intro line",
  partner1: "Partner 1 name",
  surname1: "Partner 1 surname",
  connector: "Connector",
  partner2: "Partner 2 name",
  surname2: "Partner 2 surname",
  invite: "Invite line",
  date: "Date",
  time: "Time",
  venue: "Venue",
  address: "Address",
  closing: "Closing line",
  rsvp: "RSVP line",
  parents: "Parents",
  message: "Message",
  headline: "Opening line",
};

/** Lines whose text comes from the shared wedding details unless overridden here. */
export const dataSlots: SlotId[] = ["monogram", "partner1", "surname1", "partner2", "surname2", "date", "time", "venue", "address", "parents"];

/** Guest-facing system labels (buttons, countdown, section titles). English for now; Phase 5 adds the rest. */
export const systemLabels = {
  en: { open: "Tap to open", days: "Days", hours: "Hours", minutes: "Minutes", seconds: "Seconds", events: "Celebrations", venue: "Venue", directions: "Get directions", countdown: "Counting down", photography: "Photography by", replay: "Replay", play: "Play", pause: "Pause", mute: "Mute", unmute: "Sound on", married: "Just married" },
} as const;
export type SystemLabels = (typeof systemLabels)["en"];
