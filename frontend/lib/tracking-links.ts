export const CARRIERS = [
  { id: "dpd", label: "DPD" },
  { id: "omniva", label: "Omniva" },
  { id: "latvijas-pasts", label: "Latvijas Pasts" },
  { id: "venipak", label: "Venipak" },
  { id: "smartposti", label: "SmartPosti" },
  { id: "other", label: "Other" },
] as const;

export type CarrierId = (typeof CARRIERS)[number]["id"];

export function normalizeCarrier(value: string | null | undefined): CarrierId {
  const v = value?.trim().toLowerCase() ?? "";
  if (v === "dpd") return "dpd";
  if (v === "omniva") return "omniva";
  if (v === "latvijas-pasts" || v === "latvijas pasts" || v === "pasts") return "latvijas-pasts";
  if (v === "venipak") return "venipak";
  if (v === "smartposti" || v === "itella") return "smartposti";
  return "other";
}

export function buildCarrierTrackingUrl(
  carrier: string | null | undefined,
  trackingNumber: string | null | undefined,
): string | null {
  const number = trackingNumber?.trim();
  if (!number) return null;
  const encoded = encodeURIComponent(number);
  switch (normalizeCarrier(carrier)) {
    case "dpd": {
      const template =
        process.env.DPD_PUBLIC_TRACKING_URL ??
        "https://www.dpdbaltics.com/lv/m_Shipment_Show?parcelNumber={parcelNumber}";
      return template.replace("{parcelNumber}", encoded);
    }
    case "omniva":
      return `https://www.omniva.lv/privatiems/sutijuma_pienesana?barcode=${encoded}`;
    case "latvijas-pasts":
      return `https://www.pasts.lv/lv/kategorija/sutijumu_un_naudas_parvedumu_izsekosana/#/track?id=${encoded}`;
    case "venipak":
      return `https://venipak.com/lv/tracking/track/?id=${encoded}`;
    case "smartposti":
      return `https://www.smartposti.lv/saadetiste-jalgimine?trackingCode=${encoded}`;
    default:
      return null;
  }
}

export function sanitizeTrackingUrl(url: string | null | undefined): string | null {
  const raw = url?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function resolveTrackingLink(input: {
  carrier?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
}): string | null {
  return (
    sanitizeTrackingUrl(input.trackingUrl) ??
    buildCarrierTrackingUrl(input.carrier, input.trackingNumber)
  );
}
