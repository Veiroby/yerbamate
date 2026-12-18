import {
  outcomeById,
  sliceIndexOf,
  SLICES,
  type Outcome,
  type OutcomeId,
} from "@/components/spin-to-win/prizes";
import { WHEEL_EMPTY_POOL_FALLBACK } from "@/lib/wheel/config";

export type PoolCounts = { gourds: number; teas: number };

/**
 * Apply the empty-pool fallback before a product or code is issued.
 * Never returns a claim outcome whose pool is empty.
 */
export function resolveOutcome(rolled: Outcome, pools: PoolCounts): Outcome {
  if (WHEEL_EMPTY_POOL_FALLBACK !== "tea-then-off20") {
    return rolled;
  }
  if (rolled.id === "gourd") {
    if (pools.gourds > 0) return rolled;
    if (pools.teas > 0) return mustOutcome("tea");
    return mustOutcome("off20");
  }
  if (rolled.id === "tea") {
    if (pools.teas > 0) return rolled;
    return mustOutcome("off20");
  }
  return rolled;
}

export function mustOutcome(id: OutcomeId): Outcome {
  const outcome = outcomeById(id);
  if (!outcome) throw new Error(`Missing wheel outcome ${id}`);
  return outcome;
}

/** Stable slice for the already-played state. New spins use sliceIndexOf (random among repeats). */
export function firstSliceIndex(outcomeId: string): number {
  const index = SLICES.findIndex((slice) => slice.id === outcomeId);
  return index < 0 ? 0 : index;
}

export function landingSliceIndex(outcomeId: string, random: () => number = Math.random): number {
  return sliceIndexOf(outcomeId, random);
}

export type ApiPrizeType = "discount" | "claim" | "none";

export function toApiPrizeType(value: string): ApiPrizeType {
  const normalized = value.toLowerCase();
  if (normalized === "discount" || normalized === "claim" || normalized === "none") return normalized;
  return "none";
}

/**
 * Already-played payload. The discount code is intentionally absent so knowing
 * an email address cannot reveal another person's single-use code.
 */
export function alreadySpunPayload(spin: {
  prizeId: string;
  prizeType: string;
  prizeLabel: string;
}): {
  status: "already_spun";
  prizeId: string;
  prizeType: ApiPrizeType;
  prizeLabel: string;
  sliceIndex: number;
  product: null;
} {
  return {
    status: "already_spun",
    prizeId: spin.prizeId,
    prizeType: toApiPrizeType(spin.prizeType),
    prizeLabel: spin.prizeLabel,
    sliceIndex: firstSliceIndex(spin.prizeId),
    product: null,
  };
}

export function percentOffForOutcome(outcome: Outcome): number | null {
  if (outcome.freeShipping) return null;
  const match = /^off(\d+)$/.exec(outcome.id);
  if (!match) return null;
  const percent = Number(match[1]);
  return Number.isFinite(percent) ? percent : null;
}
