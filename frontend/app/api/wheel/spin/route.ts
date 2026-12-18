import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { WHEEL_SPIN_RATE_LIMIT, WHEEL_SPIN_RATE_WINDOW_MS } from "@/lib/wheel/config";
import { hashWheelIp, performWheelSpin, type SpinRequest } from "@/lib/wheel/spin-service";

export const dynamic = "force-dynamic";

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function POST(request: Request) {
  let body: SpinRequest = {};
  try {
    body = (await request.json()) as SpinRequest;
  } catch {
    return NextResponse.json({ status: "error", error: "validation" }, { status: 400 });
  }

  const ip = clientIp(request);
  const limit = checkRateLimit(`wheel-spin:${ip}`, WHEEL_SPIN_RATE_LIMIT, WHEEL_SPIN_RATE_WINDOW_MS);
  if (!limit.allowed) {
    return NextResponse.json(
      { status: "error", error: "rate_limited" },
      { status: 429, headers: { "Retry-After": String(Math.ceil(limit.retryAfterMs / 1000)) } },
    );
  }

  try {
    const result = await performWheelSpin({
      request: body,
      ipHash: hashWheelIp(ip),
    });
    return NextResponse.json(result.body, { status: result.httpStatus });
  } catch (error) {
    console.error("[wheel] spin failed", error);
    return NextResponse.json({ status: "error", error: "server" }, { status: 500 });
  }
}
