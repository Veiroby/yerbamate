/**
 * SmartPosti SIA rates for SIA YerbaTea (offer valid until 2026-12-28).
 * Prices exclude VAT and fuel surcharge. Fuel applies to Home Parcel and
 * Express Business Day, not Postal Parcel.
 *
 * Formula (per the checkout spec):
 *   parcels = ceil(chargeableKg / 25)
 *   perParcelKg = chargeableKg / parcels
 *   billableKg = ceil(perParcelKg)
 *   net = (base + perKg * billableKg) * parcels
 *   if fuel: net *= (1 + fuelSurcharge)
 *   gross = round(net * 1.21, 2)
 */

import {
  SMARTPOSTI_DEFAULT_FUEL_SURCHARGE,
  SMARTPOSTI_EXPRESS_METHOD_ID,
  SMARTPOSTI_HOME_METHOD_ID,
  SMARTPOSTI_MAX_PARCEL_KG,
  SMARTPOSTI_MIN_CHARGEABLE_KG,
  SMARTPOSTI_POSTAL_METHOD_ID,
  SMARTPOSTI_VAT_RATE,
  type SmartPostiMethodId,
} from "./smartposti-constants";

export type SmartPostiService = "postalParcel" | "homeParcel" | "expressBusinessDay";

export type SmartPostiCountryRate = {
  base: number;
  perKg: number;
  deliveryBusinessDays: string;
  nameLv?: string;
  nameEn?: string;
};

export const SMARTPOSTI_POSTAL_RATES: Record<string, SmartPostiCountryRate> = {
  LV: { base: 1.8, perKg: 0, deliveryBusinessDays: "1-2", nameLv: "Latvija", nameEn: "Latvia" },
  EE: { base: 3.15, perKg: 0, deliveryBusinessDays: "1-2", nameLv: "Igaunija", nameEn: "Estonia" },
  LT: { base: 2.6, perKg: 0, deliveryBusinessDays: "1-2", nameLv: "Lietuva", nameEn: "Lithuania" },
  FI: { base: 6.7, perKg: 0.05, deliveryBusinessDays: "2-4", nameLv: "Somija", nameEn: "Finland" },
};

export const SMARTPOSTI_HOME_RATES: Record<string, SmartPostiCountryRate> = {
  LV: { base: 2.95, perKg: 0.05, deliveryBusinessDays: "1-2", nameLv: "Latvija", nameEn: "Latvia" },
  EE: { base: 5.2, perKg: 0.05, deliveryBusinessDays: "1-2", nameLv: "Igaunija", nameEn: "Estonia" },
  LT: { base: 4.35, perKg: 0.05, deliveryBusinessDays: "1-2", nameLv: "Lietuva", nameEn: "Lithuania" },
  FI: { base: 11.3, perKg: 0.05, deliveryBusinessDays: "2-4", nameLv: "Somija", nameEn: "Finland" },
};

