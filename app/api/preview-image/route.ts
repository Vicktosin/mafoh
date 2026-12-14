/**
 * GET /api/preview-image?item=&type=: one AI-made product photo for the free preview's posts.
 *
 * Made by the AI key pool (admin > AI keys): any key marked for images, in rotation (Cloudflare FLUX, OpenAI images,
 * others). The prompt is built here from a product name and business type only (never free text), so the route cannot
 * be used to make other images. Responses are cached by the CDN for a day, so the same product is made once.
 * With no image key it answers 404 and the browser falls back to a free keyless service.
 */
import { hasPool, poolImage } from "@mafoh/ai/pool-server";

const WINDOW_MS = 60_000, PER_WINDOW = 4;
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > PER_WINDOW;
}

const clean = (v: string | null, max: number) => (v ?? "").replace(/[^\p{L}\p{N} ,.'()&/-]/gu, "").trim().slice(0, max);

export async function GET(req: Request) {
  if (!(await hasPool("image"))) return new Response(null, { status: 404 });
  const q = new URL(req.url).searchParams;
  const item = clean(q.get("item"), 60), type = clean(q.get("type"), 40) || "small business";
  if (!item) return new Response(null, { status: 400 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return new Response(null, { status: 429 });

  const prompt = `Professional product advert photo of ${item} for a small ${type.toLowerCase()} business in Nigeria, bright natural light, clean background, appetising, high detail, no text, no words, no logos`;
  try {
    const img = await poolImage(prompt, "preview_image");
    return new Response(Buffer.from(img.bytes), { headers: { "content-type": img.type, "cache-control": "public, max-age=86400, s-maxage=86400" } });
  } catch {
    return new Response(null, { status: 502 });
  }
}
