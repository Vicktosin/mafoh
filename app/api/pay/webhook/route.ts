import { z } from "zod";
import { handleWebhook, verifyWebhookSignature } from "@mafoh/billing/server";

const Event = z.object({ event: z.string(), data: z.object({ reference: z.string().max(80), amount: z.number().int(), status: z.string(), currency: z.string().max(3).optional() }).passthrough() });

/** Paystack webhook (spec 12): signature verified, idempotent by reference. */
export async function POST(req: Request) {
  const body = await req.text();
  if (!verifyWebhookSignature(body, req.headers.get("x-paystack-signature"))) return new Response("bad signature", { status: 401 });
  const parsed = Event.safeParse(JSON.parse(body));
  if (!parsed.success) return new Response("bad payload", { status: 400 });
  await handleWebhook(parsed.data);
  return new Response("ok");
}
