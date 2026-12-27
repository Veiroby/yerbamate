import {
  isSmartPostiMethodId,
  isSmartPostiPostalMethodId,
} from "./smartposti-constants";
import { resolveSmartPostiPickupPointById } from "./smartposti-pickup";
import {
  quoteSmartPostiShipping,
  resolveSmartPostiFuelSurcharge,
  serviceFromMethodId,
} from "./smartposti-rates";
import { getSmartPostiCartWeightKg } from "./cart-weight";

export type SmartPostiShippingAddress = {
  name: string;
  line1: string;
  line2?: string;
  city: string;
  postalCode: string;
  country: string;
  shippingMethodId?: string;
  shippingMethodName?: string;
  smartpostiPickupPointId?: string;
  smartpostiPickupPointName?: string;
  smartpostiPickupPointAddress?: string;
  smartpostiPickupPointCity?: string;
  smartpostiPickupPointPostalCode?: string;
  smartpostiService?: string;
  smartpostiWeightKg?: number;
  smartpostiParcelCount?: number;
};

export async function buildSmartPostiCheckoutAddress(input: {
  shippingOptionId: string;
  shippingMethodName?: string | null;
  country: string;
  cartId: string;
  name: string;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  postalCode?: string | null;
  pickupPointId?: string | null;
  pickupPointName?: string | null;
  fuelSurcharge?: number | null;
  locale?: "lv" | "en";
}): Promise<
  | { ok: true; address: SmartPostiShippingAddress }
  | { ok: false; error: string }
> {
  const isLv = input.locale === "lv";
  if (!isSmartPostiMethodId(input.shippingOptionId)) {
    return { ok: false, error: isLv ? "Nederīga SmartPosti piegāde" : "Invalid SmartPosti shipping method" };
  }

  const service = serviceFromMethodId(input.shippingOptionId);
  if (!service) {
    return { ok: false, error: isLv ? "Nederīga SmartPosti piegāde" : "Invalid SmartPosti shipping method" };
  }

  const weightKg = await getSmartPostiCartWeightKg(input.cartId);
  const quote = quoteSmartPostiShipping({
    countryCode: input.country,
    weightKg,
    service,
    fuelSurcharge: resolveSmartPostiFuelSurcharge(input.fuelSurcharge),
  });
  if (!quote.ok) {
    return {
      ok: false,
      error: isLv
        ? "SmartPosti šai valstij nav pieejams"
        : "SmartPosti is not available for this country",
    };
  }

  const meta = {
    shippingMethodId: input.shippingOptionId,
    shippingMethodName: input.shippingMethodName ?? undefined,
    smartpostiService: service,
    smartpostiWeightKg: quote.chargeableKg,
    smartpostiParcelCount: quote.parcels,
  };

  if (isSmartPostiPostalMethodId(input.shippingOptionId)) {
    if (!input.pickupPointId) {
      return {
        ok: false,
        error: isLv ? "Lūdzu, izvēlieties SmartPosti pakomātu" : "Please select a SmartPosti parcel locker",
      };
    }
    const point = await resolveSmartPostiPickupPointById(input.country, input.pickupPointId);
    if (!point) {
      return {
        ok: false,
        error: isLv ? "Nederīgs SmartPosti piegādes punkts" : "Invalid SmartPosti pickup point",
      };
    }
    return {
      ok: true,
      address: {
        name: input.name,
        line1: `${point.name} — ${point.address}`,
        city: point.city,
        postalCode: point.postalCode,
        country: point.country,
        smartpostiPickupPointId: point.id,
        smartpostiPickupPointName: input.pickupPointName ?? point.name,
        smartpostiPickupPointAddress: point.address,
        smartpostiPickupPointCity: point.city,
        smartpostiPickupPointPostalCode: point.postalCode,
        ...meta,
      },
    };
  }

  if (!input.addressLine1 || !input.city || !input.postalCode) {
    return {
      ok: false,
      error: isLv ? "Trūkst obligāto adreses lauku" : "Missing required address fields",
    };
  }

  return {
    ok: true,
    address: {
      name: input.name,
      line1: input.addressLine1,
      line2: input.addressLine2 ?? undefined,
      city: input.city,
      postalCode: input.postalCode,
      country: input.country,
      ...meta,
    },
  };
}
