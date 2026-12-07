/** Add only licensed files. A track without a file or licence note is never offered. */
export type LicensedTrack = {
  id: string;
  title: string;
  mood:
    | "Romantic"
    | "Emotional"
    | "Cinematic"
    | "Elegant"
    | "Piano"
    | "Orchestral"
    | "Celebration"
    | "Soft instrumental";
  duration: number;
  filePath: string;
  licenceNote: string;
};
export const tracksConfig: LicensedTrack[] = [];
export const licensedTracks = tracksConfig.filter(
  (t) => t.filePath && t.licenceNote.trim() && t.duration > 0,
);
