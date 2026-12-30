import { EMAIL } from "@/lib/site";

const LIMITS = { name: 100, email: 200, message: 1500 };
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return fail(400, "We couldn’t read that message. Please try again.");

  // Hidden field that only bots fill in. Accept quietly and drop the message.
  if (text(body.website)) return Response.json({ ok: true });

  const name = text(body.name);
  const email = text(body.email);
  const message = text(body.message);
  if (!name || !email || !message) return fail(400, "Fill in your name, email and message.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, "That email address doesn’t look right.");
  if (name.length > LIMITS.name || email.length > LIMITS.email || message.length > LIMITS.message)
    return fail(400, `Keep the message under ${LIMITS.message} characters.`);

  const webhook = process.env.CONTACT_WEBHOOK_URL;
  if (!webhook) return fail(503, `This form isn’t connected yet. Please email ${EMAIL}.`);

  const summary = `New message from ${name} (${email})\n\n${message}`;
  const sent = await fetch(webhook, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // Discord reads `content`, Slack reads `text`.
    body: JSON.stringify({ content: summary, text: summary, allowed_mentions: { parse: [] } }),
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);

  if (!sent?.ok) return fail(502, `Your message didn’t go through. Please email ${EMAIL}.`);
  return Response.json({ ok: true });
}
