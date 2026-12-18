import "server-only";

import { chargedUnitPrice } from "@/lib/product-price";
import { publishedPreorderPrice } from "@/lib/preorder-pricing";
import { getPreorderCampaign } from "@/lib/preorder";

type SellableProduct = {
  isPreorder: boolean;
  active: boolean;
  archived: boolean;
  price: unknown;
  priceEUR?: unknown;
  bottleDeposit?: unknown;
};

export async function isPreorderOrderingOpen(now = Date.now()): Promise<boolean> {
  const campaign = await getPreorderCampaign();
  return now < campaign.endsAt.getTime();
}

/** Unit price to charge. Pre-orders without a positive EUR price return null. */
export function unitPriceForCheckout(product: SellableProduct): number | null {
  if (!product.active || product.archived) return null;
  if (product.isPreorder) return publishedPreorderPrice(product);
  return chargedUnitPrice(product.price, product.bottleDeposit);
}

export function checkoutLineName(name: string, isPreorder: boolean, locale: "lv" | "en"): string {
  if (!isPreorder) return name;
  return locale === "en" ? `${name} (Pre-order)` : `${name} (Priekšpasūtījums)`;
}
