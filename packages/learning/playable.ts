/** Which of a lesson's videos a learner watches (pure: no database access). */
import type * as schema from "@mafoh/db/schema";

type SegRow = Pick<typeof schema.videoSegments.$inferSelect, "id" | "role" | "videoId" | "startS" | "endS" | "note">;
type VidRow = Pick<typeof schema.videos.$inferSelect, "id" | "source" | "url" | "title" | "channel" | "unavailable">;
export interface PlayableSegment { id: string; startS: number; endS: number; note: string | null; video: { source: string; url: string | null; title: string | null; channel: string | null } | null }

/**
 * The segments a learner watches, in order: the main video, then the second video if there is one.
 * A main or second video marked unavailable in admin is replaced by its backup; with no usable backup it is skipped.
 */
export function playableSegments(segs: SegRow[], vids: VidRow[]): PlayableSegment[] {
  const vid = (s: SegRow) => vids.find((v) => v.id === s.videoId);
  const usable = (s: SegRow | undefined) => !!s && !vid(s)?.unavailable;
  const pick = (role: string, backup: string) => {
    const s = segs.find((x) => x.role === role);
    if (usable(s)) return s;
    return segs.find((x) => x.role === backup && usable(x));
  };
  return [pick("main", "backup"), pick("second", "second_backup")].filter((s): s is SegRow => !!s).map((s) => {
    const v = vid(s);
    return { id: s.id, startS: s.startS, endS: s.endS, note: s.note, video: v ? { source: v.source, url: v.url, title: v.title, channel: v.channel } : null };
  });
}
