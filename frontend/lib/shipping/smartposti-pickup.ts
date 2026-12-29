/**
 * SmartPosti / Posti pickup points for LV, EE, LT, FI.
 *
 * Preferred: Posti Pickup Point API 2025-04 (OAuth client credentials).
 * Fallback: SmartPosti public places endpoint (no auth).
 */

import {
  isSmartPostiLockerCountry,
  SMARTPOSTI_BALTIC_FI_COUNTRIES,
} from "./smartposti-constants";

export type SmartPostiPickupPoint = {
  id: string;
  name: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  routingCode?: string;
  pupCode?: string;
};

/**
 * Nextshipping pickup_point_id is the Posti pupCode: postal code padded to
 * 5 digits plus the 4-digit routing/service code. SmartPosti place_id values
 * such as 01008680 are a different identifier and Nextshipping rejects them.
 */
export function smartPostiPupCode(postalCode: string, routingCode: string): string {
  const postal = postalCode.replace(/\D/g, "");
  const routing = routingCode.replace(/\D/g, "");
  if (!postal || !routing) return "";
  return `${postal.padStart(5, "0")}${routing.padStart(4, "0")}`;
}

const TOKEN_URL = "https://gateway-auth.posti.fi/api/v1/token";
const PICKUP_API_BASE = "https://gateway.posti.fi/2025-04";
const PUBLIC_PLACES_URL = "https://my.smartposti.ee/api/ext/v1/places";
const TOKEN_TTL_MS = 55 * 60 * 1000;
const PLACES_CACHE_MS = 30 * 60 * 1000;

type CachedToken = { token: string; expiresAt: number };
type CachedPlaces = { points: SmartPostiPickupPoint[]; expiresAt: number };

let cachedToken: CachedToken | null = null;
const placesCache = new Map<string, CachedPlaces>();

function postiCredentials(): { clientId: string; clientSecret: string } | null {
  const clientId = process.env.POSTI_CLIENT_ID?.trim();
  const clientSecret = process.env.POSTI_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

async function getPostiAccessToken(): Promise<string | null> {
  const creds = postiCredentials();
  if (!creds) return null;
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.token;
  }

  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
  });

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!response.ok) {
    console.error("[smartposti] Posti token request failed", response.status);
    return null;
  }
  const data = (await response.json()) as {
    access_token?: string;
    expires_in?: number;
  };
  const token = data.access_token?.trim();
  if (!token) return null;
  const expiresInMs =
    typeof data.expires_in === "number" && data.expires_in > 60
      ? Math.min(TOKEN_TTL_MS, (data.expires_in - 60) * 1000)
      : TOKEN_TTL_MS;
  cachedToken = { token, expiresAt: Date.now() + expiresInMs };
  return token;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function pickString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

function normalizePostiPoint(raw: unknown, fallbackCountry: string): SmartPostiPickupPoint | null {
  const row = asRecord(raw);
  if (!row) return null;
  const address = asRecord(row.address) ?? asRecord(row.location);
  const id = pickString(row.pickupPointId, row.id, row.pupCode, row.place_id);
  const name = pickString(row.publicName, row.name, row.careOf, row.labelName);
  const street = pickString(
    address?.streetAddress,
    address?.street,
    row.streetAddress,
    row.street,
    row.address,
  );
  const city = pickString(address?.city, address?.municipality, row.city, row.municipality);
  const postalCode = pickString(address?.postcode, address?.postalCode, row.postcode, row.postalCode, row.postalcode);
  const country = pickString(address?.countryCode, row.countryCode, row.country, fallbackCountry).toUpperCase();
  const routingCode = pickString(row.routingServiceCode, row.routingcode, row.routingCode);
  const pupCode = pickString(row.pupCode, row.pickupPointId) || smartPostiPupCode(postalCode, routingCode);
  if (!id || !name) return null;
  return {
    id,
    name,
    address: street,
    city,
    postalCode,
    country: country || fallbackCountry,
    routingCode: routingCode || undefined,
    pupCode: pupCode || undefined,
  };
}

async function fetchPostiPickupPoints(
  country: string,
  query?: string,
): Promise<SmartPostiPickupPoint[]> {
  const token = await getPostiAccessToken();
  if (!token) return [];

  const searchCriteria: Record<string, unknown> = {
    location: { countryCode: country },
  };
  if (query?.trim()) {
    searchCriteria.searchText = query.trim();
  }

  const points: SmartPostiPickupPoint[] = [];
  let continuation: string | null = null;

  // Prefer country listing so checkout can browse the full locker set.
  for (let page = 0; page < 20; page += 1) {
    const url = new URL(`${PICKUP_API_BASE}/pickuppoints/${country}`);
    if (continuation) url.searchParams.set("pagingContinuationToken", continuation);
    const listRes = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    });
    if (listRes.status === 401) {
      cachedToken = null;
      return [];
    }
    if (!listRes.ok) break;
    const payload = (await listRes.json()) as {
      pickupPoints?: unknown[];
      pagingContinuationToken?: string;
    };
    for (const raw of payload.pickupPoints ?? []) {
      const point = normalizePostiPoint(raw, country);
      if (point) points.push(point);
    }
    continuation = payload.pagingContinuationToken?.trim() || null;
    if (!continuation) break;
  }

  if (points.length > 0) {
    if (!query?.trim()) return points;
    return filterPickupPoints(points, query);
  }

  const searchRes = await fetch(`${PICKUP_API_BASE}/pickuppoints`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      searchCriteria,
      limit: 200,
    }),
  });
  if (!searchRes.ok) return [];
  const searchPayload = (await searchRes.json()) as { pickupPoints?: unknown[] };
  for (const raw of searchPayload.pickupPoints ?? []) {
    const point = normalizePostiPoint(raw, country);
    if (point) points.push(point);
  }
  return query?.trim() ? filterPickupPoints(points, query) : points;
}

