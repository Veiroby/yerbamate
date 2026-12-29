/**
 * SmartPosti Nextshipping shipment client.
 * Credentials come only from environment variables.
 *
 * SMARTPOSTI_CONTRACT_NUMBER, SMARTPOSTI_USERNAME, SMARTPOSTI_PASSWORD
 * Optional: SMARTPOSTI_FUEL_SURCHARGE, POSTI_CLIENT_ID, POSTI_CLIENT_SECRET
 *
 * Nextshipping authenticates with an OAuth access token in Routing.Token.
 * Username/password are the Posti OAuth client credentials.
 */

import {
  SMARTPOSTI_EXPRESS_METHOD_ID,
  SMARTPOSTI_HOME_METHOD_ID,
  SMARTPOSTI_POSTAL_METHOD_ID,
} from "@/lib/shipping/smartposti-constants";
import { buildCarrierTrackingUrl } from "@/lib/tracking-links";

const NEXTSHIPPING_BASE = "https://nextshipping.posti.fi";
const OAUTH_TOKEN_URL = "https://oauth2.posti.com/oauth/token?grant_type=client_credentials";
const TRACKING_BASE = "https://api.posti.fi/tracking/7/shipments/trackingnumber";
const TOKEN_TTL_MS = 50 * 60 * 1000;

export type SmartPostiCredentials = {
  contractNumber: string;
  username: string;
  password: string;
};

export type SmartPostiShipmentRequest = {
  orderNumber: string;
  productCode: string;
  weightKg: number;
  parcels: number;
  recipient: {
    name: string;
    address: string;
    postalCode: string;
    city: string;
    country: string;
    phone?: string | null;
    email?: string | null;
  };
  pickupPointId?: string | null;
  contents?: string;
};

export type SmartPostiShipmentResult =
  | {
      ok: true;
      shipmentId: string;
      trackingNumber: string;
      trackingNumbers: string[];
      labelPdf: string | null;
    }
  | { ok: false; error: string };

export type SmartPostiTrackingResult =
  | { ok: true; trackingNumber: string; trackingUrl: string | null; raw?: string }
  | { ok: false; error: string };

type CachedToken = { token: string; expiresAt: number };
let cachedToken: CachedToken | null = null;

export function getSmartPostiCredentials(): SmartPostiCredentials | null {
  const contractNumber = process.env.SMARTPOSTI_CONTRACT_NUMBER?.trim() ?? "";
  const username = process.env.SMARTPOSTI_USERNAME?.trim() ?? "";
  const password = process.env.SMARTPOSTI_PASSWORD?.trim() ?? "";
  if (!contractNumber || !username || !password) return null;
  return { contractNumber, username, password };
}

/** Official SmartPosti/Posti product codes for Baltic shipments. */
export function smartPostiProductCodeForMethod(methodId: string | null | undefined): string {
  if (methodId === SMARTPOSTI_HOME_METHOD_ID) {
    return process.env.SMARTPOSTI_PRODUCT_HOME?.trim() || "2104";
  }
  if (methodId === SMARTPOSTI_EXPRESS_METHOD_ID) {
    return process.env.SMARTPOSTI_PRODUCT_EXPRESS?.trim() || "2317";
  }
  if (methodId === SMARTPOSTI_POSTAL_METHOD_ID) {
    return process.env.SMARTPOSTI_PRODUCT_POSTAL?.trim() || "2103";
  }
  return process.env.SMARTPOSTI_PRODUCT_POSTAL?.trim() || "2103";
}