/** Express Business Day LV → EU (GLS). CY and MT are not covered. */
export const SMARTPOSTI_EXPRESS_RATES: Record<string, SmartPostiCountryRate> = {
  AT: { base: 9.5, perKg: 0.15, deliveryBusinessDays: "5", nameLv: "Austrija", nameEn: "Austria" },
  BE: { base: 11.15, perKg: 0.15, deliveryBusinessDays: "5", nameLv: "Beļģija", nameEn: "Belgium" },
  BG: { base: 19.9, perKg: 0.1, deliveryBusinessDays: "7", nameLv: "Bulgārija", nameEn: "Bulgaria" },
  HR: { base: 11.15, perKg: 0.2, deliveryBusinessDays: "6", nameLv: "Horvātija", nameEn: "Croatia" },
  CZ: { base: 9.3, perKg: 0.1, deliveryBusinessDays: "4", nameLv: "Čehija", nameEn: "Czech Republic" },
  DK: { base: 11.75, perKg: 0.15, deliveryBusinessDays: "5", nameLv: "Dānija", nameEn: "Denmark" },
  FR: { base: 13, perKg: 0.2, deliveryBusinessDays: "6", nameLv: "Francija", nameEn: "France" },
  DE: { base: 8.3, perKg: 0.15, deliveryBusinessDays: "4", nameLv: "Vācija", nameEn: "Germany" },
  GB: { base: 17.8, perKg: 0.15, deliveryBusinessDays: "6", nameLv: "Apvienotā Karaliste", nameEn: "United Kingdom" },
  GR: { base: 17.2, perKg: 0.45, deliveryBusinessDays: "7", nameLv: "Grieķija", nameEn: "Greece" },
  HU: { base: 10.3, perKg: 0.1, deliveryBusinessDays: "5", nameLv: "Ungārija", nameEn: "Hungary" },
  IE: { base: 23.65, perKg: 0.1, deliveryBusinessDays: "6", nameLv: "Īrija", nameEn: "Ireland" },
  IT: { base: 14.6, perKg: 0.15, deliveryBusinessDays: "6", nameLv: "Itālija", nameEn: "Italy" },
  LU: { base: 14.65, perKg: 0.1, deliveryBusinessDays: "5", nameLv: "Luksemburga", nameEn: "Luxembourg" },
  NO: { base: 20.4, perKg: 0.15, deliveryBusinessDays: "7-12", nameLv: "Norvēģija", nameEn: "Norway" },
  PL: { base: 8.05, perKg: 0.05, deliveryBusinessDays: "3", nameLv: "Polija", nameEn: "Poland" },
  PT: { base: 16, perKg: 0.1, deliveryBusinessDays: "7", nameLv: "Portugāle", nameEn: "Portugal" },
  RO: { base: 13.8, perKg: 0.15, deliveryBusinessDays: "6", nameLv: "Rumānija", nameEn: "Romania" },
  SK: { base: 9.6, perKg: 0.15, deliveryBusinessDays: "6", nameLv: "Slovākija", nameEn: "Slovakia" },
  SI: { base: 14.05, perKg: 0.15, deliveryBusinessDays: "5", nameLv: "Slovēnija", nameEn: "Slovenia" },
  ES: { base: 12.9, perKg: 0.2, deliveryBusinessDays: "7", nameLv: "Spānija", nameEn: "Spain" },
  CH: { base: 11.4, perKg: 0.1, deliveryBusinessDays: "5", nameLv: "Šveice", nameEn: "Switzerland" },
  NL: { base: 11.55, perKg: 0.15, deliveryBusinessDays: "5", nameLv: "Nīderlande", nameEn: "Netherlands" },
  SE: { base: 21.1, perKg: 0.35, deliveryBusinessDays: "7", nameLv: "Zviedrija", nameEn: "Sweden" },
};

export const SMARTPOSTI_EXPRESS_COUNTRY_CODES = Object.keys(SMARTPOSTI_EXPRESS_RATES);

const FUEL_APPLIES: Record<SmartPostiService, boolean> = {
  postalParcel: false,
  homeParcel: true,
  expressBusinessDay: true,
};

export function serviceFromMethodId(methodId: string): SmartPostiService | null {
  if (methodId === SMARTPOSTI_POSTAL_METHOD_ID) return "postalParcel";
  if (methodId === SMARTPOSTI_HOME_METHOD_ID) return "homeParcel";
  if (methodId === SMARTPOSTI_EXPRESS_METHOD_ID) return "expressBusinessDay";
  return null;
}

export function methodIdFromService(service: SmartPostiService): SmartPostiMethodId {
  if (service === "postalParcel") return SMARTPOSTI_POSTAL_METHOD_ID;
  if (service === "homeParcel") return SMARTPOSTI_HOME_METHOD_ID;
  return SMARTPOSTI_EXPRESS_METHOD_ID;
}

export function getSmartPostiRate(
  service: SmartPostiService,
  countryCode: string,
): SmartPostiCountryRate | null {
  const cc = countryCode.toUpperCase();
  if (service === "postalParcel") return SMARTPOSTI_POSTAL_RATES[cc] ?? null;
  if (service === "homeParcel") return SMARTPOSTI_HOME_RATES[cc] ?? null;
  return SMARTPOSTI_EXPRESS_RATES[cc] ?? null;
}

