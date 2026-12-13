import { createHmac, timingSafeEqual } from "node:crypto";

const PURPOSE = "cart-reminder";

export function unsubscribeSecret(): string | null {
  const secret =
    process.env.EMAIL_UNSUBSCRIBE_SECRET?.trim() ||
    process.env.ENCRYPTION_KEY?.trim() ||
    process.env.CRON_SECRET?.trim() ||
    "";
  return secret || null;
}

export function signCartReminderUnsubscribe(email: string, ttlSeconds = 60 * 60 * 24 * 180): string {
  const secret = unsubscribeSecret();
  if (!secret) throw new Error("Unsubscribe signing secret is not configured");
  const payload = Buffer.from(
    JSON.stringify({
      email: email.trim().toLowerCase(),
      purpose: PURPOSE,
      exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    }),
  ).toString("base64url");
  const sig = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyCartReminderUnsubscribe(token: string): { email: string } | null {
  const secret = unsubscribeSecret();
  if (!secret) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");
  const actualBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      email?: unknown;
      purpose?: unknown;
      exp?: unknown;
    };
    if (data.purpose !== PURPOSE || typeof data.email !== "string" || !data.email.includes("@")) return null;
    if (typeof data.exp !== "number" || data.exp < Math.floor(Date.now() / 1000)) return null;
    return { email: data.email };
  } catch {
    return null;
  }
}
