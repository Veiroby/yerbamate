import { NextResponse } from "next/server";
import {
  parseMaksekeskusReturnRequest,
  processMaksekeskusReturnPayload,
} from "@/lib/maksekeskus-return";
import { verifyAndCompleteMaksekeskusOrderByNumber } from "@/lib/maksekeskus-order";
import { validatePaymentReturnMac } from "@/lib/maksekeskus";
import { ga4PurchaseTokenMatches } from "@/lib/ga4-purchase-token";

export const dynamic = "force-dynamic";

function successRedirect(
  request: Request,
  orderNumber: string,
  locale: string,
  proof: { pt?: string; tx?: string },
): NextResponse {
  const url = new URL(request.url);
  // Telegram Mini App checkout returns here with channel=tg
  const target =
    url.searchParams.get("channel")?.trim() === "tg"
      ? new URL("/tg/success", `${url.protocol}//${url.host}`)
      : new URL(
          `${locale === "lv" || locale === "en" ? `/${locale}` : ""}/checkout/success`,
          `${url.protocol}//${url.host}`,
        );
  target.searchParams.set("provider", "maksekeskus");
  target.searchParams.set("orderNumber", orderNumber);
  if (proof.pt) target.searchParams.set("pt", proof.pt);
  if (proof.tx) target.searchParams.set("tx", proof.tx);
  return NextResponse.redirect(target, { status: 303 });
}

async function handleReturn(request: Request): Promise<NextResponse> {
  const url = new URL(request.url);
  let orderNumber = url.searchParams.get("orderNumber")?.trim() ?? "";
  const locale = url.searchParams.get("locale")?.trim() ?? "";
  let bankTransactionId = "";

  const parsed = await parseMaksekeskusReturnRequest(request);
  if (parsed) {
    const macOk = await validatePaymentReturnMac(parsed.jsonString, parsed.mac);
    if (macOk) {
      await processMaksekeskusReturnPayload(parsed);
      if (!orderNumber) {
        orderNumber = orderNumberFromSignedReturn(parsed.jsonString);
      }
      bankTransactionId = transactionIdFromSignedReturn(parsed.jsonString);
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

  const purchaseToken = url.searchParams.get("pt")?.trim() ?? "";
  return successRedirect(request, orderNumber, locale, {
    pt: ga4PurchaseTokenMatches(orderNumber, purchaseToken) ? purchaseToken : "",
    tx: bankTransactionId,
  });
}

function orderNumberFromSignedReturn(jsonString: string): string {
  try {
    const payload = JSON.parse(jsonString) as { reference?: unknown };
    return typeof payload.reference === "string" ? payload.reference.trim() : "";
  } catch {
    return "";
  }
}

function transactionIdFromSignedReturn(jsonString: string): string {
  try {
    const payload = JSON.parse(jsonString) as { transaction?: unknown };
    return typeof payload.transaction === "string" ? payload.transaction.trim() : "";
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
