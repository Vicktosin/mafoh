/**
 * Typed analytics (spec 14.7). Sends to PostHog when NEXT_PUBLIC_POSTHOG_KEY is set and the
 * PostHog script is loaded; otherwise a no-op (logged in development).
 */
export type AnalyticsEvent =
  | ["landing_viewed", { utm?: Record<string, string> }]
  | ["checkup_started", Record<string, never>]
  | ["checkup_question_answered", { id: string }]
  | ["checkup_completed", Record<string, never>]
  | ["map_viewed", Record<string, never>]
  | ["opportunity_clicked", { kind: string }]
  | ["imagine_started", Record<string, never>]
  | ["imagine_built", { jobs: string[] }]
  | ["preview_tab_viewed", { tab: string; index: number }]
  | ["preview_next_clicked", Record<string, never>]
  | ["signup_started", Record<string, never>]
  | ["signup_completed", { method: string }]
  | ["paywall_viewed", Record<string, never>]
  | ["payment_started", { plan: string }]
  | ["payment_succeeded", { plan: string; amount: number; currency?: string }]
  | ["payment_failed", { reason: string }]
  | ["low_data_toggled", { on: boolean }]
  | ["curriculum_viewed", Record<string, never>]
  | ["levels_viewed", Record<string, never>]
  | ["level_chosen", { level: string; recommended: string }]
  | ["curriculum_level_opened", { level: string }]
  | ["curriculum_cta_clicked", { where?: string }]
  | ["mission_started", { id: string }]
  | ["mission_completed", { id: string; stars: number; tries: number }]
  | ["celebration_shown", { tier: string; reason: string }];

type PH = { capture: (e: string, p?: object) => void };

export function track<E extends AnalyticsEvent>(name: E[0], props?: E[1]) {
  if (typeof window === "undefined") return;
  const ph = (window as unknown as { posthog?: PH }).posthog;
  if (ph) ph.capture(name, props ?? {});
  else if (process.env.NODE_ENV !== "production") console.debug("[track]", name, props ?? {});
}
