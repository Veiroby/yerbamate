-- Locale for customer emails, carrier tracking, and cart-reminder opt-out.

ALTER TABLE "Cart" ADD COLUMN "locale" TEXT NOT NULL DEFAULT 'lv';

ALTER TABLE "Order" ADD COLUMN "locale" TEXT NOT NULL DEFAULT 'lv';
ALTER TABLE "Order" ADD COLUMN "carrier" TEXT;
ALTER TABLE "Order" ADD COLUMN "trackingNumber" TEXT;
ALTER TABLE "Order" ADD COLUMN "trackingUrl" TEXT;

CREATE TABLE "EmailPreference" (
    "email" TEXT NOT NULL,
    "cartRemindersOptOut" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EmailPreference_pkey" PRIMARY KEY ("email")
);

-- Existing paid and shipped orders must not look "unsent" after deploy.
-- New orders created after this migration still have null timestamps and can be emailed.
UPDATE "Order"
SET "confirmationEmailSentAt" = "updatedAt"
WHERE "confirmationEmailSentAt" IS NULL
  AND "status" IN ('PAID', 'PROCESSING', 'SHIPPED');

UPDATE "Order"
SET "shippedEmailSentAt" = "updatedAt"
WHERE "shippedEmailSentAt" IS NULL
  AND "status" = 'SHIPPED';

-- Only rewrite the stock abandoned-cart schedule. Custom admin values stay put.
UPDATE "AbandonedCartSettings"
SET
  "autoSendEnabled" = true,
  "timeoutMinutes" = 120,
  "firstDelayHours" = 2,
  "secondDelayHours" = 24,
  "thirdDelayHours" = 0,
  "cooldownHours" = 22
WHERE "id" = 'default'
  AND "timeoutMinutes" = 1440
  AND "firstDelayHours" = 24
  AND "secondDelayHours" = 72
  AND "thirdDelayHours" = 168;
