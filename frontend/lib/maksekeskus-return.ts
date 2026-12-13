import {
  completeMaksekeskusOrderFromReturn,
  type MaksekeskusPaymentReturn,
} from "@/lib/maksekeskus-order";
import { validatePaymentReturnMac } from "@/lib/maksekeskus";

export type ParsedMakseReturn = {
  jsonString: string;
  mac: string;
};

/**
 * Read one query parameter without treating "+" as a space.
 * Makecommerce GET callbacks sign the raw JSON, and payment_return timestamps
 * contain "+", which URLSearchParams would turn into a space and fail the MAC.
 */
export function readMaksekeskusQueryParam(url: URL, name: string): string | null {
  const query = url.search.startsWith("?") ? url.search.slice(1) : url.search;
  if (!query) return null;

  for (const part of query.split("&")) {
    if (!part) continue;
    const eq = part.indexOf("=");
    const rawKey = eq === -1 ? part : part.slice(0, eq);
    const rawValue = eq === -1 ? "" : part.slice(eq + 1);
    let key: string;
    try {
      key = decodeURIComponent(rawKey.replace(/\+/g, "%2B"));
    } catch {
      continue;
    }
    if (key !== name) continue;
    try {
      return decodeURIComponent(rawValue.replace(/\+/g, "%2B"));
    } catch {
      return null;
    }
  }

  return null;
}

export async function parseMaksekeskusReturnRequest(
  request: Request,
): Promise<ParsedMakseReturn | null> {
  const contentType = request.headers.get("content-type") ?? "";
  const url = new URL(request.url);

  if (
    request.method !== "GET" &&
    contentType.includes("application/x-www-form-urlencoded")
  ) {
    const formData = await request.formData();
    const jsonString = formData.get("json")?.toString() ?? "";
    const mac = formData.get("mac")?.toString() ?? "";
    if (jsonString && mac) {
      return { jsonString, mac };
    }
  }

  if (request.method !== "GET" && contentType.includes("application/json")) {
    const body = await request.json().catch(() => ({}));
    const jsonString = typeof body.json === "string" ? body.json : "";
    const mac = typeof body.mac === "string" ? body.mac : "";
    if (jsonString && mac) {
      return { jsonString, mac };
    }
  }

  const jsonFromQuery = readMaksekeskusQueryParam(url, "json");
  const macFromQuery = readMaksekeskusQueryParam(url, "mac");
  if (jsonFromQuery && macFromQuery) {
    return { jsonString: jsonFromQuery, mac: macFromQuery };
  }

  return null;
}

export async function processMaksekeskusReturnPayload(
  parsed: ParsedMakseReturn,
): Promise<boolean> {
  const valid = await validatePaymentReturnMac(parsed.jsonString, parsed.mac);
  if (!valid) {
    console.error("[maksekeskus return] Invalid MAC");
    return false;
  }

  let payload: MaksekeskusPaymentReturn;
  try {
    payload = JSON.parse(parsed.jsonString) as MaksekeskusPaymentReturn;
  } catch {
    return false;
  }

  return completeMaksekeskusOrderFromReturn(payload);
}