export function availableSmartPostiServices(countryCode: string): SmartPostiService[] {
  const cc = countryCode.toUpperCase();
  const services: SmartPostiService[] = [];
  if (SMARTPOSTI_POSTAL_RATES[cc]) services.push("postalParcel");
  if (SMARTPOSTI_HOME_RATES[cc]) services.push("homeParcel");
  if (SMARTPOSTI_EXPRESS_RATES[cc]) services.push("expressBusinessDay");
  return services;
}

export function parseDeliveryDaysMax(label: string): number | null {
  const parts = label.split("-").map((p) => Number.parseInt(p.trim(), 10));
  const nums = parts.filter((n) => Number.isFinite(n));
  if (nums.length === 0) return null;
  return Math.max(...nums);
}

export function resolveSmartPostiFuelSurcharge(adminOverride?: number | null): number {
  if (adminOverride != null && Number.isFinite(adminOverride) && adminOverride >= 0) {
    return adminOverride;
  }
  const raw = process.env.SMARTPOSTI_FUEL_SURCHARGE?.trim();
  if (raw) {
    const n = Number.parseFloat(raw);
    if (Number.isFinite(n) && n >= 0) return n;
  }
  return SMARTPOSTI_DEFAULT_FUEL_SURCHARGE;
}

export type SmartPostiQuote = {
  ok: true;
  service: SmartPostiService;
  country: string;
  chargeableKg: number;
  parcels: number;
  perParcelKg: number;
  billableKg: number;
  netEur: number;
  grossEur: number;
  fuelSurcharge: number;
  fuelApplied: boolean;
  deliveryBusinessDays: string;
};

export type SmartPostiQuoteError = {
  ok: false;
  reason: "unsupported";
};

export function chargeableWeightKg(rawKg: number): number {
  const n = Number.isFinite(rawKg) ? rawKg : 0;
  return Math.max(n, SMARTPOSTI_MIN_CHARGEABLE_KG);
}

export function splitParcels(chargeableKg: number): { parcels: number; perParcelKg: number } {
  const kg = chargeableWeightKg(chargeableKg);
  const parcels = Math.max(1, Math.ceil(kg / SMARTPOSTI_MAX_PARCEL_KG));
  return { parcels, perParcelKg: kg / parcels };
}

export function quoteSmartPostiShipping(input: {
  countryCode: string;
  weightKg: number;
  service: SmartPostiService;
  fuelSurcharge?: number;
  vatRate?: number;
}): SmartPostiQuote | SmartPostiQuoteError {
  const country = input.countryCode.toUpperCase();
  const rate = getSmartPostiRate(input.service, country);
  if (!rate) return { ok: false, reason: "unsupported" };

  const chargeableKg = chargeableWeightKg(input.weightKg);
  const { parcels, perParcelKg } = splitParcels(chargeableKg);
  const billableKg = Math.ceil(perParcelKg);
  let net = (rate.base + rate.perKg * billableKg) * parcels;
  const fuelApplied = FUEL_APPLIES[input.service];
  const fuelSurcharge = input.fuelSurcharge ?? SMARTPOSTI_DEFAULT_FUEL_SURCHARGE;
  if (fuelApplied) {
    net *= 1 + fuelSurcharge;
  }
  const vatRate = input.vatRate ?? SMARTPOSTI_VAT_RATE;
  const grossEur = Math.round(net * (1 + vatRate) * 100) / 100;

  return {
    ok: true,
    service: input.service,
    country,
    chargeableKg,
    parcels,
    perParcelKg,
    billableKg,
    netEur: net,
    grossEur,
    fuelSurcharge,
    fuelApplied,
    deliveryBusinessDays: rate.deliveryBusinessDays,
  };
}

export function smartPostiMethodName(
  service: SmartPostiService,
  locale?: "lv" | "en",
): string {
  const lv = locale === "lv";
  if (service === "postalParcel") {
    return lv ? "SmartPosti pakomāts" : "SmartPosti parcel locker";
  }
  if (service === "homeParcel") {
    return lv ? "SmartPosti kurjers" : "SmartPosti home delivery";
  }
  return lv
    ? "SmartPosti Express Business Day"
    : "SmartPosti Express Business Day";
}
