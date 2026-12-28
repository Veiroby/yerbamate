/**
 * Idempotent Martín Fierro pre-order seed.
 * Creates missing products and refreshes copy. Does not overwrite a published EUR price or the visible flag.
 *
 *   npx tsx scripts/seed-preorder.ts
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../app/generated/prisma/client";
import { imageFileFor, preorderCatalog } from "../lib/preorder-catalog";
import { DEFAULT_PREORDER_ENDS_AT, DEFAULT_SHIPPING_ESTIMATE } from "../lib/preorder-pricing";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required.");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function main() {
  await prisma.preorderCampaign.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      endsAt: new Date(DEFAULT_PREORDER_ENDS_AT),
      shippingEstimateLv: DEFAULT_SHIPPING_ESTIMATE.lv,
      shippingEstimateEn: DEFAULT_SHIPPING_ESTIMATE.en,
      hideAfterEnd: false,
    },
    update: {
      shippingEstimateLv: DEFAULT_SHIPPING_ESTIMATE.lv,
      shippingEstimateEn: DEFAULT_SHIPPING_ESTIMATE.en,
    },
  });

  const products = preorderCatalog();
  for (const [index, product] of products.entries()) {
    const image = `/preorder/${imageFileFor(product)}`;
    const data = {
      name: product.displayName.lv,
      nameLv: product.displayName.lv,
      nameEn: product.displayName.en,
      description: product.description.lv,
      descriptionLv: product.description.lv,
      descriptionEn: product.description.en,
      brand: "Martín Fierro",
      origin: "Argentina",
      weight: product.size,
      isPreorder: true,
      preorderKind: product.type,
      soldAs: product.soldAs,
      preorderSort: index,
      preorderCode: product.id,
      currency: "EUR",
    };
    const priceEUR = product.priceEUR;
    if (priceEUR == null || !(priceEUR > 0)) {
      throw new Error(`Missing approved EUR price for ${product.id}`);
    }
    const existing = await prisma.product.findUnique({ where: { slug: product.slug } });
    const unpublished = !existing || existing.priceEUR == null || Number(existing.priceEUR) <= 0;
    const saved = existing
      ? await prisma.product.update({
          where: { id: existing.id },
          data: unpublished ? { ...data, price: priceEUR, priceEUR } : data,
        })
      : await prisma.product.create({
          data: {
            id: `preorder_${product.slug}`,
            slug: product.slug,
            price: priceEUR,
            priceEUR,
            active: true,
            ...data,
          },
        });

    const alt = product.displayName.lv;
    const imageRow = await prisma.productImage.findFirst({
      where: { productId: saved.id, url: image },
    });
    if (!imageRow) {
      await prisma.productImage.create({
        data: {
          id: `preorder_img_${product.slug}`,
          productId: saved.id,
          url: image,
          altText: alt,
          position: 0,
        },
      });
    } else if (imageRow.altText !== alt) {
      await prisma.productImage.update({ where: { id: imageRow.id }, data: { altText: alt } });
    }
  }

  console.log(`Pre-order catalog ready: ${products.length} products with approved EUR prices where still unpublished.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
