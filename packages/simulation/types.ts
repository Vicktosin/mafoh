/**
 * Run event format (spec 8.2). This is the contract between the engines (scripted and live)
 * and the PhonePlayer. Unknown event types must be skipped by the player, never crash it.
 */

export type AppId =
  | "chats" | "social" | "phone" | "sms" | "mail" | "web" | "calendar" | "bank"
  | "stock" | "team" | "customers" | "records" | "studio" | "askai" | "ads" | "mafoh";

export interface Post {
  type: string;
  title: string;
  line: string;
  item: { n: string; p: number };
  pal: [string, string];
  likes: number;
  comments: number;
  reach: number;
  saves: number;
  dms: number;
  day: number;
  hour: string;
  caption: string;
  comm: { n: string; t: string; r: string }[];
}

export interface ListRow { title: string; sub: string; chip: string; c: "ok" | "bad" | "warn" | "muted" }

/** `why`: the agent's one-line reason for this step, recorded for replay (scope correction item 2). */
interface Base { cap?: string; fail?: boolean; why?: string }
export type PhoneEvent =
  | (Base & { t: "notif"; app: string; text: string })
  | (Base & { t: "notif2"; app: string; text: string; day: number })
  | (Base & { t: "in"; text: string; who?: string })
  | (Base & { t: "out"; text: string; who?: string })
  | (Base & { t: "typing" })
  | (Base & { t: "tool"; text: string; ok: boolean })
  | (Base & { t: "note"; text: string })
  | (Base & { t: "bad"; text: string; fail: true })
  | (Base & { t: "doc"; title: string; lines: string[] })
  | (Base & { t: "say"; who: string; text: string })
  | (Base & { t: "compose"; part: "tile" | "design" | "caption" | "share"; post: Post })
  | (Base & { t: "like"; n: number })
  | (Base & { t: "comment"; c: { n: string; t: string } })
  | (Base & { t: "reply"; c: { n: string; t: string } })
  | (Base & { t: "section"; sec: "hero" | "products" | "reviews" | "order" | "footer" })
  | (Base & { t: "tap" })
  | (Base & { t: "row"; row: ListRow })
  | (Base & { t: "prompt"; text: string })
  | (Base & { t: "gen"; label: string })
  | (Base & { t: "result"; kind: "image" | "video" | "book"; post?: Post; title?: string })
  | (Base & { t: "done"; text: string })
  /** Ads Manager: a campaign setting filled in (creative carries the ad picture), the ad going live, tracking switched on, a result. */
  | (Base & { t: "adfield"; k: "goal" | "audience" | "creative" | "budget" | "keywords" | "search"; v: string; post?: Post })
  | (Base & { t: "adlive"; text: string })
  | (Base & { t: "adtrack"; k: "ga" | "pixel" })
  | (Base & { t: "adstat"; label: string; v: string; hl?: "ok" | "bad" })
  | (Base & { t: "stat"; i: number })
  | (Base & { t: "chart" });

export type SceneApp = "chat" | "call" | "feed" | "browser" | "list" | "mail" | "lock" | "dash" | "studio" | "ads";

export interface Scene {
  app: SceneApp;
  theme?: "wa" | "ig" | "sms";
  mode?: "compose" | "post";
  title: string;
  sub?: string;
  color?: string;
  post?: Post;
  /** Dashboard (impact) scene data. */
  stats?: [string, number, string][];
  chart?: number[];
  events: PhoneEvent[];
  /** Task indexes this scene belongs to (task-focused playback). */
  tk?: number[];
}

/** A scene list. playN, when set, plays only the first N scenes; the rest stay explorable. */
export type SceneList = Scene[] & { playN?: number };
