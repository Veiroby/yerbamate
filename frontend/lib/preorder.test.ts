import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { APPROVED_PREORDER_EUR, BROWN_LABEL_SLUGS, preorderCatalog } from "@/lib/preorder-catalog";
import {
  countdownRemaining,
  DEFAULT_PREORDER_ENDS_AT,
  PREORDER_PRICE_PER_PIECE,
  PREORDER_SHIPPING_NOTICE,
  preorderDescriptionLead,
  preorderSurfaceVisible,
  publishedPreorderPrice,
  rigaLocalToUtc,
  utcToRigaInput,
  withPreorderStorefrontCopy,
} from "@/lib/preorder-pricing";

describe("pre-order campaign", () => {
  it("keeps the default deadline at 2027-01-31 23:59:59 Europe/Riga", () => {
    expect(utcToRigaInput(new Date(DEFAULT_PREORDER_ENDS_AT))).toBe("2027-01-31T23:59:59");
    expect(rigaLocalToUtc("2027-01-31T23:59:59")?.toISOString()).toBe(DEFAULT_PREORDER_ENDS_AT);
  });

  it("counts down from an absolute UTC instant and stops at the deadline", () => {
    const target = Date.parse(DEFAULT_PREORDER_ENDS_AT);
    expect(countdownRemaining(target - 90_000, target)).toEqual({
      days: 0,
      hours: 0,
      minutes: 1,
      seconds: 30,
    });
    expect(countdownRemaining(target, target)).toBeNull();
    expect(countdownRemaining(target + 1, target)).toBeNull();
  });

  it("treats a missing or zero EUR price as unpublished", () => {
    expect(publishedPreorderPrice({ priceEUR: null, price: 0 })).toBeNull();
    expect(publishedPreorderPrice({ priceEUR: 0, price: 12 })).toBeNull();
    expect(publishedPreorderPrice({ priceEUR: null, price: 18.5 })).toBe(18.5);
    expect(publishedPreorderPrice({ priceEUR: 24, price: 0 })).toBe(24);
  });

  it("keeps the closed campaign visible unless the owner hides it", () => {
    const ends = Date.parse(DEFAULT_PREORDER_ENDS_AT);
    expect(preorderSurfaceVisible(false, ends, ends + 1)).toBe(true);
    expect(preorderSurfaceVisible(true, ends, ends + 1)).toBe(false);
    expect(preorderSurfaceVisible(true, ends, ends - 1)).toBe(true);
  });

  it("labels Traful, Deluxe, and Traslasierra brown, as in the catalog", () => {
    const products = preorderCatalog();
    for (const slug of BROWN_LABEL_SLUGS) {
      const product = products.find((item) => item.slug === slug);
      expect(product?.displayName.lv).toContain("Brūns");
      expect(product?.displayName.en).toContain("Brown");
      expect(product?.displayName.lv.toLowerCase()).not.toContain("bordo");
      expect(product?.displayName.en.toLowerCase()).not.toContain("burgundy");
    }
  });

  it("describes the three Pico Loro bombillas as stainless steel, not alpaca", () => {
    const picos = preorderCatalog().filter((product) => product.id === "pre-24" || product.id === "pre-25" || product.id === "pre-26");
    expect(picos).toHaveLength(3);
    for (const product of picos) {
      const text = `${product.description.lv} ${product.description.en} ${product.material ?? ""}`.toLowerCase();
      expect(product.description.lv.toLowerCase()).toContain("nerūsējoš");
      expect(product.description.en.toLowerCase()).toContain("stainless");
      expect(text).not.toContain("alpaca");
      expect(text).not.toContain("alpaka");
    }
  });

  it("adds the Argentina February 14 shipping notice to every pre-order description", () => {
    for (const product of preorderCatalog()) {
      expect(product.description.lv).toContain(PREORDER_SHIPPING_NOTICE.lv);
      expect(product.description.en).toContain(PREORDER_SHIPPING_NOTICE.en);
      expect(preorderDescriptionLead(product.description.lv)).not.toContain("14. februārī");
      if (product.soldAs === "piece") {
        expect(product.description.lv).toContain(PREORDER_PRICE_PER_PIECE.lv);
        expect(product.description.en).toContain(PREORDER_PRICE_PER_PIECE.en);
      }
    }
    expect(withPreorderStorefrontCopy("Short copy.", "en")).toContain(PREORDER_SHIPPING_NOTICE.en);
  });

  it("ships the approved EUR prices and no Argentine peso amounts", () => {
    const raw = readFileSync(new URL("../data/preorder-products.json", import.meta.url), "utf8");
    const migration = readFileSync(
      new URL("../prisma/migrations/20261218140000_preorder_eur_prices/migration.sql", import.meta.url),
      "utf8",
    );
    expect(raw).not.toContain("catalogPriceARS");
    expect(raw).not.toContain("ARS");
    const bundled = JSON.parse(raw).products as { id: string; priceEUR: number }[];
    const products = preorderCatalog();
    expect(products).toHaveLength(26);
    expect(Object.keys(APPROVED_PREORDER_EUR)).toHaveLength(26);
    for (const product of products) {
      const price = APPROVED_PREORDER_EUR[product.id];
      expect(price).toBeGreaterThan(0);
      expect(product.priceEUR).toBe(price);
      expect(bundled.find((item) => item.id === product.id)?.priceEUR).toBe(price);
      expect(raw).toContain(`"id": "${product.id}"`);
      expect(migration).toContain(`'${product.id}'`);
      expect(migration).toContain(price.toFixed(2));
      expect(Math.round(price * 100)).toBe(Math.round(Number(price.toFixed(2)) * 100));
    }
    expect(migration).toContain('"priceEUR" IS NULL');
    expect(migration.match(/UPDATE "Product"/g)).toHaveLength(26);
  });

  it("updates pre-order descriptions without touching prices", () => {
    const migration = readFileSync(
      new URL("../prisma/migrations/20261228210000_preorder_shipping_descriptions/migration.sql", import.meta.url),
      "utf8",
    );
    expect(migration).toContain(PREORDER_SHIPPING_NOTICE.lv);
    expect(migration).toContain(PREORDER_SHIPPING_NOTICE.en);
    expect(migration).not.toMatch(/"price"/);
    expect(migration).not.toMatch(/"priceEUR"/);
    expect(migration.match(/UPDATE "Product"/g)).toHaveLength(26);
    for (const product of preorderCatalog()) {
      expect(migration).toContain(`"preorderCode" = '${product.id}'`);
    }
  });
});
