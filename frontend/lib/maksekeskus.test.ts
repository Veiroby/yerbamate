import { createHash } from "crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/maksekeskus-order", () => ({
  completeMaksekeskusOrderFromReturn: vi.fn(),
}));

import { buildCreateTransactionBody, validatePaymentReturnMac } from "./maksekeskus";
import { parseMaksekeskusReturnRequest } from "./maksekeskus-return";
import {
  MAKSEKESKUS_RECONCILE_DEFAULT_HOURS,
  MAKSEKESKUS_RECONCILE_MAX_HOURS,
  maksekeskusReconcileWhere,
  resolveMaksekeskusReconcileHours,
} from "./maksekeskus-reconcile";

const RETURN_JSON =
  '{"amount":"90.95","currency":"EUR","merchant_data":"internalid321","message_time":"2024-11-13T12:03:48+0000","message_type":"payment_return","reference":"123abc","status":"COMPLETED","transaction":"f291af44-8d3c-4dc8-b4a9-31592023aae3"}';

function macFor(json: string, secret: string): string {
  return createHash("sha512").update(json + secret).digest("hex").toUpperCase();
}

describe("buildCreateTransactionBody", () => {
  it("nests callback URLs under transaction.transaction_url and drops plain strings", () => {
    const body = buildCreateTransactionBody({
      amount: 90.9,
      currency: "EUR",
      ip: "203.0.113.8",
      return_url: "https://yerbatea.lv/api/checkout/maksekeskus/return?orderNumber=1",
      cancel_url: "https://yerbatea.lv/cart",
      notification_url: "https://yerbatea.lv/api/checkout/maksekeskus/notify",
      reference: "1",
      merchant_data: "order_1",
      customer: { country: "LV", locale: "lv" },
    });

    expect(body.transaction).toMatchObject({
      amount: "90.90",
      currency: "EUR",
      reference: "1",
      merchant_data: "order_1",
      customer: { ip: "203.0.113.8", country: "LV", locale: "lv" },
      transaction_url: {
        return_url: {
          url: "https://yerbatea.lv/api/checkout/maksekeskus/return?orderNumber=1",
          method: "GET",
        },
        cancel_url: { url: "https://yerbatea.lv/cart", method: "GET" },
        notification_url: {
          url: "https://yerbatea.lv/api/checkout/maksekeskus/notify",
          method: "POST",
        },
      },
    });
    expect(body.customer).toEqual({ ip: "203.0.113.8", country: "LV", locale: "lv" });
    expect(body.transaction).not.toHaveProperty("return_url");
    expect(body.transaction).not.toHaveProperty("cancel_url");
    expect(body.transaction).not.toHaveProperty("notification_url");
    expect(JSON.stringify(body)).not.toContain('"return_url":"https');
  });
});

describe("validatePaymentReturnMac", () => {
  it("matches UPPERCASE SHA-512 of the raw json concatenated with the secret", async () => {
    process.env.MAKSEKESKUS_SECRET_KEY = "shop-secret";
    const mac = macFor(RETURN_JSON, "shop-secret");
    await expect(validatePaymentReturnMac(RETURN_JSON, mac)).resolves.toBe(true);
    await expect(validatePaymentReturnMac(RETURN_JSON, mac.toLowerCase())).resolves.toBe(true);
    await expect(validatePaymentReturnMac(RETURN_JSON, `${mac}00`.slice(2))).resolves.toBe(false);
    await expect(
      validatePaymentReturnMac(RETURN_JSON.replace("+0000", " 0000"), mac),
    ).resolves.toBe(false);
  });
});

describe("parseMaksekeskusReturnRequest", () => {
  it("reads the GET return query without turning + into a space", async () => {
    const mac = "E4812E5D0EE8FE6A";
    const url = new URL("https://yerbatea.lv/api/checkout/maksekeskus/return");
    // encodeURI leaves "+" intact. URLSearchParams would decode that as a space
    // and the MAC over the timestamp would no longer match.
    url.search = `orderNumber=123abc&locale=lv&json=${encodeURI(RETURN_JSON)}&mac=${mac}`;
    expect(url.searchParams.get("json")).toContain(" 0000");
    expect(url.searchParams.get("json")).not.toContain("+0000");

    const parsed = await parseMaksekeskusReturnRequest(new Request(url, { method: "GET" }));
    expect(parsed).toEqual({ jsonString: RETURN_JSON, mac });
  });

  it("reads a percent-encoded GET return the way the Makecommerce example sends it", async () => {
    const mac = "E4812E5D0EE8FE6A";
    const url = new URL(
      `https://yerbatea.lv/api/checkout/maksekeskus/return?json=${encodeURIComponent(RETURN_JSON)}&mac=${mac}`,
    );
    const parsed = await parseMaksekeskusReturnRequest(new Request(url, { method: "GET" }));
    expect(parsed?.jsonString).toBe(RETURN_JSON);
  });

  it("reads a POST notification body of json and mac", async () => {
    const mac = "ABC123";
    const body = new URLSearchParams({ json: RETURN_JSON, mac });
    const request = new Request("https://yerbatea.lv/api/checkout/maksekeskus/notify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
    });

    await expect(parseMaksekeskusReturnRequest(request)).resolves.toEqual({
      jsonString: RETURN_JSON,
      mac,
    });
  });
});

describe("maksekeskus reconcile window", () => {
  it("defaults to 48 hours and never exceeds 7 days", () => {
    expect(resolveMaksekeskusReconcileHours(null)).toBe(MAKSEKESKUS_RECONCILE_DEFAULT_HOURS);
    expect(resolveMaksekeskusReconcileHours("")).toBe(48);
    expect(resolveMaksekeskusReconcileHours("24")).toBe(24);
    expect(resolveMaksekeskusReconcileHours("168")).toBe(MAKSEKESKUS_RECONCILE_MAX_HOURS);
    expect(resolveMaksekeskusReconcileHours("1000")).toBe(168);
    expect(resolveMaksekeskusReconcileHours("0")).toBe(48);
    expect(resolveMaksekeskusReconcileHours("-5")).toBe(48);
    expect(resolveMaksekeskusReconcileHours("nope")).toBe(48);
  });

  it("selects only recent REQUIRES_PAYMENT Maksekeskus orders", () => {
    const cutoff = new Date("2026-12-11T07:00:00.000Z");
    expect(maksekeskusReconcileWhere(cutoff)).toEqual({
      status: "REQUIRES_PAYMENT",
      paymentMethod: "MAKSEKESKUS",
      createdAt: { gte: cutoff },
      maksekeskusTransactionId: { not: null },
    });
  });
});
