/** Device-only browser-install preference, not studio or business data. */
const KEY = "dreamshooter.install-dismissed-until";
export const installPreferences = {
  read(): number {
    try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; }
  },
  write(until: number): void {
    try { localStorage.setItem(KEY, String(until)); } catch { /* private browsing */ }
  },
};