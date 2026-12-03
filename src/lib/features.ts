/** Feature flags. A disabled feature shows a quiet "Coming soon" state, never a broken page. */
export const features = {
  tutorials: false,
  ideaBoard: false,
  website: false,
  business: false,
  invitation: false,
  liveEvent: false,
} as const;

export type FeatureName = keyof typeof features;

export function isEnabled(name: FeatureName): boolean {
  return features[name];
}
