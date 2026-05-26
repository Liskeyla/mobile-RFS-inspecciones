export type CapturedMedia = {
  id: string;
  uri: string;
  kind: 'photo' | 'video';
  /** Duración en ms para videos */
  durationMs?: number;
};
