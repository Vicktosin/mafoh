import { describe, it, expect } from "vitest";
import { LEVELS, LEVEL_ORDER } from "./curriculum";

describe("curriculum v1.0", () => {
  it("has 12, 12, 9, 9 and 8 lessons", () => {
    expect(LEVEL_ORDER.map((k) => LEVELS[k].lessons.length)).toEqual([12, 12, 9, 9, 8]);
  });
  it("every lesson has a habit, outcome, video brief, mission and a valid question", () => {
    const ids = new Set<string>();
    for (const k of LEVEL_ORDER) for (const l of LEVELS[k].lessons) {
      expect(["Choose", "Tell", "Check", "Care", "All four"]).toContain(l.habit);
      expect(l.outcome.length).toBeGreaterThan(10);
      expect(l.brief.cover.length).toBeGreaterThan(10);
      expect(l.missionLine.length).toBeGreaterThan(10);
      expect(ids.has(l.mission)).toBe(false);
      ids.add(l.mission);
      expect(l.q[2]).toBeLessThan(l.q[1].length);
    }
  });
  it("Level 4 starts as a draft", () => {
    expect(LEVELS.L4.draft).toBe(true);
  });
});
