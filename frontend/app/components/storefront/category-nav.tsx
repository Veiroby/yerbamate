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
  if (DEDICATED_CATEGORY_PATHS.has(slug)) return `/${locale}/${slug}`;
  return `/${locale}/products?category=${encodeURIComponent(slug)}`;
}
