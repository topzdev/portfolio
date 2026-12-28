import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { getStore } from "@netlify/blobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// All that is kept is a random id that changes with each donation: nothing about who gave, or how much.
const donations = () => getStore({
  name: "kofi",
  consistency: "strong",
  // A signal keeps Next from teeing the response: Blobs cancels bodies it doesn't need, and on a teed one that never returns.
  fetch: (url, options) => fetch(url, { ...(options as RequestInit), signal: AbortSignal.timeout(8000) }),
});
const digest = (text: string) => createHash("sha256").update(text).digest();

/** Ko-fi's webhook: form data with a `data` field of JSON. Never log it, it has the donor's name, email and message. */
export async function POST(request: Request) {
  const token = process.env.KOFI_VERIFICATION_TOKEN;
  if (!token) return new Response(null, { status: 503 });
  let data;
  try {
    data = JSON.parse(String((await request.formData()).get("data")));
  } catch {
    return new Response(null, { status: 400 });
  }
  if (typeof data?.verification_token !== "string" || !timingSafeEqual(digest(data.verification_token), digest(token))) return new Response(null, { status: 401 });
  // A monthly supporter counts when they start, not at every renewal. Shop orders and commissions are not donations.
  if (data.type === "Donation" || (data.type === "Subscription" && data.is_first_subscription_payment)) await donations().set("last", randomUUID());
  return new Response(null);
}

export async function GET() {
  return Response.json({ last: await donations().get("last") }, { headers: { "Cache-Control": "no-store" } });
}
