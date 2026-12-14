import { createHmac, timingSafeEqual } from "node:crypto";

const PURPOSE = "ga4-purchase:v1";

/** Existing server secret. No new env var — purchase proof is an HMAC of the order number. */
export function ga4PurchaseSecret(): string | null {
  const secret =
    process.env.ENCRYPTION_KEY?.trim() ||
    process.env.MAKSEKESKUS_SECRET_KEY?.trim() ||
    process.env.STRIPE_WEBHOOK_SECRET?.trim() ||
    process.env.STRIPE_SECRET_KEY?.trim() ||
    "";
  return secret || null;
}

export function ga4PurchaseToken(orderNumber: string): string | null {
  const secret = ga4PurchaseSecret();
  const order = orderNumber.trim();
  if (!secret || !order) return null;
  return createHmac("sha256", secret).update(`${PURPOSE}:${order}`).digest("base64url");
}

export function ga4PurchaseTokenMatches(
  orderNumber: string,
  token: string | null | undefined,
): boolean {
  const expected = ga4PurchaseToken(orderNumber);
  const presented = token?.trim() ?? "";
  if (!expected || !presented) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(presented);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function withGa4PurchaseToken(returnUrl: string, orderNumber: string): string {
  const token = ga4PurchaseToken(orderNumber);
  if (!token) return returnUrl;
  try {
    const url = new URL(returnUrl);
    url.searchParams.set("pt", token);
    return url.toString();
  } catch {
    return returnUrl;
  }
}