export function smartPostiNumericPostalCode(value: string): string {
  const trimmed = value.trim();
  const match = trimmed.match(/(\d{4,5})\s*$/);
  return match?.[1] ?? trimmed.replace(/^[A-Za-z]{2}-/, "");
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function routingStamp(): { id: string; time: string } {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const time = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}`;
  return { id: String(Date.now()), time };
}

function xmlTag(xml: string, tag: string): string {
  const match = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return match?.[1]?.trim() ?? "";
}

function xmlTags(xml: string, tag: string): string[] {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "gi");
  const values: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(xml))) {
    const value = match[1]?.trim();
    if (value) values.push(value);
  }
  return values;
}

const SENDER = {
  name: "SIA YerbaTea",
  address: "Stabu iela 53",
  postalCode: "1011",
  city: "Riga",
  country: "LV",
  phone: "+37127552577",
  email: "orders@yerbatea.lv",
};

async function getAccessToken(creds: SmartPostiCredentials): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.token;
  }

  const basic = Buffer.from(`${creds.username}:${creds.password}`).toString("base64");
  const response = await fetch(OAUTH_TOKEN_URL, {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Basic ${basic}`,
    },
  });
  const payload = (await response.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
  };
  const token = payload.access_token?.trim() ?? "";
  if (!response.ok || !token) {
    throw new Error(
      payload.error_description || payload.error || `SmartPosti OAuth failed (${response.status})`,
    );
  }
  const expiresInMs =
    typeof payload.expires_in === "number" && payload.expires_in > 60
      ? Math.min(TOKEN_TTL_MS, (payload.expires_in - 60) * 1000)
      : TOKEN_TTL_MS;
  cachedToken = { token, expiresAt: Date.now() + expiresInMs };
  return token;
}

function routingXml(token: string): string {
  const { id, time } = routingStamp();
  return `  <ROUTING>
    <Routing.Token>${xmlEscape(token)}</Routing.Token>
    <Routing.Id>${id}</Routing.Id>
    <Routing.Name>YerbaTea</Routing.Name>
    <Routing.Time>${time}</Routing.Time>
  </ROUTING>`;
}

function buildCreateShipmentXml(
  token: string,
  creds: SmartPostiCredentials,
  request: SmartPostiShipmentRequest,
): string {
  const parcels = Math.max(1, request.parcels);
  const perParcel = Math.max(0.1, request.weightKg / parcels);
  const pickupXml = request.pickupPointId
    ? `<Consignment.AdditionalService>
        <AdditionalService.ServiceCode>2106</AdditionalService.ServiceCode>
        <AdditionalService.Specifier name="pickup_point_id">${xmlEscape(request.pickupPointId)}</AdditionalService.Specifier>
      </Consignment.AdditionalService>`
    : "";
  const parcelXml = Array.from({ length: parcels }, (_, index) => {
    return `<Consignment.Parcel>
        <Parcel.Packagetype>PC</Parcel.Packagetype>
        <Parcel.Weight unit="kg">${perParcel.toFixed(3)}</Parcel.Weight>
        <Parcel.Volume>0.01</Parcel.Volume>
        <Parcel.Contents>${xmlEscape(request.contents ?? `YerbaTea ${request.orderNumber} ${index + 1}/${parcels}`)}</Parcel.Contents>
      </Consignment.Parcel>`;
  }).join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<eChannel>
${routingXml(token)}
  <Shipment>
    <Shipment.Sender>
      <Sender.Contractid>${xmlEscape(creds.contractNumber)}</Sender.Contractid>
      <Sender.Name1>${xmlEscape(SENDER.name)}</Sender.Name1>
      <Sender.Addr1>${xmlEscape(SENDER.address)}</Sender.Addr1>
      <Sender.Postcode>${xmlEscape(SENDER.postalCode)}</Sender.Postcode>
      <Sender.City>${xmlEscape(SENDER.city)}</Sender.City>
      <Sender.Country>${SENDER.country}</Sender.Country>
      <Sender.Phone>${xmlEscape(SENDER.phone)}</Sender.Phone>
    </Shipment.Sender>
    <Shipment.Recipient>
      <Recipient.Name1>${xmlEscape(request.recipient.name)}</Recipient.Name1>
      <Recipient.Addr1>${xmlEscape(request.recipient.address)}</Recipient.Addr1>
      <Recipient.Postcode>${xmlEscape(smartPostiNumericPostalCode(request.recipient.postalCode))}</Recipient.Postcode>
      <Recipient.City>${xmlEscape(request.recipient.city)}</Recipient.City>
      <Recipient.Country>${xmlEscape(request.recipient.country)}</Recipient.Country>
      <Recipient.Phone>${xmlEscape(request.recipient.phone ?? "")}</Recipient.Phone>
      <Recipient.Email>${xmlEscape(request.recipient.email ?? "")}</Recipient.Email>
    </Shipment.Recipient>
    <Shipment.Consignment>
      <Consignment.Reference>${xmlEscape(request.orderNumber.replace(/\D/g, "") || String(Date.now()))}</Consignment.Reference>
      <Consignment.Product>${xmlEscape(request.productCode)}</Consignment.Product>
      ${pickupXml}
      ${parcelXml}
    </Shipment.Consignment>
  </Shipment>
</eChannel>`;
}

function buildLabelXml(token: string, reference: string, trackingCode: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<eChannel>
${routingXml(token)}
  <PrintLabel combine="true" responseFormat="inline">
    <Reference>${xmlEscape(reference)}</Reference>
    <TrackingCode>${xmlEscape(trackingCode)}</TrackingCode>
  </PrintLabel>
</eChannel>`;
}

