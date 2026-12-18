import "server-only";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/db";
import { addContactToResend } from "@/lib/email";
import {
  CLAIM_STEPS,
  cryptoRandom,
  generateUniqueCode,
  pickOutcome,
  type Lang,
  type Outcome,
  type PoolProduct,
} from "@/components/spin-to-win/prizes";
import { WHEEL_BIND_CODE_TO_EMAIL, WHEEL_CODE_VALID_DAYS } from "@/lib/wheel/config";
import { absoluteAssetUrl } from "@/lib/wheel/render-prize-email";
import { sendWheelPrizeEmail } from "@/lib/wheel/send-prize-email";
import {
  alreadySpunPayload,
  landingSliceIndex,
  percentOffForOutcome,
  resolveOutcome,
  toApiPrizeType,
} from "@/lib/wheel/outcome";
import { loadInStockPools } from "@/lib/wheel/pools";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type SpinRequest = {
  name?: unknown;
  email?: unknown;
  rulesAccepted?: unknown;
  marketingConsent?: unknown;
  locale?: unknown;
  companyWebsite?: unknown;
};

export type SpinResult =
  | { httpStatus: 400; body: { status: "error"; error: "validation" } }
  | { httpStatus: 200; body: ReturnType<typeof alreadySpunPayload> }
  | {
      httpStatus: 200;
      body: {
        status: "ok";
        prizeId: string;
        prizeType: "discount" | "claim" | "none";
        prizeLabel: string;
        sliceIndex: number;
        discountCode: string | null;
        expiresAt: string | null;
        product: { id: string; name: string; image: string } | null;
        claimSteps: string[] | null;
        emailSent: boolean;
      };
    };

function normaliseEmail(value: string): string {
  return value.trim().toLowerCase();
}

function uniqueTargets(error: unknown): string[] {
  if (!error || typeof error !== "object" || !("code" in error)) return [];
  if ((error as { code?: string }).code !== "P2002") return [];
  const target = (error as { meta?: { target?: unknown } }).meta?.target;
  if (Array.isArray(target)) return target.map(String);
  if (typeof target === "string") return [target];
  return ["unknown"];
}

