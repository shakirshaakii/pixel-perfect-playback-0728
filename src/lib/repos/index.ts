/**
 * The app's single source of repositories.
 *
 * Lovable Cloud is the default (src/lib/repos/cloud/); the local Demo mode
 * (src/lib/repos/demo/) stays available for testing via backend-choice.ts. To use another
 * backend, implement the interfaces in ./types.ts and return them here; the UI does not change.
 */
import { readBackendChoice } from "./backend-choice";
import { createCloudRepositories } from "./cloud";
import { createDemoRepositories } from "./demo";
import type { Repositories } from "./types";

export type * from "./types";

export const repos: Repositories = readBackendChoice() === "demo" ? createDemoRepositories() : createCloudRepositories();
