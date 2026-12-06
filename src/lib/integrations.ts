/**
 * Integrations that are actually built. Each entry must have a working connect and
 * disconnect; until one exists this list stays empty and the tab says so.
 */
export type IntegrationEntry = { id: string; name: string; permissions: string[]; connected: boolean; lastSyncAt: number | null };

export function availableIntegrations(): IntegrationEntry[] {
  return [];
}
