import catalog from "../data/preorder-products.json";
import { withPreorderStorefrontCopy } from "./preorder-pricing";

export type PreorderLang = "lv" | "en";
export type PreorderKind = "gourd" | "bombilla";
export type SoldAs = "item" | "piece";

export type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  displayName: Record<PreorderLang, string>;
  type: PreorderKind;
  description: Record<PreorderLang, string>;
  material: string | null;
  size: string | null;
  priceEUR: number | null;
  image: string;
  soldAs: SoldAs;
  unitsPerProduct: number;
};

/** Owner confirmed these three are stainless steel, not alpaca. */
const PICO_LORO_STEEL: Record<string, Pick<CatalogProduct, "description" | "material">> = {
  "pre-24": {
    material: "Acero inoxidable",
    description: {
      lv: 'Klasisks nerūsējošā tērauda bombiljons ar izliektu "pico de loro" iemutni.',
      en: 'Classic stainless-steel bombilla with a curved "pico de loro" (parrot-beak) mouthpiece.',
    },
  },
  "pre-25": {
    material: "Acero inoxidable, cuerpo cincelado",
    description: {
      lv: "Nerūsējošā tērauda bombiljons ar izliektu iemutni un gravētu (kaltu) kātu.",
      en: "Stainless-steel bombilla with a curved mouthpiece and an engraved (chased) stem.",
    },
  },
  "pre-26": {
    material: "Acero inoxidable, pico de loro de bronce",
    description: {
      lv: "Nerūsējošā tērauda bombiljons ar izliektu bronzas (zelta tonī) iemutni.",
      en: "Stainless-steel bombilla with a curved bronze (gold-tone) mouthpiece.",
    },
  },
};

/** Owner-approved EUR prices: +50% on the catalog reference, then 21% VAT on top. Shelf price matches. */
export const APPROVED_PREORDER_EUR: Record<string, number> = {
  "pre-01": 76.2,
  "pre-02": 43.63,
  "pre-03": 46.54,
  "pre-04": 76.2,
  "pre-05": 46.54,
  "pre-06": 56.42,
  "pre-07": 43.63,
  "pre-08": 24.43,
  "pre-09": 24.43,
  "pre-10": 38.39,
  "pre-11": 34.9,
  "pre-12": 34.9,
  "pre-13": 34.9,
  "pre-14": 34.9,
  "pre-15": 30.25,
  "pre-16": 40.14,
  "pre-17": 43.63,
  "pre-18": 43.63,
  "pre-19": 40.14,
  "pre-20": 43.63,
  "pre-21": 34.9,
  "pre-22": 25.01,
  "pre-23": 34.9,
  "pre-24": 4.07,
  "pre-25": 4.07,
  "pre-26": 4.42,
};

export const BROWN_LABEL_SLUGS = [
  "imperial-traful-marron",
  "imperial-deluxe-marron",
  "camionero-traslasierra-marron",
] as const;

export function normalizeCatalogProduct(product: CatalogProduct): CatalogProduct {
  const steel = PICO_LORO_STEEL[product.id];
  const priceEUR = APPROVED_PREORDER_EUR[product.id] ?? product.priceEUR;
  const description = steel?.description ?? product.description;
  return {
    ...product,
    ...(steel ? { material: steel.material } : {}),
    description: {
      lv: withPreorderStorefrontCopy(description.lv, "lv", product.soldAs),
      en: withPreorderStorefrontCopy(description.en, "en", product.soldAs),
    },
    priceEUR,
  };
}

export function preorderCatalog(): CatalogProduct[] {
  return (catalog.products as CatalogProduct[]).map(normalizeCatalogProduct);
}

export function imageFileFor(product: CatalogProduct): string {
  return product.image.replace(/^images\//, "");
}
