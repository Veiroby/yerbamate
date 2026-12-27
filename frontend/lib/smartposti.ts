/**
 * SmartPosti Nextshipping / Prinetti shipment client.
 * Credentials come only from environment variables.
 *
 * SMARTPOSTI_CONTRACT_NUMBER, SMARTPOSTI_USERNAME, SMARTPOSTI_PASSWORD
 * Optional: SMARTPOSTI_FUEL_SURCHARGE, POSTI_CLIENT_ID, POSTI_CLIENT_SECRET
 */

import { createHash } from "node:crypto";
import {
  SMARTPOSTI_EXPRESS_METHOD_ID,
  SMARTPOSTI_HOME_METHOD_ID,
  SMARTPOSTI_POSTAL_METHOD_ID,
} from "@/lib/shipping/smartposti-constants";
import { buildCarrierTrackingUrl } from "@/lib/tracking-links";

const NEXTSHIPPING_BASE = "https://nextshipping.posti.fi";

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

export function getSmartPostiCredentials(): SmartPostiCredentials | null {
  const contractNumber = process.env.SMARTPOSTI_CONTRACT_NUMBER?.trim() ?? "";
  const username = process.env.SMARTPOSTI_USERNAME?.trim() ?? "";
  const password = process.env.SMARTPOSTI_PASSWORD?.trim() ?? "";
  if (!contractNumber || !username || !password) return null;
  return { contractNumber, username, password };
}

export function smartPostiProductCodeForMethod(methodId: string | null | undefined): string {
  if (methodId === SMARTPOSTI_HOME_METHOD_ID) {
    return process.env.SMARTPOSTI_PRODUCT_HOME?.trim() || "2103";
  }
  if (methodId === SMARTPOSTI_EXPRESS_METHOD_ID) {
    return process.env.SMARTPOSTI_PRODUCT_EXPRESS?.trim() || "70010";
  }
  if (methodId === SMARTPOSTI_POSTAL_METHOD_ID) {
    return process.env.SMARTPOSTI_PRODUCT_POSTAL?.trim() || "2711";
  }
  return process.env.SMARTPOSTI_PRODUCT_POSTAL?.trim() || "2711";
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

function routingKey(account: string, id: string, secret: string): string {
  return createHash("md5").update(`${account}${id}${secret}`).digest("hex");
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
  postalCode: "LV-1011",
  city: "Riga",
  country: "LV",
  phone: "+37127552577",
  email: "orders@yerbatea.lv",
};

function buildCreateShipmentXml(
  creds: SmartPostiCredentials,
  request: SmartPostiShipmentRequest,
): string {
  const { id, time } = routingStamp();
  const key = routingKey(creds.username, id, creds.password);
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
        <Parcel.Weight>${perParcel.toFixed(3)}</Parcel.Weight>
        <Parcel.Volume>0.01</Parcel.Volume>
        <Parcel.Contents>${xmlEscape(request.contents ?? `YerbaTea ${request.orderNumber} ${index + 1}/${parcels}`)}</Parcel.Contents>
      </Consignment.Parcel>`;
  }).join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<eChannel>
  <ROUTING>
    <Routing.Account>${xmlEscape(creds.username)}</Routing.Account>
    <Routing.Key>${key}</Routing.Key>
    <Routing.Id>${id}</Routing.Id>
    <Routing.Name>YerbaTea</Routing.Name>
    <Routing.Time>${time}</Routing.Time>
  </ROUTING>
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
      <Recipient.Postcode>${xmlEscape(request.recipient.postalCode)}</Recipient.Postcode>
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

function buildLabelXml(
  creds: SmartPostiCredentials,
  reference: string,
  trackingCode: string,
): string {
  const { id, time } = routingStamp();
  const key = routingKey(creds.username, id, creds.password);
  return `<?xml version="1.0" encoding="UTF-8"?>
<eChannel>
  <ROUTING>
    <Routing.Account>${xmlEscape(creds.username)}</Routing.Account>
    <Routing.Key>${key}</Routing.Key>
    <Routing.Id>${id}</Routing.Id>
    <Routing.Name>YerbaTea</Routing.Name>
    <Routing.Time>${time}</Routing.Time>
  </ROUTING>
  <PrintLabel combine="true" responseFormat="inline">
    <Reference>${xmlEscape(reference)}</Reference>
    <TrackingCode>${xmlEscape(trackingCode)}</TrackingCode>
  </PrintLabel>
</eChannel>`;
}

async function postXml(path: string, xml: string): Promise<string> {
  const response = await fetch(`${NEXTSHIPPING_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "text/xml; charset=UTF-8" },
    body: xml,
  });
  const text = await response.text();
  if (!response.ok) {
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
  const xml = await postXml("/prinetti/get-shipping-label", buildLabelXml(creds, reference, trackingCode));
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
    const xml = await postXml("/prinetti/create-shipment", buildCreateShipmentXml(creds, request));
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
    const { id, time } = routingStamp();
    const key = routingKey(creds.username, id, creds.password);
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<eChannel>
  <ROUTING>
    <Routing.Account>${xmlEscape(creds.username)}</Routing.Account>
    <Routing.Key>${key}</Routing.Key>
    <Routing.Id>${id}</Routing.Id>
    <Routing.Time>${time}</Routing.Time>
  </ROUTING>
  <Tracking>
    <TrackingCode>${xmlEscape(number)}</TrackingCode>
  </Tracking>
</eChannel>`;
    const raw = await postXml("/prinetti/tracking", xml).catch(() => "");
    return { ok: true, trackingNumber: number, trackingUrl, raw: raw || undefined };
  } catch {
    return { ok: true, trackingNumber: number, trackingUrl };
  }
}
