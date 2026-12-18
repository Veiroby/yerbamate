import { prisma } from "@/lib/db";
import type { Prisma } from "@/app/generated/prisma/client";
import {
  categorySlugIncludingAdminDuplicates,
  mateGourdsCategoryWhere,
} from "@/lib/category-filters";
import { sortCatalogProducts } from "@/lib/catalog-sort";
import { getInventoryStockBySlug, storefrontOnHand } from "@/lib/shelf-stock";

const CAROUSEL_INCLUDE = {
  category: { select: { slug: true, name: true } },
  images: { orderBy: { position: "asc" as const }, take: 1 },
  variants: { include: { inventoryItems: true } },
} satisfies Prisma.ProductInclude;

export type HomeCarouselProduct = Prisma.ProductGetPayload<{
  include: typeof CAROUSEL_INCLUDE;
}>;

const YERBA_BESTSELLER_HINTS = [
  "Canarias",
  "Amanda",
  "Taragui",
  "Playadito",
  "CBSe",
  "Rosamonte",
] as const;

const STORE_VISIBLE: Prisma.ProductWhereInput = {
  active: true,
  archived: false,
  isDraft: false,
  isPreorder: false,
};

function localQuantity(p: HomeCarouselProduct): number {
  return p.variants.reduce(
    (sum, v) => sum + v.inventoryItems.reduce((s, i) => s + i.quantity, 0),
    0,
  );
}

function quantityLeft(p: HomeCarouselProduct, stockBySlug: Map<string, number>): number {
  return storefrontOnHand(stockBySlug, p.slug, p.stockLocation, localQuantity(p));
}

function sortHomeProducts(
  products: HomeCarouselProduct[],
  stockBySlug: Map<string, number>,
): HomeCarouselProduct[] {
  const sortable = products.map((p) => ({
    product: p,
    quantityLeft: quantityLeft(p, stockBySlug),
    stockLocation: p.stockLocation,
    isBestseller: p.isBestseller,
    bestsellerRank: p.bestsellerRank,
    catalogSortOrder: p.catalogSortOrder,
    name: p.name,
  }));
  return sortCatalogProducts(sortable).map((row) => row.product);
}

function dedupeProducts(products: HomeCarouselProduct[]): HomeCarouselProduct[] {
  const seen = new Set<string>();
  const out: HomeCarouselProduct[] = [];
  for (const p of products) {
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    out.push(p);
  }
  return out;
}

async function yerbaMateBestsellers(take: number): Promise<HomeCarouselProduct[]> {
  const flagged = await prisma.product.findMany({
    where: {
      ...STORE_VISIBLE,
      isBestseller: true,
      category: categorySlugIncludingAdminDuplicates("yerba-mate"),
    },
    orderBy: [{ bestsellerRank: "asc" }, { name: "asc" }],
    take,
    include: CAROUSEL_INCLUDE,
  });
  if (flagged.length >= Math.min(3, take)) {
    return flagged;
  }

  const byName = await prisma.product.findMany({
    where: {
      ...STORE_VISIBLE,
      category: categorySlugIncludingAdminDuplicates("yerba-mate"),
      OR: YERBA_BESTSELLER_HINTS.map((hint) => ({
        name: { contains: hint, mode: "insensitive" as const },
      })),
    },
    orderBy: { name: "asc" },
    take: take * 2,
    include: CAROUSEL_INCLUDE,
  });

  return dedupeProducts([...flagged, ...byName]).slice(0, take);
}

async function mateGourdsForCarousel(
  take: number,
  stockBySlug: Map<string, number>,
): Promise<HomeCarouselProduct[]> {
  return prisma.product.findMany({
    where: {
      ...STORE_VISIBLE,
      category: mateGourdsCategoryWhere(),
    },
    orderBy: { createdAt: "desc" },
    take: take * 2,
    include: CAROUSEL_INCLUDE,
  }).then((rows) => sortHomeProducts(rows, stockBySlug).slice(0, take));
}

async function newestVisibleYerba(take: number): Promise<HomeCarouselProduct[]> {
  return prisma.product.findMany({
    where: {
      ...STORE_VISIBLE,
      category: categorySlugIncludingAdminDuplicates("yerba-mate"),
    },
    orderBy: { updatedAt: "desc" },
    take,
    include: CAROUSEL_INCLUDE,
  });
}

const NEW_ARRIVAL_DAYS = 60;

/** Products added recently, in any category. Newest first. */
async function newestAddedProducts(take: number): Promise<HomeCarouselProduct[]> {
  const since = new Date(Date.now() - NEW_ARRIVAL_DAYS * 24 * 60 * 60 * 1000);
  return prisma.product.findMany({
    where: {
      ...STORE_VISIBLE,
      createdAt: { gte: since },
    },
    orderBy: { createdAt: "desc" },
    take,
    include: CAROUSEL_INCLUDE,
  });
}

/** New arrivals: products added in the last 60 days, then bestsellers to fill the row. */
export async function getHomeNewArrivalsProducts(
  limit = 8,
): Promise<HomeCarouselProduct[]> {
  const stockBySlug = await getInventoryStockBySlug();
  const newest = sortHomeProducts(await newestAddedProducts(Math.max(limit * 4, 24)), stockBySlug).slice(0, limit);
  if (newest.length >= limit) return newest;

  const yerbaSlots = Math.ceil(limit * 0.55);
  const gourdSlots = limit - yerbaSlots;
  const [yerba, gourds] = await Promise.all([
    yerbaMateBestsellers(yerbaSlots),
    mateGourdsForCarousel(gourdSlots, stockBySlug),
  ]);

  return sortHomeProducts(dedupeProducts([...newest, ...yerba, ...gourds]), stockBySlug).slice(0, limit);
}

