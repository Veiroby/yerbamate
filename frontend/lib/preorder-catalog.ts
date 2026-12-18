import catalog from "../data/preorder-products.json";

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

export const BROWN_LABEL_SLUGS = [
  "imperial-traful-marron",
  "imperial-deluxe-marron",
  "camionero-traslasierra-marron",
] as const;

export function normalizeCatalogProduct(product: CatalogProduct): CatalogProduct {
  const steel = PICO_LORO_STEEL[product.id];
  if (!steel) return product;
  return { ...product, description: steel.description, material: steel.material };
}

export function preorderCatalog(): CatalogProduct[] {
  return (catalog.products as CatalogProduct[]).map(normalizeCatalogProduct);
}

export function imageFileFor(product: CatalogProduct): string {
  return product.image.replace(/^images\//, "");
}
