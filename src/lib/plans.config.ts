/**
 * Plan catalogue. Every limit and price is nullable and starts as null on purpose:
 * real values arrive only from the studio owner's approved configuration. null renders "Not set".
 */
export type PlanId = "free" | "starter" | "professional" | "studio" | "customize";
export type RecurringLimit = { amount: number | null; /** Reset period for recurring allowances. */ resets: "monthly" | "yearly" | null };

export type PlanConfig = {
  id: PlanId;
  name: string;
  /** Price in integer minor units per billing cycle; null until approved. */
  priceMinor: number | null;
  cycle: "monthly" | "yearly" | null;
  limits: {
    storageBytes: number | null;
    activeGalleries: number | null;
    publishedProjects: number | null;
    teamSeats: number | null;
    aiCredits: RecurringLimit;
    faceSearches: RecurringLimit;
    whatsappMessages: RecurringLimit;
  };
  /** Features included, in plain words. Empty until approved. */
  included: string[];
  /** Set only when "Unlimited" is configured and defined for this plan. */
  unlimited: { feature: string; definition: string }[];
};

const empty = (id: PlanId, name: string): PlanConfig => ({
  id,
  name,
  priceMinor: null,
  cycle: null,
  limits: {
    storageBytes: null,
    activeGalleries: null,
    publishedProjects: null,
    teamSeats: null,
    aiCredits: { amount: null, resets: null },
    faceSearches: { amount: null, resets: null },
    whatsappMessages: { amount: null, resets: null },
  },
  included: [],
  unlimited: [],
});

export const PLANS: readonly PlanConfig[] = [
  empty("free", "Free"),
  empty("starter", "Starter"),
  empty("professional", "Professional"),
  empty("studio", "Studio"),
  empty("customize", "Customize"),
];
