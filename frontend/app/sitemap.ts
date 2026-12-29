import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const baseUrl = "https://www.yerbatea.lv";
const locales = ["lv", "en"] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date().toISOString();

  const staticPaths = [
    "/about",
    "/contact",
    "/products",
    "/yerba-mate",
    "/mate-gourds",
    "/accessories",
    "/drinks",
    "/privacy",
    "/terms",
    "/shipping-policy",
    "/preorder",
    "/spin",
  ];

  const [products] = await Promise.all([
    prisma.product.findMany({
      where: { active: true, archived: false, isDraft: false, isPreorder: false },
      select: { slug: true, updatedAt: true },
    }),
  ]);

  const productUrls = products.flatMap((p) =>
    locales.map((locale) => ({
      url: `${baseUrl}/${locale}/products/${encodeURIComponent(p.slug)}`,
      lastModified: p.updatedAt?.toISOString() ?? lastModified,
    })),
  );

  const staticUrls = locales.flatMap((locale) =>
    staticPaths.map((p) => ({
      url: `${baseUrl}/${locale}${p}`,
      lastModified,
    })),
  );

  const homeUrls = locales.map((locale) => ({
    url: `${baseUrl}/${locale}`,
    lastModified,
  }));

  return [...homeUrls, ...staticUrls, ...productUrls];
}