export function hashWheelIp(ip: string): string {
  const salt = process.env.WHEEL_IP_SALT || process.env.ENCRYPTION_KEY || "yerbatea-wheel-v1";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

function pickProduct(pool: PoolProduct[], random: () => number): PoolProduct {
  const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
  return pool[index];
}

async function loadAlready(email: string) {
  return prisma.wheelSpin.findUnique({
    where: { email },
    select: { prizeId: true, prizeType: true, prizeLabel: true },
  });
}

export async function performWheelSpin(input: {
  request: SpinRequest;
  ipHash: string | null;
  random?: () => number;
}): Promise<SpinResult> {
  const body = input.request;
  if (typeof body.companyWebsite === "string" && body.companyWebsite.trim()) {
    return { httpStatus: 400, body: { status: "error", error: "validation" } };
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? normaliseEmail(body.email) : "";
  const rulesAccepted = body.rulesAccepted === true;
  const marketingConsent = body.marketingConsent === true;
  const locale: Lang = body.locale === "en" ? "en" : "lv";

  if (name.length < 2 || name.length > 80 || !EMAIL_RE.test(email) || !rulesAccepted) {
    return { httpStatus: 400, body: { status: "error", error: "validation" } };
  }

  const existing = await loadAlready(email);
  if (existing) {
    return { httpStatus: 200, body: alreadySpunPayload(existing) };
  }

  const random = input.random ?? cryptoRandom;
  const pools = await loadInStockPools(locale);
  const rolled = pickOutcome(undefined, random);
  const outcome = resolveOutcome(rolled, {
    gourds: pools.gourds.length,
    teas: pools.teas.length,
  });

  const saved = await insertSpin({
    email,
    name,
    locale,
    outcome,
    pools,
    marketingConsent,
    ipHash: input.ipHash,
    random,
  });

  if (saved.already) {
    const again = await loadAlready(email);
    if (!again) return { httpStatus: 400, body: { status: "error", error: "validation" } };
    return { httpStatus: 200, body: alreadySpunPayload(again) };
  }

  if (marketingConsent) {
    try {
      await prisma.newsletterSubscriber.upsert({
        where: { email },
        create: { email },
        update: {},
      });
      const [firstName, ...rest] = name.split(/\s+/);
      void addContactToResend({
        email,
        firstName,
        lastName: rest.join(" ") || undefined,
      });
    } catch (error) {
      console.error("[wheel] marketing opt-in failed", error);
    }
  }

  let emailSent = false;
  if (outcome.type !== "none") {
    const sent = await sendWheelPrizeEmail({
      to: email,
      name,
      outcome,
      locale,
      discountCode: saved.discountCode,
      expiresAt: saved.expiresAt,
      product: saved.product,
    });
    emailSent = sent.ok;
    if (sent.ok) {
      await prisma.wheelSpin.update({
        where: { id: saved.id },
        data: { emailSentAt: new Date() },
      });
    } else if (sent.error) {
      console.error("[wheel] prize email failed", sent.error);
    }
  }

  const prizeType = toApiPrizeType(outcome.type);
  return {
    httpStatus: 200,
    body: {
      status: "ok",
      prizeId: outcome.id,
      prizeType,
      prizeLabel: outcome.label[locale],
      sliceIndex: saved.sliceIndex,
      discountCode: saved.discountCode,
      expiresAt: saved.expiresAt ? saved.expiresAt.toISOString() : null,
      product: saved.product
        ? {
            id: saved.product.id,
            name: saved.product.name,
            image: absoluteAssetUrl(saved.product.image),
          }
        : null,
      claimSteps: prizeType === "claim" ? CLAIM_STEPS[locale] : null,
      emailSent,
    },
  };
}

async function insertSpin(input: {
  email: string;
  name: string;
  locale: Lang;
  outcome: Outcome;
  pools: { gourds: PoolProduct[]; teas: PoolProduct[] };
  marketingConsent: boolean;
  ipHash: string | null;
  random: () => number;
}): Promise<
  | { already: true }
  | {
      already: false;
      id: string;
      discountCode: string | null;
      expiresAt: Date | null;
      sliceIndex: number;
      product: { id: string; name: string; image: string | null } | null;
    }
> {
  const { outcome, locale, random } = input;
  const sliceIndex = landingSliceIndex(outcome.id, random);
  const claimPool = outcome.type === "claim" && outcome.pool ? input.pools[outcome.pool] : [];
  if (outcome.type === "claim" && claimPool.length === 0) {
    throw new Error(`Wheel claim pool "${outcome.pool ?? ""}" is empty`);
  }
  const product = claimPool.length > 0 ? pickProduct(claimPool, random) : null;
  const expiresAt =
    outcome.type === "discount" ? new Date(Date.now() + WHEEL_CODE_VALID_DAYS * 24 * 60 * 60 * 1000) : null;
  const percent = percentOffForOutcome(outcome);

  for (let attempt = 0; attempt < 5; attempt++) {
    const code =
      outcome.type === "discount" && outcome.codePrefix ? generateUniqueCode(outcome.codePrefix) : null;
    try {
      const spin = await prisma.wheelSpin.create({
        data: {
          email: input.email,
          name: input.name,
          locale,
          prizeId: outcome.id,
          prizeType: outcome.type === "claim" ? "CLAIM" : outcome.type === "discount" ? "DISCOUNT" : "NONE",
          prizeLabel: outcome.label[locale],
          productId: product?.id,
          productName: product?.name,
          rulesAcceptedAt: new Date(),
          marketingConsent: input.marketingConsent,
          ipHash: input.ipHash,
          discountCode:
            outcome.type === "discount" && code
              ? {
                  create: {
                    code,
                    type: outcome.freeShipping ? "FIXED_AMOUNT" : "PERCENTAGE",
                    value: outcome.freeShipping ? 0 : (percent ?? 0),
                    maxUses: 1,
                    active: true,
                    expiresAt,
                    freeShipping: Boolean(outcome.freeShipping),
                    singleUse: true,
                    boundEmail: WHEEL_BIND_CODE_TO_EMAIL ? input.email : null,
                  },
                }
              : undefined,
        },
        select: { id: true },
      });
      return {
        already: false,
        id: spin.id,
        discountCode: code,
        expiresAt,
        sliceIndex,
        product: product ? { id: product.id, name: product.name, image: product.image || null } : null,
      };
    } catch (error) {
      const targets = uniqueTargets(error);
      if (targets.length === 0) throw error;
      const blob = targets.join(" ").toLowerCase();
      if (blob.includes("email")) return { already: true };
      if (blob.includes("code")) continue;
      const raced = await loadAlready(input.email);
      if (raced) return { already: true };
      continue;
    }
  }
  throw new Error("Could not allocate a unique wheel code");
}
