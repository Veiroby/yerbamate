import { afterAll, describe, expect, it } from "vitest";

const enabled = process.env.WHEEL_INTEGRATION === "1";

describe.skipIf(!enabled)("wheel spin against postgres", () => {
  const ids = {
    yerba: "wheel-test-yerba",
    gourdCat: "wheel-test-gourd-cat",
    gourd: "wheel-test-gourd",
    tea: "wheel-test-tea",
    soldOut: "wheel-test-soldout",
    accessory: "wheel-test-accessory",
    drink: "wheel-test-drink",
    kilo: "wheel-test-kilo",
    preorder: "wheel-test-preorder",
  };

  afterAll(async () => {
    const { prisma } = await import("@/lib/db");
    await prisma.wheelSpin.deleteMany({ where: { email: { contains: "@wheel.test" } } });
    await prisma.product.deleteMany({ where: { id: { in: Object.values(ids) } } });
    await prisma.category.deleteMany({ where: { id: { in: [ids.yerba, ids.gourdCat, "wheel-test-acc", "wheel-test-drinks"] } } });
    await prisma.$disconnect();
  });

  it("awards live stock, falls back, and redeems a code once", async () => {
    const { prisma } = await import("@/lib/db");
    const { performWheelSpin } = await import("@/lib/wheel/spin-service");
    const { claimDiscountCode } = await import("@/lib/discount-redemption");

    await prisma.category.createMany({
      data: [
        { id: ids.yerba, name: "Yerba Mate", slug: "yerba-mate-wheel-test" },
        { id: ids.gourdCat, name: "Mate Gourds", slug: "mate-gourds-wheel-test" },
        { id: "wheel-test-acc", name: "Accessories", slug: "accessories-wheel-test" },
        { id: "wheel-test-drinks", name: "Drinks", slug: "drinks-wheel-test" },
      ],
      skipDuplicates: true,
    });

    async function product(input: {
      id: string;
      slug: string;
      name: string;
      categoryId: string;
      quantity: number;
      isPreorder?: boolean;
      weight?: string;
    }) {
      await prisma.product.create({
        data: {
          id: input.id,
          slug: input.slug,
          name: input.name,
          price: 10,
          categoryId: input.categoryId,
          weight: input.weight,
          isPreorder: input.isPreorder ?? false,
          images: { create: [{ url: "/uploads/wheel-test.png", position: 0 }] },
          variants: {
            create: {
              sku: `${input.slug}-sku`,
              inventoryItems: { create: { sku: `${input.slug}-sku`, quantity: input.quantity } },
            },
          },
        },
      });
    }

    await product({
      id: ids.gourd,
      slug: "wheel-test-imperial-gourd",
      name: "Black Imperial Perito Yerba Mate Gourd",
      categoryId: ids.gourdCat,
      quantity: 1,
    });
    await product({
      id: ids.tea,
      slug: "wheel-test-canarias",
      name: "Canarias Traditional 500g",
      categoryId: ids.yerba,
      quantity: 8,
      weight: "500g",
    });
    await product({
      id: ids.soldOut,
      slug: "wheel-test-playadito",
      name: "Playadito 500g",
      categoryId: ids.yerba,
      quantity: 0,
      weight: "500g",
    });
    await product({
      id: ids.accessory,
      slug: "wheel-test-bombilla",
      name: "Bombilla 15cm",
      categoryId: "wheel-test-acc",
      quantity: 5,
    });
    await product({
      id: ids.drink,
      slug: "wheel-test-club-mate",
      name: "Club-Mate 0.5 L",
      categoryId: "wheel-test-drinks",
      quantity: 20,
    });
    await product({
      id: ids.kilo,
      slug: "rosamonte-traditional-1000g",
      name: "Rosamonte Traditional 1kg",
      categoryId: ids.yerba,
      quantity: 9,
      weight: "1000g",
    });
    await product({
      id: ids.preorder,
      slug: "wheel-test-preorder-gourd",
      name: "Preorder Gourd",
      categoryId: ids.gourdCat,
      quantity: 4,
      isPreorder: true,
    });

    const gourdWin = await performWheelSpin({
      request: { name: "Anna", email: "anna@wheel.test", rulesAccepted: true, locale: "lv" },
      ipHash: "hash",
      random: () => 0,
    });
    expect(gourdWin.httpStatus).toBe(200);
    if (gourdWin.body.status !== "ok") throw new Error("expected a win");
    expect(gourdWin.body.prizeId).toBe("gourd");
    expect(gourdWin.body.product?.id).toBe(ids.gourd);
    expect(gourdWin.body.sliceIndex).toBe(15);
    expect(gourdWin.body.claimSteps).toEqual(["Vārds, uzvārds", "Tālruņa numurs", "Pakomāta adrese"]);
    expect(gourdWin.body.emailSent).toBe(false);

    const again = await performWheelSpin({
      request: { name: "Anna", email: "Anna@wheel.test", rulesAccepted: true, locale: "lv" },
      ipHash: "hash",
      random: () => 0,
    });
    expect(again.body.status).toBe("already_spun");
    expect(JSON.stringify(again.body)).not.toContain("discountCode");

    await prisma.inventoryItem.updateMany({
      where: { sku: "wheel-test-imperial-gourd-sku" },
      data: { quantity: 0 },
    });
    const teaWin = await performWheelSpin({
      request: { name: "Beata", email: "beata@wheel.test", rulesAccepted: true, locale: "en" },
      ipHash: "hash",
      random: () => 0,
    });
    if (teaWin.body.status !== "ok") throw new Error("expected tea fallback");
    expect(teaWin.body.prizeId).toBe("tea");
    expect(teaWin.body.product?.name).toBe("Canarias Traditional 500g");
    expect(teaWin.body.product?.id).not.toBe(ids.soldOut);

    await prisma.inventoryItem.updateMany({
      where: { sku: "wheel-test-canarias-sku" },
      data: { quantity: 0 },
    });
    const percentWin = await performWheelSpin({
      request: { name: "Cora", email: "cora@wheel.test", rulesAccepted: true, locale: "lv" },
      ipHash: "hash",
      random: () => 0,
    });
    if (percentWin.body.status !== "ok") throw new Error("expected 20% fallback");
    expect(percentWin.body.prizeId).toBe("off20");
    expect(percentWin.body.discountCode).toMatch(/^YT20-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);

    const saved = await prisma.discountCode.findUnique({ where: { code: percentWin.body.discountCode! } });
    expect(saved?.singleUse).toBe(true);
    expect(saved?.boundEmail).toBe("cora@wheel.test");
    expect(Number(saved?.value)).toBe(20);

    const first = await prisma.$transaction((tx) =>
      claimDiscountCode(tx, { id: saved!.id, singleUse: true, maxUses: 1 }, "order-wheel-1"),
    );
    const second = await prisma.$transaction((tx) =>
      claimDiscountCode(tx, { id: saved!.id, singleUse: true, maxUses: 1 }, "order-wheel-2"),
    );
    expect(first).toBe(true);
    expect(second).toBe(false);
  });
});