async function postXml(path: string, xml: string): Promise<string> {
  const response = await fetch(`${NEXTSHIPPING_BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "text/xml; charset=UTF-8",
      Accept: "application/xml",
    },
    body: xml,
  });
  const text = await response.text();
  if (!response.ok && !text.includes("<Response")) {
    throw new Error(`Nextshipping ${path} failed (${response.status})`);
  }
  return text;
}

export async function fetchSmartPostiLabel(
  reference: string,
  trackingCode: string,
): Promise<string | null> {
  const creds = getSmartPostiCredentials();
  if (!creds) return null;
  const token = await getAccessToken(creds);
  const xml = await postXml("/prinetti/get-shipping-label", buildLabelXml(token, reference, trackingCode));
  const status = xmlTag(xml, "response.status");
  if (status && status !== "0") return null;
  const file = xmlTag(xml, "response.file");
  return file || null;
}

export async function createSmartPostiShipment(
  request: SmartPostiShipmentRequest,
): Promise<SmartPostiShipmentResult> {
  const creds = getSmartPostiCredentials();
  if (!creds) {
    return {
      ok: false,
      error:
        "SmartPosti is not configured. Set SMARTPOSTI_CONTRACT_NUMBER, SMARTPOSTI_USERNAME, and SMARTPOSTI_PASSWORD.",
    };
  }

  try {
    const token = await getAccessToken(creds);
    const xml = await postXml("/prinetti/create-shipment", buildCreateShipmentXml(token, creds, request));
    const status = xmlTag(xml, "response.status");
    const message = xmlTag(xml, "response.message") || "SmartPosti shipment failed";
    if (status && status !== "0") {
      return { ok: false, error: message };
    }
    const trackingNumbers = xmlTags(xml, "response.trackingcode");
    const trackingNumber = trackingNumbers[0] ?? "";
    const shipmentId = xmlTag(xml, "response.reference") || trackingNumber;
    if (!trackingNumber) {
      return { ok: false, error: message || "SmartPosti did not return a tracking code" };
    }
    let labelPdf: string | null = null;
    try {
      labelPdf = await fetchSmartPostiLabel(shipmentId, trackingNumber);
    } catch (error) {
      console.error("[smartposti] label fetch failed", error);
    }
    return { ok: true, shipmentId, trackingNumber, trackingNumbers, labelPdf };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "SmartPosti shipment request failed",
    };
  }
}

export async function trackSmartPostiShipment(
  trackingNumber: string,
): Promise<SmartPostiTrackingResult> {
  const number = trackingNumber.trim();
  if (!number) return { ok: false, error: "Tracking number required" };
  const trackingUrl = buildCarrierTrackingUrl("smartposti", number);
  const creds = getSmartPostiCredentials();
  if (!creds) {
    return { ok: true, trackingNumber: number, trackingUrl };
  }

  try {
    const token = await getAccessToken(creds);
    const response = await fetch(`${TRACKING_BASE}/${encodeURIComponent(number)}`, {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
    const raw = await response.text();
    return { ok: true, trackingNumber: number, trackingUrl, raw: raw || undefined };
  } catch {
    return { ok: true, trackingNumber: number, trackingUrl };
  }
}
