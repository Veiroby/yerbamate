import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAvailableShippingMethods } from "./service";
import { getShippingSettings } from "./settings";

vi.mock("@/lib/db", () => {
  return {
    prisma: {
      shippingZone: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: "zone-us",
            name: "United States",
            countries: ["US"],
          },
        ]),
      },
      shippingMethod: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: "standard",
            name: "Standard",
            rateConfig: { amount: 7 },
            estimatedDays: 5,
            active: true,
            zoneId: "zone-us",
            type: "FLAT",
          },
        ]),
      },
    },
  };
});

vi.mock("./settings", () => ({
  getShippingSettings: vi.fn(),
}));

const disabledPickup = {
  freeShippingThreshold: null,
  freeShippingCurrency: "EUR",
  dpdPriceByCountry: { LV: 4.99, EE: 4.99, LT: 4.99 },
  localPickup: {
    enabled: false,
    name: "Local pickup",
    address: "",
    city: "",
    postalCode: "",
    country: "LV",
    price: 0,
    instructions: "",
  },
};

beforeEach(() => {
  vi.mocked(getShippingSettings).mockResolvedValue(disabledPickup);
});

describe("shipping service", () => {
  it("returns configured methods for matching zone", async () => {
    const methods = await getAvailableShippingMethods(
      { country: "US" },
      { id: "cart1" },
    );

    expect(methods).toHaveLength(1);
    expect(methods[0]).toMatchObject({
      id: "standard",
      name: "Standard",
      amount: 7,
    });
  });

  it("falls back to default flat rate when no zone matches", async () => {
    const methods = await getAvailableShippingMethods(
      { country: "GB" },
      { id: "cart1" },
    );

    expect(methods.length).toBeGreaterThanOrEqual(1);
    expect(methods[0].amount).toBeGreaterThan(0);
  });

  it("adds the saved local pickup address when pickup is enabled", async () => {
    vi.mocked(getShippingSettings).mockResolvedValue({
      ...disabledPickup,
      localPickup: {
        enabled: true,
        name: "Shop pickup",
        address: "Brivibas iela 10",
        city: "Riga",
        postalCode: "LV-1010",
        country: "LV",
        price: 0,
        instructions: "Ask at the counter",
      },
    });

    const methods = await getAvailableShippingMethods(
      { country: "LV" },
      { id: "cart1" },
    );

    const pickup = methods.find((method) => method.id === "local-pickup");
    expect(pickup).toMatchObject({
      name: "Shop pickup",
      amount: 0,
      pickupAddress: "Brivibas iela 10, Riga LV-1010, LV",
      instructions: "Ask at the counter",
    });
  });
});

