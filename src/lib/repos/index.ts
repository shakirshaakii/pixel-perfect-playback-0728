/**
 * The app's single source of repositories.
 *
 * To connect your own backend: implement the interfaces in ./types.ts (for example
 * createApiRepositories()) and return them here. The "Demo mode" badge disappears
 * automatically because a real implementation reports mode: "live".
 */
import { createDemoRepositories } from "./demo";
import type { Repositories } from "./types";

export type * from "./types";

export const repos: Repositories = createDemoRepositories();
