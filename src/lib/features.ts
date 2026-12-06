/** Feature flags. A disabled feature shows a quiet "Coming soon" state, never a broken page. */
export const features = {
  tutorials: false,
  ideaBoard: false,
  website: true,
  business: true,
  analytics: true,
  invitation: true,
  liveEvent: false,
  settings: false,
} as const;

export type FeatureName = keyof typeof features;

export function isEnabled(name: FeatureName): boolean {
  return features[name];
}
