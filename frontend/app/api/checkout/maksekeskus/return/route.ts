import { NextResponse } from "next/server";
import {
  parseMaksekeskusReturnRequest,
  processMaksekeskusReturnPayload,
} from "@/lib/maksekeskus-return";
import { verifyAndCompleteMaksekeskusOrderByNumber } from "@/lib/maksekeskus-order";
import { validatePaymentReturnMac } from "@/lib/maksekeskus";

export const dynamic = "force-dynamic";

function successRedirect(request: Request, orderNumber: string, locale: string): NextResponse {
  const url = new URL(request.url);
  // Telegram Mini App checkout returns here with channel=tg
  if (url.searchParams.get("channel")?.trim() === "tg") {
    const target = new URL("/tg/success", `${url.protocol}//${url.host}`);
    target.searchParams.set("provider", "maksekeskus");
    target.searchParams.set("orderNumber", orderNumber);
    return NextResponse.redirect(target, { status: 303 });
  }
  const prefix = locale === "lv" || locale === "en" ? `/${locale}` : "";
  const target = new URL(`${prefix}/checkout/success`, `${url.protocol}//${url.host}`);
  target.searchParams.set("provider", "maksekeskus");
  target.searchParams.set("orderNumber", orderNumber);
  return NextResponse.redirect(target, { status: 303 });
}

async function handleReturn(request: Request): Promise<NextResponse> {
  const url = new URL(request.url);
  let orderNumber = url.searchParams.get("orderNumber")?.trim() ?? "";
  const locale = url.searchParams.get("locale")?.trim() ?? "";

  const parsed = await parseMaksekeskusReturnRequest(request);
  if (parsed) {
    const macOk = await validatePaymentReturnMac(parsed.jsonString, parsed.mac);
    if (macOk) {
      await processMaksekeskusReturnPayload(parsed);
      if (!orderNumber) {
        orderNumber = orderNumberFromSignedReturn(parsed.jsonString);
      }
    } else if (orderNumber) {
      // Browser return still carries our orderNumber. Confirm via the API
      // when the signed payload cannot be used.
      await verifyAndCompleteMaksekeskusOrderByNumber(orderNumber);
    }
  } else if (orderNumber) {
    await verifyAndCompleteMaksekeskusOrderByNumber(orderNumber);
  }

  if (!orderNumber) {
    return NextResponse.json({ error: "Missing order number" }, { status: 400 });
  }

  return successRedirect(request, orderNumber, locale);
}

function orderNumberFromSignedReturn(jsonString: string): string {
  try {
    const payload = JSON.parse(jsonString) as { reference?: unknown };
    return typeof payload.reference === "string" ? payload.reference.trim() : "";
  } catch {
    return "";
  }
}

export async function GET(request: Request) {
  return handleReturn(request);
}

export async function POST(request: Request) {
  return handleReturn(request);
}
