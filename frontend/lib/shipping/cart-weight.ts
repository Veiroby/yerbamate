import { prisma } from "@/lib/db";
import { parseLooseWeightKg } from "./parse-product-weight-kg";
import {
  SMARTPOSTI_DEFAULT_UNIT_KG,
  SMARTPOSTI_MIN_CHARGEABLE_KG,
} from "./smartposti-constants";

export { parseLooseWeightKg } from "./parse-product-weight-kg";

export function productUnitWeightKg(product: {
  shippingWeightKg: unknown;
  weight: string | null;
} | null): number {
  if (!product) return 0;
  if (product.shippingWeightKg != null) {
    const n = Number(product.shippingWeightKg);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return parseLooseWeightKg(product.weight) ?? 0;
}

/** SmartPosti unit weight: 0.5 kg when shipping weight is missing, null, or 0. */
export function smartPostiUnitWeightKg(product: {
  shippingWeightKg: unknown;
  weight: string | null;
} | null): number {
  const kg = productUnitWeightKg(product);
  return kg > 0 ? kg : SMARTPOSTI_DEFAULT_UNIT_KG;
}

/**
 * Sum of line weights (kg × qty). When nothing can be inferred, returns 0 (caller may treat as 1 kg for quotes).
 */
export async function getCartTotalWeightKg(cartId: string | null | undefined): Promise<number> {
  if (!cartId) return 0;
  const items = await prisma.cartItem.findMany({
    where: { cartId },
    include: {
      product: {
        select: { shippingWeightKg: true, weight: true },
      },
    },
  });
  let sum = 0;
  for (const item of items) {
    sum += productUnitWeightKg(item.product) * item.quantity;
  }
  return sum;
}

/** Billing weight for LP parcel quote: at least 1 kg when cart weight is unknown. */
export async function getCartBillingWeightKg(cartId: string | null | undefined): Promise<number> {
  const raw = await getCartTotalWeightKg(cartId);
  if (raw <= 0) return 1;
  return raw;
}

/**
 * Cart weight for SmartPosti quotes. Missing product weights count as 0.5 kg per unit.
 * Empty carts use the 0.1 kg minimum chargeable weight.
 */
export async function getSmartPostiCartWeightKg(
  cartId: string | null | undefined,
): Promise<number> {
  if (!cartId) return SMARTPOSTI_MIN_CHARGEABLE_KG;
  const items = await prisma.cartItem.findMany({
    where: { cartId },
    include: {
      product: {
        select: { shippingWeightKg: true, weight: true },
      },
    },
  });
  if (items.length === 0) return SMARTPOSTI_MIN_CHARGEABLE_KG;
  let sum = 0;
  for (const item of items) {
    sum += smartPostiUnitWeightKg(item.product) * item.quantity;
  }
  return Math.max(sum, SMARTPOSTI_MIN_CHARGEABLE_KG);
}
