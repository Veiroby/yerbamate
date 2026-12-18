import type { PoolName, PoolProduct } from "@/components/spin-to-win/prizes";

const ACCESSORY_RE = /bombill|brush|kart[aá]ček|cleaner|mate system/i;
const CLUB_MATE_RE = /club-?\s*mate/i;
const EXCLUDED_SLUGS = new Set(["rosamonte-traditional-1000g"]);

export type WheelPoolCandidate = {
  id: string;
  slug: string;
  name: string;
  weight: string | null;
  priceEur: string;
  categorySlug: string | null;
  image: string | null;
  active: boolean;
  archived: boolean;
  isDraft: boolean;
  isPreorder: boolean;
  /**
   * Same number the storefront uses for the Izpārdots badge:
   * Supabase shelf stock when that catalogue is configured, otherwise the
   * sum of local inventory rows. `quantityLeft <= 0` is sold out, including
   * a local quantity of -1.
   */
  quantityLeft: number;
};

function slugStarts(slug: string | null | undefined, base: string): boolean {
  if (!slug) return false;
  return slug === base || slug.startsWith(`${base}-`);
}

export function isExcludedWheelCategory(slug: string | null | undefined): boolean {
  return slugStarts(slug, "bombilla") || slugStarts(slug, "accessories") || slugStarts(slug, "drinks");
}

export function isGourdCategory(slug: string | null | undefined): boolean {
  return slugStarts(slug, "mate-gourds") || slugStarts(slug, "mate-gourd") || slugStarts(slug, "mate-trauc");
}

export function isYerbaCategory(slug: string | null | undefined): boolean {
  return slugStarts(slug, "yerba-mate");
}

export function isRosamonteOneKilo(product: { name: string; slug: string; weight: string | null }): boolean {
  if (EXCLUDED_SLUGS.has(product.slug)) return true;
  const haystack = `${product.name} ${product.weight ?? ""} ${product.slug}`;
  return /rosamonte/i.test(product.name) && /(1\s?kg|1000\s?g)/i.test(haystack);
}

/** Storefront availability. A raw inventory quantity above zero is not enough. */
export function isStorefrontInStock(
  product: Pick<WheelPoolCandidate, "active" | "archived" | "isDraft" | "isPreorder" | "quantityLeft">,
): boolean {
  if (!product.active || product.archived || product.isDraft || product.isPreorder) return false;
  return product.quantityLeft > 0;
}

export function classifyWheelProduct(product: WheelPoolCandidate): PoolName | "excluded" {
  if (!isStorefrontInStock(product)) return "excluded";
  if (EXCLUDED_SLUGS.has(product.slug) || isRosamonteOneKilo(product)) return "excluded";
  if (isExcludedWheelCategory(product.categorySlug)) return "excluded";
  if (ACCESSORY_RE.test(product.name) || ACCESSORY_RE.test(product.slug)) return "excluded";
  if (CLUB_MATE_RE.test(product.name) || CLUB_MATE_RE.test(product.slug)) return "excluded";
  if (isGourdCategory(product.categorySlug) || /gourd/i.test(product.name)) return "gourds";
  if (isYerbaCategory(product.categorySlug)) return "teas";
  return "excluded";
}

export function toPoolProduct(product: WheelPoolCandidate, locale: "lv" | "en"): PoolProduct {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    category: product.categorySlug,
    priceEur: product.priceEur,
    weight: product.weight,
    stock: "in_stock",
    quantity: product.quantityLeft,
    image: product.image ?? "",
    localImage: "",
    url: `/${locale}/products/${encodeURIComponent(product.slug)}`,
  };
}

export function groupWheelPools(
  products: WheelPoolCandidate[],
  locale: "lv" | "en",
): Record<PoolName, PoolProduct[]> {
  const gourds: PoolProduct[] = [];
  const teas: PoolProduct[] = [];
  for (const product of products) {
    const kind = classifyWheelProduct(product);
    if (kind === "gourds") gourds.push(toPoolProduct(product, locale));
    else if (kind === "teas") teas.push(toPoolProduct(product, locale));
  }
  gourds.sort((a, b) => a.name.localeCompare(b.name));
  teas.sort((a, b) => a.name.localeCompare(b.name));
  return { gourds, teas };
}
