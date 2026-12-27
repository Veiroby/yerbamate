import { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/db";
import {
  DEFAULT_LOCAL_PICKUP,
  type LocalPickupDetails,
} from "@/lib/shipping/local-pickup";
import type { EuRegisteredParcelRate } from "./latvijas-pasts-eu-rates";
import { mergeEuRegisteredParcelRates } from "./latvijas-pasts-eu-rates";

export type DpdPriceByCountry = Record<string, number>;

export type ShippingSettingsResult = {
  freeShippingThreshold: number | null;
  freeShippingCurrency: string;
  dpdPriceByCountry: DpdPriceByCountry;
  /** Raw DB JSON; null means use built-in Latvijas Pasts defaults only. */
  euRegisteredParcelRatesRaw: unknown | null;
  /** Effective per-country registered parcel rates (defaults + validated merge). */
  euRegisteredParcelRates: Record<string, EuRegisteredParcelRate>;
  localPickup: LocalPickupDetails;
  /** Admin override for SmartPosti fuel surcharge (e.g. 0.2278). Null uses env/default. */
  smartpostiFuelSurcharge: number | null;
};

type LocalPickupRow = {
  localPickupEnabled?: boolean | null;
  localPickupName?: string | null;
  localPickupAddress?: string | null;
  localPickupCity?: string | null;
  localPickupPostalCode?: string | null;
  localPickupCountry?: string | null;
  localPickupPrice?: { toString(): string } | number | null;
  localPickupInstructions?: string | null;
  smartpostiFuelSurcharge?: { toString(): string } | number | null;
};

const DPD_DEFAULT_PRICE = 4.99;
const DPD_COUNTRIES = ["LV", "EE", "LT"] as const;

export async function getShippingSettings(): Promise<ShippingSettingsResult> {
  const row = await prisma.shippingSettings.findUnique({
    where: { id: "default" },
  });
  const threshold = row?.freeShippingThreshold != null ? Number(row.freeShippingThreshold) : null;
  const currency = row?.freeShippingCurrency ?? "EUR";
  const raw = (row?.dpdPriceByCountry ?? null) as DpdPriceByCountry | null;
  const dpdPriceByCountry: DpdPriceByCountry = {};
  for (const c of DPD_COUNTRIES) {
    dpdPriceByCountry[c] = raw?.[c] ?? (typeof process.env.DPD_SHIPPING_PRICE !== "undefined" ? Number(process.env.DPD_SHIPPING_PRICE) : DPD_DEFAULT_PRICE);
  }
  if (raw) {
    for (const [k, v] of Object.entries(raw)) {
      if (typeof v === "number" && !Object.prototype.hasOwnProperty.call(dpdPriceByCountry, k)) {
        dpdPriceByCountry[k] = v;
      }
    }
  }
  const euRaw = row?.euRegisteredParcelRates ?? null;
  const euRegisteredParcelRates = mergeEuRegisteredParcelRates(euRaw);
  return {
    freeShippingThreshold: threshold,
    freeShippingCurrency: currency,
    dpdPriceByCountry,
    euRegisteredParcelRatesRaw: euRaw,
    euRegisteredParcelRates,
    localPickup: readLocalPickup(row),
    smartpostiFuelSurcharge:
      row?.smartpostiFuelSurcharge != null && Number.isFinite(Number(row.smartpostiFuelSurcharge))
        ? Number(row.smartpostiFuelSurcharge)
        : null,
  };
}

function readLocalPickup(row: LocalPickupRow | null): LocalPickupDetails {
  if (!row) return { ...DEFAULT_LOCAL_PICKUP };
  const price =
    row.localPickupPrice == null ? DEFAULT_LOCAL_PICKUP.price : Number(row.localPickupPrice);
  return {
    enabled: row.localPickupEnabled ?? DEFAULT_LOCAL_PICKUP.enabled,
    name: row.localPickupName?.trim() || DEFAULT_LOCAL_PICKUP.name,
    address: row.localPickupAddress?.trim() || DEFAULT_LOCAL_PICKUP.address,
    city: row.localPickupCity?.trim() || DEFAULT_LOCAL_PICKUP.city,
    postalCode: row.localPickupPostalCode?.trim() || DEFAULT_LOCAL_PICKUP.postalCode,
    country: (row.localPickupCountry?.trim() || DEFAULT_LOCAL_PICKUP.country).toUpperCase(),
    price: Number.isFinite(price) ? price : DEFAULT_LOCAL_PICKUP.price,
    instructions: row.localPickupInstructions?.trim() ?? "",
  };
}

export async function saveShippingSettings(data: {
  freeShippingThreshold: number | null;
  freeShippingCurrency: string;
  dpdPriceByCountry: DpdPriceByCountry;
  euRegisteredParcelRates: Record<string, EuRegisteredParcelRate> | null;
  localPickup: LocalPickupDetails;
  smartpostiFuelSurcharge?: number | null;
}): Promise<void> {
  const pickup = data.localPickup;
  const enabled = pickup.enabled && pickup.address.trim().length > 0;
  const pickupData = {
    localPickupEnabled: enabled,
    localPickupName: pickup.name.trim() || DEFAULT_LOCAL_PICKUP.name,
    localPickupAddress: pickup.address.trim() || DEFAULT_LOCAL_PICKUP.address,
    localPickupCity: pickup.city.trim(),
    localPickupPostalCode: pickup.postalCode.trim(),
    localPickupCountry: (pickup.country.trim() || DEFAULT_LOCAL_PICKUP.country).toUpperCase(),
    localPickupPrice: Number.isFinite(pickup.price) ? pickup.price : 0,
    localPickupInstructions: pickup.instructions.trim() || null,
  };
  await prisma.shippingSettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      freeShippingThreshold: data.freeShippingThreshold,
      freeShippingCurrency: data.freeShippingCurrency || "EUR",
      dpdPriceByCountry: data.dpdPriceByCountry as object,
      euRegisteredParcelRates:
        data.euRegisteredParcelRates != null
          ? (data.euRegisteredParcelRates as Prisma.InputJsonValue)
          : undefined,
      ...pickupData,
      smartpostiFuelSurcharge:
        data.smartpostiFuelSurcharge != null && Number.isFinite(data.smartpostiFuelSurcharge)
          ? data.smartpostiFuelSurcharge
          : null,
    } as Prisma.ShippingSettingsUncheckedCreateInput,
    update: {
      freeShippingThreshold: data.freeShippingThreshold,
      freeShippingCurrency: data.freeShippingCurrency || "EUR",
      dpdPriceByCountry: data.dpdPriceByCountry as object,
      euRegisteredParcelRates:
        data.euRegisteredParcelRates != null
          ? (data.euRegisteredParcelRates as Prisma.InputJsonValue)
          : Prisma.JsonNull,
      ...pickupData,
      smartpostiFuelSurcharge:
        data.smartpostiFuelSurcharge != null && Number.isFinite(data.smartpostiFuelSurcharge)
          ? data.smartpostiFuelSurcharge
          : null,
    } as Prisma.ShippingSettingsUncheckedUpdateInput,
  });
}
