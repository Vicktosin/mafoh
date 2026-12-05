/**
 * Stars and passing (phase 2, part 3). Pure, shared by every mission.
 *
 * A mission measures `got` of `total` (answers right, rubric points, errors found, jobs done...). Thresholds say how
 * many are needed for 1, 2 and 3 stars. Levels 1 and 2 use the lenient thresholds; 1 star passes. After the "Show me
 * how" worked example, the next try always earns at least the passing star (never block for more than 3 tries).
 * Private data only lowers the stars and shows a gentle warning; it never fails the mission.
 */

export interface LevelRules { minStars: number; challengePass: number; hintAfter: number; showMeAfter: number; challengeWaitMinutes?: number }
export const DEFAULT_RULES: Record<string, LevelRules> = {
  L1: { minStars: 1, challengePass: 3, hintAfter: 2, showMeAfter: 3, challengeWaitMinutes: 0 },
  L2: { minStars: 1, challengePass: 3, hintAfter: 2, showMeAfter: 3, challengeWaitMinutes: 0 },
  BL3: { minStars: 2, challengePass: 4, hintAfter: 2, showMeAfter: 3, challengeWaitMinutes: 10 },
  L4: { minStars: 2, challengePass: 4, hintAfter: 2, showMeAfter: 3, challengeWaitMinutes: 10 },
};

/** [needed for 1 star, for 2 stars, for 3 stars] out of `total`. */
export type Thresholds = [number, number, number];

export function starsFor(got: number, th: Thresholds): 0 | 1 | 2 | 3 {
  return got >= th[2] ? 3 : got >= th[1] ? 2 : got >= th[0] ? 1 : 0;
}

export interface StarResult { stars: 0 | 1 | 2 | 3; passed: boolean; warning: string | null; boosted: boolean }

export function finalStars(o: { got: number; th: Thresholds; rules: LevelRules; privateData?: string | null; shownHow?: boolean }): StarResult {
  let stars = starsFor(o.got, o.th);
  let warning: string | null = null;
  if (o.privateData) {
    warning = `Careful: your request included ${o.privateData}. Keep private details out of AI tools.`;
    // Lowers the stars but never below the passing star if the work itself passed.
    if (stars > o.rules.minStars) stars = (stars - 1) as 0 | 1 | 2 | 3;
  }
  let boosted = false;
  if (o.shownHow && stars < o.rules.minStars) { stars = o.rules.minStars as 0 | 1 | 2 | 3; boosted = true; }
  return { stars, passed: stars >= o.rules.minStars, warning, boosted };
}

/** Encouraging words only (never "Wrong", "Failed" or "Bad"). */
export function headline(stars: number, passed: boolean): string {
  return stars >= 3 ? "You got it" : stars === 2 ? "Great work" : passed ? "Nice start" : "Almost there";
}

/** What the learner sees after each try: hint after N tries, "Show me how" after M tries. */
export function helpFor(tries: number, rules: LevelRules, passed: boolean) {
  return { hint: !passed && tries >= rules.hintAfter, showMe: !passed && tries >= rules.showMeAfter };
}
