-- Spin-to-win: one spin per email, and single-use codes on the existing DiscountCode table.

CREATE TYPE "WheelPrizeType" AS ENUM ('DISCOUNT', 'CLAIM', 'NONE');

CREATE TABLE "WheelSpin" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "locale" TEXT NOT NULL DEFAULT 'lv',
    "prizeId" TEXT NOT NULL,
    "prizeType" "WheelPrizeType" NOT NULL,
    "prizeLabel" TEXT NOT NULL,
    "productId" TEXT,
    "productName" TEXT,
    "rulesAcceptedAt" TIMESTAMP(3) NOT NULL,
    "marketingConsent" BOOLEAN NOT NULL DEFAULT false,
    "emailSentAt" TIMESTAMP(3),
    "claimFullName" TEXT,
    "claimPhone" TEXT,
    "claimParcelAddr" TEXT,
    "claimedAt" TIMESTAMP(3),
    "ipHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WheelSpin_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "WheelSpin_email_key" ON "WheelSpin"("email");
CREATE INDEX "WheelSpin_prizeId_idx" ON "WheelSpin"("prizeId");
CREATE INDEX "WheelSpin_createdAt_idx" ON "WheelSpin"("createdAt");
CREATE INDEX "WheelSpin_productId_idx" ON "WheelSpin"("productId");

ALTER TABLE "DiscountCode" ADD COLUMN "freeShipping" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "DiscountCode" ADD COLUMN "singleUse" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "DiscountCode" ADD COLUMN "usedAt" TIMESTAMP(3);
ALTER TABLE "DiscountCode" ADD COLUMN "usedOrderId" TEXT;
ALTER TABLE "DiscountCode" ADD COLUMN "boundEmail" TEXT;
ALTER TABLE "DiscountCode" ADD COLUMN "wheelSpinId" TEXT;

CREATE UNIQUE INDEX "DiscountCode_usedOrderId_key" ON "DiscountCode"("usedOrderId");
CREATE UNIQUE INDEX "DiscountCode_wheelSpinId_key" ON "DiscountCode"("wheelSpinId");
CREATE INDEX "DiscountCode_usedAt_idx" ON "DiscountCode"("usedAt");
CREATE INDEX "DiscountCode_boundEmail_idx" ON "DiscountCode"("boundEmail");

ALTER TABLE "WheelSpin" ADD CONSTRAINT "WheelSpin_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DiscountCode" ADD CONSTRAINT "DiscountCode_wheelSpinId_fkey" FOREIGN KEY ("wheelSpinId") REFERENCES "WheelSpin"("id") ON DELETE CASCADE ON UPDATE CASCADE;
