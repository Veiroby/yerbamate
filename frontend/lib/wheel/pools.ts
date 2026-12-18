import "server-only";
import { prisma } from "@/lib/db";
import { getInventoryStockBySlug, onHandFromVariants } from "@/lib/shelf-stock";
import type { PoolName, PoolProduct } from "@/components/spin-to-win/prizes";
import { groupWheelPools, type WheelPoolCandidate } from "@/lib/wheel/pool-rules";

export type { WheelPoolCandidate } from "@/lib/wheel/pool-rules";
export {
  classifyWheelProduct,
  groupWheelPools,
  isStorefrontInStock,
} from "@/lib/wheel/pool-rules";

/** Live in-stock gourd and tea pools. Called on every page view and every spin. */
export async function loadInStockPools(locale: "lv" | "en"): Promise<Record<PoolName, PoolProduct[]>> {
  const [products, stockBySlug] = await Promise.all([
    prisma.product.findMany({
      where: {
        active: true,
        archived: false,
        isDraft: false,
        isPreorder: false,
      },
      include: {
        category: { select: { slug: true } },
        images: { orderBy: { position: "asc" }, take: 1 },
        variants: { include: { inventoryItems: true } },
      },
    }),
    getInventoryStockBySlug(),
  ]);

  const candidates: WheelPoolCandidate[] = products.map((product) => ({
    id: product.id,
    slug: product.slug,
    name: product.name,
    weight: product.weight,
    priceEur: Number(product.price).toFixed(2),
    categorySlug: product.category?.slug ?? null,
    image: product.images[0]?.url ?? null,
    active: product.active,
    archived: product.archived,
    isDraft: product.isDraft,
    isPreorder: product.isPreorder,
    quantityLeft: onHandFromVariants(stockBySlug, product),
  }));

  return groupWheelPools(candidates, locale);
}