function xmlTag(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, "i"));
  return match?.[1]?.trim() ?? "";
}

function parsePublicPlacesXml(xml: string, country: string): SmartPostiPickupPoint[] {
  const items = xml.split(/<item>/i).slice(1);
  const points: SmartPostiPickupPoint[] = [];
  for (const item of items) {
    const id = xmlTag(item, "place_id");
    const name = xmlTag(item, "name");
    if (!id || !name) continue;
    const postalCode = xmlTag(item, "postalcode");
    const routingCode = xmlTag(item, "routingcode");
    points.push({
      id,
      name,
      address: xmlTag(item, "address"),
      city: xmlTag(item, "city"),
      postalCode,
      country: (xmlTag(item, "country") || country).toUpperCase(),
      routingCode: routingCode || undefined,
      pupCode: smartPostiPupCode(postalCode, routingCode) || undefined,
    });
  }
  return points;
}

async function fetchPublicSmartPostiPlaces(country: string): Promise<SmartPostiPickupPoint[]> {
  const cached = placesCache.get(country);
  if (cached && cached.expiresAt > Date.now()) return cached.points;

  const response = await fetch(`${PUBLIC_PLACES_URL}?country=${encodeURIComponent(country.toLowerCase())}`, {
    headers: { Accept: "application/xml, text/xml, */*" },
  });
  if (!response.ok) {
    console.error("[smartposti] public places request failed", response.status);
    return [];
  }
  const xml = await response.text();
  const points = parsePublicPlacesXml(xml, country);
  placesCache.set(country, { points, expiresAt: Date.now() + PLACES_CACHE_MS });
  return points;
}

export function filterPickupPoints(
  points: SmartPostiPickupPoint[],
  query: string | null | undefined,
): SmartPostiPickupPoint[] {
  const q = query?.trim().toLowerCase();
  if (!q) return points;
  return points.filter((point) => {
    const haystack = `${point.name} ${point.address} ${point.city} ${point.postalCode}`.toLowerCase();
    return haystack.includes(q);
  });
}

export async function getSmartPostiPickupPoints(
  country: string,
  query?: string | null,
): Promise<{
  pickupPoints: SmartPostiPickupPoint[];
  source: "posti-2025-04" | "smartposti-public" | "unavailable";
  error?: string;
}> {
  const code = country.toUpperCase();
  if (!isSmartPostiLockerCountry(code)) {
    return {
      pickupPoints: [],
      source: "unavailable",
      error: "SmartPosti parcel lockers are available in LV, EE, LT, and FI",
    };
  }

  try {
    if (postiCredentials()) {
      const fromPosti = await fetchPostiPickupPoints(code, query ?? undefined);
      if (fromPosti.length > 0) {
        return { pickupPoints: fromPosti, source: "posti-2025-04" };
      }
    }
  } catch (error) {
    console.error("[smartposti] Posti Pickup Point API failed", error);
  }

  try {
    const fallback = await fetchPublicSmartPostiPlaces(code);
    const filtered = filterPickupPoints(fallback, query);
    if (filtered.length > 0) {
      return { pickupPoints: filtered, source: "smartposti-public" };
    }
    return {
      pickupPoints: [],
      source: "unavailable",
      error: "No SmartPosti pickup points found for this country",
    };
  } catch (error) {
    console.error("[smartposti] public places fallback failed", error);
    return {
      pickupPoints: [],
      source: "unavailable",
      error: "SmartPosti pickup points are temporarily unavailable",
    };
  }
}

export async function resolveSmartPostiPickupPointById(
  country: string,
  id: string,
): Promise<SmartPostiPickupPoint | null> {
  if (!id?.trim()) return null;
  const { pickupPoints } = await getSmartPostiPickupPoints(country);
  return (
    pickupPoints.find((point) => point.id === id || point.pupCode === id) ?? null
  );
}

/** Convert a stored checkout locker id into the Nextshipping pickup_point_id. */
export async function resolveSmartPostiShipmentPickupPointId(
  country: string,
  storedId: string,
): Promise<string | null> {
  const id = storedId.trim();
  if (!id) return null;
  const point = await resolveSmartPostiPickupPointById(country, id);
  if (point?.pupCode) return point.pupCode;
  if (/^\d{9}$/.test(id)) return id;
  return null;
}

export { SMARTPOSTI_BALTIC_FI_COUNTRIES };
