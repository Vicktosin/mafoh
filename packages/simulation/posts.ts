/** Simulated social posts (prototype: makePosts, PAL, POSTTYPES, COMMENTS). */
import { NAMES, naira, rnd } from "@mafoh/shared/format";
import type { Post } from "./types";
import type { World } from "./world";

export const PAL: [string, string][] = [["#FF5B3A", "#FFFFFF"], ["#1A1B3A", "#FFC53D"], ["#1FC28B", "#0B2B20"], ["#B9A7FF", "#1A1B3A"], ["#FFC53D", "#1A1B3A"], ["#FFF1E6", "#C7381A"]];
export const POSTTYPES: [string, string, string][] = [
  ["Offer", "{n}", "10% off this week"],
  ["New in", "{n}", "Fresh stock just landed"],
  ["Tip", "How to choose {n}", "Save this for later"],
  ["Behind the scenes", "Packing your orders", "A morning at {biz}"],
  ["Customer love", "\"Fast delivery, great price\"", "Thank you for choosing {biz}"],
  ["Question", "Which one would you pick?", "Tell us in the comments"],
];
export const COMMENTS = ["How much for 2?", "Do you deliver to Gwarinpa?", "I ordered last week, very good", "Is this still available?", "Price please", "Love this!", "Sent you a DM", "Una dey open Sunday?", "My sister needs this", "Good service"];

export function makePosts(world: World, agentName: string, quality = 1, count = 9): Post[] {
  const T = world;
  return Array.from({ length: count }, (_, j) => {
    const ty = POSTTYPES[j % POSTTYPES.length], it = T.items[j % T.items.length], pal = PAL[j % PAL.length];
    const f = (s: string) => s.replace("{n}", it.n).replace("{biz}", T.bizName);
    const base = (T.volume + 40) * quality;
    const likes = Math.round(base * (0.8 + rnd(j + 1) * 1.6));
    const comments = Math.round(likes * (0.06 + rnd(j + 7) * 0.08));
    const reach = Math.round(likes * (6 + rnd(j + 3) * 5));
    const saves = Math.round(likes * (0.05 + rnd(j + 5) * 0.1));
    const dms = Math.max(1, Math.round(comments * 0.6));
    const caption =
      ty[0] === "Offer" ? `This week only at {biz}: 10% off ${it.n}. Now ${naira(it.p * 0.9)} instead of ${naira(it.p)}. Send us a message to order.`
      : ty[0] === "New in" ? `Fresh stock of ${it.n} just arrived at {biz}. ${naira(it.p)}. Same-day delivery in town.`
      : ty[0] === "Tip" ? `Not sure which ${it.n} is right for you? Here's what our customers ask most. Save this post.`
      : ty[0] === "Behind the scenes" ? "Every order at {biz} is packed by hand before 10 am. Here's how we get yours ready."
      : ty[0] === "Customer love" ? "Nothing makes our day like your messages. Thank you for trusting {biz}."
      : "Two favourites, one choice. Which would you pick? Tell us below.";
    return {
      type: ty[0], title: f(ty[1]), line: f(ty[2]), item: { n: it.n, p: it.p }, pal, likes, comments, reach, saves, dms,
      day: 1 + Math.floor(j / 1.3), hour: ["7 pm", "12 noon", "8 pm", "6 pm", "9 am"][j % 5],
      caption: f(caption),
      comm: [0, 1, 2].map((c) => {
        const t = COMMENTS[(j * 2 + c) % COMMENTS.length];
        return {
          n: NAMES[(j * 3 + c) % NAMES.length], t,
          r: c === 0 ? `${agentName}: ${/price|how much/i.test(t) ? `Hi! It's ${naira(it.p)}. Send us a DM to order.` : "Thank you! Send us a DM and we will sort you out."}` : "",
        };
      }),
    };
  });
}

/** Price shown on a post tile, or null when the tile has no price chip. */
export const tilePrice = (p: Post): number | null => (p.type === "Offer" ? p.item.p * 0.9 : p.type === "New in" ? p.item.p : null);

/** Pick the post that fits a task: 0 offer, 1 new in, 2 thank-you style. */
export function pickPost(posts: Post[], j: number): Post {
  const want = [/Offer/, /New in/, /Customer|Behind|Tip/][j || 0] ?? /Offer/;
  return posts.find((p) => want.test(p.type)) || posts[0];
}
