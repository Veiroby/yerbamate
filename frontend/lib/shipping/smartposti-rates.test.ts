import { describe, expect, it } from "vitest";
import {
  quoteSmartPostiShipping,
  splitParcels,
  SMARTPOSTI_EXPRESS_COUNTRY_CODES,
} from "./smartposti-rates";
import { SMARTPOSTI_DEFAULT_FUEL_SURCHARGE } from "./smartposti-constants";

const fuel = SMARTPOSTI_DEFAULT_FUEL_SURCHARGE;

function gross(
  country: string,
  weightKg: number,
  service: "postalParcel" | "homeParcel" | "expressBusinessDay",
) {
  const quote = quoteSmartPostiShipping({
    countryCode: country,
    weightKg,
    service,
    fuelSurcharge: fuel,
  });
  expect(quote.ok).toBe(true);
  if (!quote.ok) throw new Error("expected quote");
  return quote;
}

describe("SmartPosti rate calculator", () => {
  it("matches spec examples with 22.78% fuel and 21% VAT", () => {
    expect(gross("LV", 1, "postalParcel").grossEur).toBe(2.18);
    expect(gross("EE", 2, "postalParcel").grossEur).toBe(3.81);
    expect(gross("LV", 1, "homeParcel").grossEur).toBe(4.46);
    expect(gross("FI", 0.5, "postalParcel").grossEur).toBe(8.17);
    expect(gross("DE", 1, "expressBusinessDay").grossEur).toBe(12.55);
    expect(gross("PL", 2, "expressBusinessDay").grossEur).toBe(12.11);
  });

  it("does not apply fuel surcharge to Postal Parcel", () => {
    const quote = gross("LV", 1, "postalParcel");
    expect(quote.fuelApplied).toBe(false);
    expect(quote.netEur).toBeCloseTo(1.8, 5);
  });

  it("applies fuel surcharge to Home Parcel and Express Business Day", () => {
    expect(gross("LV", 1, "homeParcel").fuelApplied).toBe(true);
    expect(gross("DE", 1, "expressBusinessDay").fuelApplied).toBe(true);
  });

  it("uses the 0.1 kg minimum chargeable weight", () => {
    const quote = gross("LV", 0, "postalParcel");
    expect(quote.chargeableKg).toBe(0.1);
    expect(quote.billableKg).toBe(1);
    expect(quote.grossEur).toBe(2.18);
  });

  it("splits shipments over 25 kg into equal parcels", () => {
    const split = splitParcels(26);
    expect(split.parcels).toBe(2);
    expect(split.perParcelKg).toBe(13);

    const quote = gross("LV", 26, "postalParcel");
    expect(quote.parcels).toBe(2);
    expect(quote.billableKg).toBe(13);
    // (1.80) * 2 * 1.21 = 4.356 → 4.36
    expect(quote.grossEur).toBe(4.36);
  });

  it("covers all Express Business Day countries from the offer and excludes CY/MT", () => {
    expect(SMARTPOSTI_EXPRESS_COUNTRY_CODES).toHaveLength(24);
    expect(SMARTPOSTI_EXPRESS_COUNTRY_CODES).not.toContain("CY");
    expect(SMARTPOSTI_EXPRESS_COUNTRY_CODES).not.toContain("MT");
    expect(SMARTPOSTI_EXPRESS_COUNTRY_CODES).not.toContain("LV");
    for (const cc of SMARTPOSTI_EXPRESS_COUNTRY_CODES) {
      const quote = quoteSmartPostiShipping({
        countryCode: cc,
        weightKg: 1,
        service: "expressBusinessDay",
        fuelSurcharge: fuel,
      });
      expect(quote.ok).toBe(true);
    }
  });

  it("rejects unsupported country/service pairs", () => {
    expect(
      quoteSmartPostiShipping({
        countryCode: "CY",
        weightKg: 1,
        service: "expressBusinessDay",
      }).ok,
    ).toBe(false);
    expect(
      quoteSmartPostiShipping({
        countryCode: "DE",
        weightKg: 1,
        service: "postalParcel",
      }).ok,
    ).toBe(false);
  });
});
