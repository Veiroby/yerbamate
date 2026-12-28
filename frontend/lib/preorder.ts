import "server-only";

import { prisma } from "@/lib/db";
import type { Locale } from "@/lib/locale";
import {
  DEFAULT_PREORDER_ENDS_AT,
  DEFAULT_SHIPPING_ESTIMATE,
  PREORDER_SHIPS_HINT,
  PREORDER_SHIPPING_NOTICE,
  formatPreorderEndsOn,
  preorderDescriptionLead,
  preorderSurfaceVisible,
  publishedPreorderPrice,
  withPreorderStorefrontCopy,
  type PreorderCardModel,
  type PreorderCopy,
} from "@/lib/preorder-pricing";

export type { PreorderCardModel, PreorderCopy };

type Translator = (key: string) => string;

export function preorderCopy(
  t: Translator,
  locale: Locale,
  endsAtMs: number,
  shippingEstimate: string,
): PreorderCopy {
  const defaultEnds = Date.parse(DEFAULT_PREORDER_ENDS_AT);
  return {
    eyebrow: t("preorder.eyebrow"),
    title: t("preorder.title"),
    titleEm: t("preorder.titleEm"),
    edition: t("preorder.edition"),
    titleLine1: t("preorder.titleLine1"),
    titleLine2: t("preorder.titleLine2"),
    colKicker: t("preorder.colKicker"),
    colTitle: t("preorder.colTitle"),
    productsWord: t("preorder.productsWord"),
    scrollCue: t("preorder.scrollCue"),
    footLeft: t("preorder.footLeft"),
    cdNote: t("preorder.cdNote"),
    paidNow: t("preorder.paidNow"),
    howKicker: t("preorder.howKicker"),
    copy: t("preorder.copy"),
    endsIn: t("preorder.endsIn"),
    ended: t("preorder.ended"),
    endsOn: endsAtMs === defaultEnds ? t("preorder.endsOn") : formatPreorderEndsOn(endsAtMs, locale),
    days: t("preorder.days"),
    hours: t("preorder.hours"),
    minutes: t("preorder.minutes"),
    seconds: t("preorder.seconds"),
    seeAll: t("preorder.seeAll"),
    gourd: t("preorder.gourd"),
    bombilla: t("preorder.bombilla"),
    priceSoon: t("preorder.priceSoon"),
    perPiece: t("preorder.perPiece"),
    cta: t("preorder.cta"),
    ctaClosed: t("preorder.ctaClosed"),
    prev: t("preorder.prev"),
    next: t("preorder.next"),
    carousel: t("preorder.carousel"),
    heroEyebrow: t("preorder.heroEyebrow"),
    heroTitle: t("preorder.heroTitle"),
    heroEm: t("preorder.heroEm"),
    heroLead: t("preorder.heroLead"),
    all: t("preorder.all"),
    gourds: t("preorder.gourds"),
    bombillas: t("preorder.bombillas"),
    items: t("preorder.items"),
    howTitle: t("preorder.howTitle"),
    filterLabel: t("preorder.filterLabel"),
    badge: t("preorder.badge"),
    shipsHint: t("preorder.shipsHint") || PREORDER_SHIPS_HINT[locale],
    shippingNotice: shippingEstimate.trim() || PREORDER_SHIPPING_NOTICE[locale],
    steps: [
      { title: t("preorder.step1Title"), text: t("preorder.step1Text") },
      { title: t("preorder.step2Title"), text: t("preorder.step2Text") },
      { title: t("preorder.step3Title"), text: shippingEstimate.trim() || t("preorder.step3Text") },
    ],
  };
}

export async function getPreorderCampaign() {
  const row = await prisma.preorderCampaign.findUnique({ where: { id: "default" } });
  if (row) return row;
  return {
    id: "default",
    endsAt: new Date(DEFAULT_PREORDER_ENDS_AT),
    shippingEstimateLv: DEFAULT_SHIPPING_ESTIMATE.lv,
    shippingEstimateEn: DEFAULT_SHIPPING_ESTIMATE.en,
    hideAfterEnd: false,
    updatedAt: new Date(0),
  };
}

export function campaignIsVisible(
  campaign: { endsAt: Date; hideAfterEnd: boolean },
  now = Date.now(),
): boolean {
  return preorderSurfaceVisible(campaign.hideAfterEnd, campaign.endsAt.getTime(), now);
}

export async function listStorefrontPreorderProducts(locale: Locale): Promise<PreorderCardModel[]> {
  const products = await prisma.product.findMany({
    where: { isPreorder: true, active: true, archived: false, isDraft: false },
    orderBy: [{ preorderSort: "asc" }, { preorderCode: "asc" }],
    include: { images: { orderBy: { position: "asc" }, take: 1 } },
  });

  return products.map((product) => {
    const name =
      locale === "en"
        ? product.nameEn || product.nameLv || product.name
        : product.nameLv || product.nameEn || product.name;
    const soldAs = product.soldAs === "piece" ? "piece" : "item";
    const rawDescription =
      locale === "en"
        ? product.descriptionEn || product.descriptionLv || product.description || ""
        : product.descriptionLv || product.descriptionEn || product.description || "";
    const description = preorderDescriptionLead(withPreorderStorefrontCopy(rawDescription, locale, soldAs));
    return {
      id: product.id,
      slug: product.slug,
      type: product.preorderKind === "bombilla" ? "bombilla" : "gourd",
      name,
      description,
      priceEUR: publishedPreorderPrice(product),
      soldAs,
      image: product.images[0]?.url || `/preorder/${product.slug}.jpg`,
    };
  });
}

export function localizedProductName(
  product: { name: string; nameEn?: string | null; nameLv?: string | null },
  locale: Locale,
): string {
  if (locale === "en") return product.nameEn || product.nameLv || product.name;
  return product.nameLv || product.nameEn || product.name;
}
