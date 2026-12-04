"use client";

import { createContext, useContext, type ReactNode } from "react";

export type StoreCategoryLink = {
  name: string;
  slug: string;
};

type StoreNavValue = {
  categories: StoreCategoryLink[];
  instagramUsername: string;
};

const CategoryNavContext = createContext<StoreNavValue>({
  categories: [],
  instagramUsername: "yerbatealatvia",
});

export function CategoryNavProvider({
  categories,
  instagramUsername = "yerbatealatvia",
  children,
}: {
  categories: StoreCategoryLink[];
  instagramUsername?: string;
  children: ReactNode;
}) {
  return (
    <CategoryNavContext.Provider value={{ categories, instagramUsername }}>{children}</CategoryNavContext.Provider>
  );
}

export function useCategoryNav(): StoreCategoryLink[] {
  return useContext(CategoryNavContext).categories;
}

export function useInstagramUsername(): string {
  return useContext(CategoryNavContext).instagramUsername;
}

const DEDICATED_CATEGORY_PATHS = new Set(["yerba-mate", "mate-gourds", "accessories", "drinks"]);

export function categoryHref(locale: string, slug: string): string {
  if (slug === "mate-gourd" || slug.startsWith("mate-gourd-") || slug.startsWith("mate-trauc")) {
    return `/${locale}/mate-gourds`;
  }
  if (DEDICATED_CATEGORY_PATHS.has(slug)) return `/${locale}/${slug}`;
  return `/${locale}/products?category=${encodeURIComponent(slug)}`;
}

/** Bilingual labels. Admin → Languages overrides these keys; otherwise the category's admin name is used. */
const CATEGORY_LABEL_KEYS: { test: (slug: string) => boolean; key: string }[] = [
  { test: (slug) => slug === "yerba-mate" || slug.startsWith("yerba-mate-"), key: "products.categoryYerbaMate" },
  {
    test: (slug) =>
      slug === "mate-gourds" ||
      slug.startsWith("mate-gourds-") ||
      slug === "mate-gourd" ||
      slug.startsWith("mate-gourd-") ||
      slug.startsWith("mate-trauc"),
    key: "products.categoryMateGourds",
  },
  { test: (slug) => slug === "accessories" || slug.startsWith("accessories-"), key: "landing.accessories" },
  { test: (slug) => slug === "drinks" || slug.startsWith("drinks-"), key: "products.categoryDrinks" },
  { test: (slug) => slug === "bombilla" || slug.startsWith("bombilla"), key: "landing.bombillas" },
];

export function categoryLabel(
  category: StoreCategoryLink,
  t: (key: string) => string,
): string {
  const match = CATEGORY_LABEL_KEYS.find((entry) => entry.test(category.slug));
  const key = match?.key ?? `category.${category.slug}`;
  const translated = t(key);
  if (!translated || translated === key) return category.name;
  return translated;
}

export const NAV_CATEGORY_LIMIT = 4;
