import { describe, expect, it } from "vitest";
import { serializeAdminDiscount } from "./admin-discount";

describe("serializeAdminDiscount", () => {
  it("turns prisma decimals into numbers and labels wheel and newsletter codes", () => {
    const wheel = serializeAdminDiscount({
      id: "1",
      code: "YT10-ABCDEF",
      type: "PERCENTAGE",
      value: { toString: () => "10.00" },
      minOrderValue: null,
      maxUses: 1,
      usedCount: 0,
      active: true,
      expiresAt: new Date("2026-12-31T00:00:00.000Z"),
      createdAt: new Date("2026-12-18T00:00:00.000Z"),
      freeShipping: false,
      singleUse: true,
      usedAt: null,
      boundEmail: "anna@example.lv",
      wheelSpinId: "spin-1",
    });
    expect(wheel.value).toBe(10);
    expect(wheel.source).toBe("wheel");
    expect(wheel.boundEmail).toBe("anna@example.lv");
    expect(JSON.parse(JSON.stringify(wheel)).value).toBe(10);

    const newsletter = serializeAdminDiscount({
      id: "2",
      code: "NEWS-ABCDEF",
      type: "PERCENTAGE",
      value: 10,
      minOrderValue: null,
      maxUses: 1,
      usedCount: 0,
      active: true,
      expiresAt: new Date("2026-12-31T00:00:00.000Z"),
      createdAt: new Date("2026-12-18T00:00:00.000Z"),
      freeShipping: false,
      singleUse: true,
      usedAt: null,
      boundEmail: "anna@example.lv",
      wheelSpinId: null,
    });
    expect(newsletter.source).toBe("newsletter");
  });
});