/** Drinks carousel, in the order set on the product. */
export async function getHomeDrinksProducts(
  limit = 8,
): Promise<HomeCarouselProduct[]> {
  return prisma.product.findMany({
    where: {
      ...STORE_VISIBLE,
      category: categorySlugIncludingAdminDuplicates("drinks"),
    },
    orderBy: [{ catalogSortOrder: "asc" }, { createdAt: "desc" }],
    take: limit,
    include: CAROUSEL_INCLUDE,
  });
}

/** Yerba mate carousel: newest products first, then bestsellers. */
export async function getHomeYerbaMateProducts(
  limit = 8,
): Promise<HomeCarouselProduct[]> {
  const stockBySlug = await getInventoryStockBySlug();
  const newest = await newestVisibleYerba(2);
  const products = await prisma.product.findMany({
    where: {
      ...STORE_VISIBLE,
      category: categorySlugIncludingAdminDuplicates("yerba-mate"),
    },
    orderBy: [
      { isBestseller: "desc" },
      { bestsellerRank: "asc" },
      { name: "asc" },
    ],
    take: limit * 3,
    include: CAROUSEL_INCLUDE,
  });

  const flagged = sortHomeProducts(products.filter((p) => p.isBestseller), stockBySlug);
  const rest =
    flagged.length >= limit
      ? flagged
      : sortHomeProducts(
          dedupeProducts([
            ...flagged,
            ...(await yerbaMateBestsellers(limit)),
            ...products,
          ]),
          stockBySlug,
        );

  return sortHomeProducts(dedupeProducts([...newest, ...rest]), stockBySlug).slice(0, limit);
}

/**
 * Homepage essentials grid.
 * Admin → Main page: featured promo products, then the top-selling collection,
 * then the new-arrivals collection. If none are set, yerba bestsellers.
 */
export async function getHomeEssentialsProducts(limit = 4): Promise<HomeCarouselProduct[]> {
  const settings = await prisma.siteSettings.findUnique({ where: { id: "default" } });
  const promoIds = (settings?.homePromoProductIds ?? []).filter(Boolean);

  if (promoIds.length > 0) {
    const rows = await prisma.product.findMany({
      where: { id: { in: promoIds }, ...STORE_VISIBLE },
      include: CAROUSEL_INCLUDE,
    });
    const byId = new Map(rows.map((row) => [row.id, row]));
    return promoIds.flatMap((id) => {
      const product = byId.get(id);
      return product ? [product] : [];
    }).slice(0, limit);
  }

  const collectionId = settings?.homeTopSellingCollectionId || settings?.homeNewArrivalsCollectionId || null;
  if (collectionId) {
    const links = await prisma.productInCollection.findMany({
      where: { collectionId, product: STORE_VISIBLE },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      take: limit,
      include: { product: { include: CAROUSEL_INCLUDE } },
    });
    return links.map((link) => link.product);
  }

  return getHomeYerbaMateProducts(Math.min(3, limit));
}

export type HomeDeckKey = "yerba" | "gourds" | "more";

function isDrinksOrAccessorySlug(slug: string): boolean {
  return (
    slug === "drinks" ||
    slug.startsWith("drinks-") ||
    slug === "accessories" ||
    slug.startsWith("accessories-") ||
    slug === "bombilla" ||
    slug.startsWith("bombilla")
  );
}

function slugDeck(slug: string): HomeDeckKey | null {
  if (slug === "yerba-mate" || slug.startsWith("yerba-mate-")) return "yerba";
  if (
    slug === "mate-gourds" ||
    slug.startsWith("mate-gourds-") ||
    slug === "mate-gourd" ||
    slug.startsWith("mate-gourd-") ||
    slug.startsWith("mate-trauc")
  ) {
    return "gourds";
  }
  if (isDrinksOrAccessorySlug(slug)) return "more";
  return null;
}

/**
 * Three homepage decks. Categories match by slug; any category that does not
 * match is assigned by admin sortOrder: first leftover becomes Yerba, the next
 * becomes Gourds, and the rest join Drinks & more.
 */
export async function getHomeDeckProducts(): Promise<Record<HomeDeckKey, HomeCarouselProduct[]>> {
  const [products, categories, stockBySlug] = await Promise.all([
    prisma.product.findMany({
      where: STORE_VISIBLE,
      include: CAROUSEL_INCLUDE,
    }),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, slug: true },
    }),
    getInventoryStockBySlug(),
  ]);

  const bucketByCategory = new Map<string, HomeDeckKey>();
  const unmatched: { id: string }[] = [];
  for (const category of categories) {
    const bucket = slugDeck(category.slug);
    if (bucket) bucketByCategory.set(category.id, bucket);
    else unmatched.push(category);
  }
  const has = (key: HomeDeckKey) => [...bucketByCategory.values()].includes(key);
  if (!has("yerba") && unmatched.length) {
    bucketByCategory.set(unmatched.shift()!.id, "yerba");
  }
  if (!has("gourds") && unmatched.length) {
    bucketByCategory.set(unmatched.shift()!.id, "gourds");
  }
  for (const category of unmatched) bucketByCategory.set(category.id, "more");

  const grouped: Record<HomeDeckKey, HomeCarouselProduct[]> = { yerba: [], gourds: [], more: [] };
  for (const product of products) {
    const bucket = product.categoryId ? bucketByCategory.get(product.categoryId) ?? "more" : "more";
    grouped[bucket].push(product);
  }

  const ordered = (rows: HomeCarouselProduct[]) =>
    sortHomeProducts(rows, stockBySlug);

  return {
    yerba: ordered(grouped.yerba),
    gourds: ordered(grouped.gourds),
    more: ordered(grouped.more),
  };
}
