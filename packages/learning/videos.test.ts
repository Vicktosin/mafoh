import { describe, it, expect } from "vitest";
import { LEVELS } from "./curriculum";
import { VIDEO_PICKS, toSeconds } from "./videos";
import { playableSegments } from "./playable";

describe("checked video list", () => {
  it("every pick points at a real lesson with a valid YouTube id and time range", () => {
    for (const p of VIDEO_PICKS) {
      expect(LEVELS[p.level].lessons[p.order], `${p.level} ${p.order}`).toBeTruthy();
      expect(p.id).toMatch(/^[\w-]{11}$/);
      expect(toSeconds(p.end)).toBeGreaterThan(toSeconds(p.start));
      expect(p.channel.length).toBeGreaterThan(1);
    }
  });
  it("has one main per lesson and no role twice", () => {
    const seen = new Set<string>();
    for (const p of VIDEO_PICKS) {
      const k = `${p.level}:${p.order}:${p.role}`;
      expect(seen.has(k), k).toBe(false);
      seen.add(k);
    }
    for (const p of VIDEO_PICKS) if (p.role !== "main") expect(seen.has(`${p.level}:${p.order}:main`)).toBe(true);
    expect(VIDEO_PICKS.filter((p) => p.role === "main").length).toBe(41); // every lesson with a video: 12 + 12 + 6 in Levels 1-3, 9 in career Level 3, plus 2 in Level 4
  });
});

describe("playableSegments", () => {
  const seg = (id: string, role: string, videoId: string) => ({ id, role, videoId, startS: 0, endS: 60, note: null });
  const vid = (id: string, unavailable = false) => ({ id, source: "youtube", url: `https://youtu.be/${id}`, title: null, channel: null, unavailable });
  const segs = [seg("s1", "main", "m"), seg("s2", "backup", "b"), seg("s3", "second", "x"), seg("s4", "second_backup", "y")];

  it("plays main then second, and hides backups", () => {
    expect(playableSegments(segs, [vid("m"), vid("b"), vid("x"), vid("y")]).map((s) => s.id)).toEqual(["s1", "s3"]);
  });
  it("swaps in a backup when a video is marked unavailable", () => {
    expect(playableSegments(segs, [vid("m", true), vid("b"), vid("x", true), vid("y")]).map((s) => s.id)).toEqual(["s2", "s4"]);
  });
  it("skips a video with no usable backup", () => {
    expect(playableSegments([seg("s1", "main", "m")], [vid("m", true)])).toEqual([]);
  });
});
