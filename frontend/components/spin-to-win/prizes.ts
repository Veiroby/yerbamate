/**
 * YerbaTea spin-to-win — prize configuration (owner rules, 2026-12-18).
 * Source of truth: prizes.json (outcomes + odds + product pools + visual slices).
 *
 * Odds (weights out of 1000):
 *   gourd (grand prize)  1   = 0.1%  (1 in 1000)
 *   tea                  10  = 1.0%  (1 in 100)
 *   20% off              20  = 2.0%  (1 in 50)
 *   15% off              50  = 5.0%  (1 in 20)
 *   10% off              200 = 20.0% (1 in 5)
 *   no prize             2   = 0.2%  (1 in 500)
 *   free shipping        717 = 71.7% (remaining: 1000 - 1 - 10 - 20 - 50 - 200 - 2)
 *   total                1000 = 100%
 *
 * The wheel shows 16 visual slices with variable widths. The grand-prize gourd appears
 * ONCE as a narrow 12-degree slice; free tea and no prize appear once; free shipping (5x),
 * 10% (4x), 15% (2x) and 20% (2x) repeat. Slice widths are cosmetic and do NOT change the
 * odds: the SERVER rolls against outcomes[].weight, and for a gourd/tea win picks one
 * product uniformly from the CURRENTLY IN-STOCK products of pools[pool] (see HANDOFF.md).
 */
import config from "./prizes.json";

export type Lang = "lv" | "en";
export type PrizeType = "discount" | "claim" | "none";
export type PoolName = "gourds" | "teas";
export type OutcomeId = "gourd" | "tea" | "off20" | "off15" | "off10" | "shipping" | "none";

export interface Outcome {
  id: OutcomeId;
  type: PrizeType;
  weight: number;
  odds: string;
  grand?: boolean;
  /** claim outcomes: which product pool the free product is drawn from */
  pool?: PoolName;
  /** discount outcomes: prefix of the unique single-use code, e.g. "YT10" → "YT10-7K4M9P" */
  codePrefix?: string;
  freeShipping?: boolean;
  label: Record<Lang, string>;
  /** two short lines drawn on the wheel slice */
  short: Record<Lang, [string, string] | string[]>;
}

export interface PoolProduct {
  id: string;
  slug: string;
  name: string;
  category: string | null;
  priceEur: string;
  weight: string | null;
  stock: string;
  /** inventory quantity from /api/products (-1 = untracked / unlimited) */
  quantity?: number;
  /** absolute https URL on yerbatea.lv (safe to embed in emails) */
  image: string;
  localImage: string;
  url: string;
}

export interface WheelSlice {
  id: OutcomeId;
  /** slice width in degrees */
  angle: number;
}

export interface SliceGeometry extends WheelSlice {
  a0: number;
  a1: number;
  mid: number;
}

export interface WheelConfig {
  totalWeight: number;
  spinsPerEmail: number;
  codeValidDays: number;
  codeAlphabet: string;
  outcomes: Outcome[];
  /** visual slices: outcome id + width in degrees (sum 360) */
  slices: WheelSlice[];
  slicesNote?: string;
  stockRule?: Record<string, string>;
  poolsSource: string;
  pools: Record<PoolName, PoolProduct[]>;
  excluded: { slug: string; name: string; category: string | null; reason: string }[];
}

export const WHEEL_CONFIG = config as unknown as WheelConfig;
export const OUTCOMES: Outcome[] = WHEEL_CONFIG.outcomes;
export const SLICES: WheelSlice[] = WHEEL_CONFIG.slices;

/** Start / end / middle angle of every visual slice (degrees, 0 = top, clockwise). */
export function sliceGeometry(slices: WheelSlice[] = SLICES): SliceGeometry[] {
  let acc = 0;
  return slices.map((sl) => {
    const g = { ...sl, a0: acc, a1: acc + sl.angle, mid: acc + sl.angle / 2 };
    acc += sl.angle;
    return g;
  });
}
export const POOLS = WHEEL_CONFIG.pools;
export const TOTAL_WEIGHT = OUTCOMES.reduce((s, o) => s + o.weight, 0);

/** Steps the winner must reply with (claim prizes: free gourd AND free tea). */
export const CLAIM_STEPS: Record<Lang, string[]> = {
  lv: ["Vārds, uzvārds", "Tālruņa numurs", "Pakomāta adrese"],
  en: ["Your full name", "Phone number", "Parcel locker (Pakomāts) address"],
};

export function outcomeById(id: string): Outcome | undefined {
  return OUTCOMES.find((o) => o.id === id);
}

export function chanceOf(o: Outcome): number {
  return TOTAL_WEIGHT > 0 ? o.weight / TOTAL_WEIGHT : 0;
}

/** Crypto-strong float in [0, 1). Works in Node 19+ and the browser (globalThis.crypto). */
export function cryptoRandom(): number {
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return buf[0] / 4294967296;
}

/**
 * Weighted random pick of an outcome. SERVER ONLY in production.
 * Uses crypto randomness by default.
 */
export function pickOutcome(outcomes: Outcome[] = OUTCOMES, random: () => number = cryptoRandom): Outcome {
  const total = outcomes.reduce((s, o) => s + Math.max(0, o.weight), 0);
  let r = random() * total;
  for (const o of outcomes) {
    r -= Math.max(0, o.weight);
    if (r < 0) return o;
  }
  return outcomes[outcomes.length - 1];
}

/** One product, uniformly at random, from the gourd or tea pool. SERVER ONLY. */
export function pickProduct(pool: PoolName, random: () => number = cryptoRandom): PoolProduct {
  const list = POOLS[pool];
  return list[Math.min(list.length - 1, Math.floor(random() * list.length))];
}

/**
 * Unique single-use code: PREFIX-XXXXXX, uppercase letters + digits, without the
 * confusing characters 0/O/1/I (alphabet of 32 → 32^6 ≈ 1.07 billion combinations).
 * SERVER ONLY: retry if the code already exists (DiscountCode.code is UNIQUE).
 */
export function generateUniqueCode(prefix: string, length = 6): string {
  const alphabet = WHEEL_CONFIG.codeAlphabet || "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const buf = new Uint32Array(length);
  globalThis.crypto.getRandomValues(buf);
  let out = "";
  // rejection sampling avoids modulo bias
  const limit = Math.floor(4294967296 / alphabet.length) * alphabet.length;
  for (let i = 0; i < length; i++) {
    let v = buf[i];
    while (v >= limit) {
      const extra = new Uint32Array(1);
      globalThis.crypto.getRandomValues(extra);
      v = extra[0];
    }
    out += alphabet[v % alphabet.length];
  }
  return prefix + "-" + out;
}

/**
 * Index of a visual slice showing this outcome (random among repeats, e.g. the
 * three "Bezmaksas piegāde" slices). Cosmetic only.
 */
export function sliceIndexOf(outcomeId: string, random: () => number = Math.random): number {
  const idx = SLICES.map((s, i) => (s.id === outcomeId ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) return 0;
  return idx[Math.floor(random() * idx.length)];
}
