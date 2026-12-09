/** Interface preferences (pure, tested in src/test/settings-rules.test.ts). */
export const THEMES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEMES)[number];

/** Only notification types the app can really raise. Channels: in-app only until others exist. */
export const NOTIFICATION_TYPES = [
  { id: "uploadComplete", label: "Upload complete", body: "When a batch of photos or videos finishes uploading.", live: true },
  { id: "galleryExpiry", label: "Gallery expiry", body: "Before a shared gallery stops being available to guests.", live: false },
  { id: "storageAlert", label: "Storage alert", body: "When storage gets close to your plan's limit.", live: false },
  { id: "accountSecurity", label: "Account & security", body: "Sign-ins and changes to your account.", live: false },
  { id: "productUpdates", label: "Product updates", body: "New Dreamshooter features.", live: false },
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number]["id"];

export type Preferences = {
  theme: Theme;
  language: string;
  /** In-app notifications per type. */
  notifications: Record<NotificationType, boolean>;
  /** Business side menu at wide screens: open (default) or folded to icons. */
  businessNav?: "expanded" | "collapsed";
};

export const defaultPreferences: Preferences = {
  theme: "system",
  language: "en",
  notifications: { uploadComplete: true, galleryExpiry: true, storageAlert: true, accountSecurity: true, productUpdates: false },
};

/** Fill gaps from older saved data and drop unknown values. */
export function normalizePreferences(saved: Partial<Preferences> | undefined, supported: readonly string[]): Preferences {
  const theme = (THEMES as readonly unknown[]).includes(saved?.theme) ? (saved!.theme as Theme) : defaultPreferences.theme;
  const language = saved?.language && supported.includes(saved.language) ? saved.language : defaultPreferences.language;
  return { theme, language, notifications: { ...defaultPreferences.notifications, ...(saved?.notifications ?? {}) }, ...(saved?.businessNav === "collapsed" || saved?.businessNav === "expanded" ? { businessNav: saved.businessNav } : {}) };
}

export function resolveTheme(theme: Theme, systemDark: boolean): "light" | "dark" {
  return theme === "system" ? (systemDark ? "dark" : "light") : theme;
}
