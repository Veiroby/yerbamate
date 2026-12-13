export type EmailLocale = "en" | "lv";

export function resolveEmailLocale(value: string | null | undefined): EmailLocale {
  return value === "lv" ? "lv" : "en";
}

type EmailCopy = {
  htmlLang: EmailLocale;
  visitShop: string;
  allProducts: string;
  copyright: string;
  subscribed: string;
  confirmation: {
    subject: (orderNumber: string) => string;
    preview: (orderNumber: string) => string;
    title: string;
    orderLabel: string;
    body: string;
    cta: string;
  };
  table: {
    product: string;
    qty: string;
    price: string;
    total: string;
    subtotal: string;
    shipping: string;
    tax: string;
    itemFallback: string;
  };
  wire: {
    heading: string;
    bank: string;
    reference: string;
    amount: string;
  };
};

const en: EmailCopy = {
  htmlLang: "en",
  visitShop: "Visit the shop",
  allProducts: "All products",
  copyright: "All rights reserved.",
  subscribed: "You received this because you subscribed to YerbaTea updates.",
  confirmation: {
    subject: (orderNumber) => `Order ${orderNumber} confirmed`,
    preview: (orderNumber) => `Order ${orderNumber} confirmed — thank you`,
    title: "Thanks for your order",
    orderLabel: "Order",
    body: "We have received your payment. Your invoice is attached to this message.",
    cta: "View store",
  },
  table: {
    product: "Product",
    qty: "Qty",
    price: "Price",
    total: "Total",
    subtotal: "Subtotal",
    shipping: "Shipping",
    tax: "Tax",
    itemFallback: "Item",
  },
  wire: {
    heading: "Payment details",
    bank: "Bank",
    reference: "Reference",
    amount: "Amount",
  },
};

const lv: EmailCopy = {
  htmlLang: "lv",
  visitShop: "Uz veikalu",
  allProducts: "Visas preces",
  copyright: "Visas tiesības aizsargātas.",
  subscribed: "Tu saņēmi šo e-pastu, jo esi pierakstījies YerbaTea jaunumiem.",
  confirmation: {
    subject: (orderNumber) => `Pasūtījums ${orderNumber} apstiprināts`,
    preview: (orderNumber) => `Pasūtījums ${orderNumber} apstiprināts — paldies`,
    title: "Paldies par pasūtījumu",
    orderLabel: "Pasūtījums",
    body: "Maksājums saņemts. Rēķins ir pievienots šim e-pastam.",
    cta: "Uz veikalu",
  },
  table: {
    product: "Prece",
    qty: "Daudz.",
    price: "Cena",
    total: "Kopā",
    subtotal: "Starpsumma",
    shipping: "Piegāde",
    tax: "Nodoklis",
    itemFallback: "Prece",
  },
  wire: {
    heading: "Maksājuma rekvizīti",
    bank: "Banka",
    reference: "Maksājuma mērķis",
    amount: "Summa",
  },
};

export function getEmailCopy(locale: EmailLocale | string | undefined): EmailCopy {
  return resolveEmailLocale(typeof locale === "string" ? locale : undefined) === "lv" ? lv : en;
}

export function localeFromShippingAddress(shippingAddress: unknown): EmailLocale | undefined {
  if (!shippingAddress || typeof shippingAddress !== "object" || Array.isArray(shippingAddress)) {
    return undefined;
  }
  const value = (shippingAddress as Record<string, unknown>).locale;
  return typeof value === "string" ? resolveEmailLocale(value) : undefined;
}
