-- AlterTable
ALTER TABLE "ShippingSettings"
ADD COLUMN "localPickupEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "localPickupName" TEXT NOT NULL DEFAULT 'Local pick-up',
ADD COLUMN "localPickupAddress" TEXT NOT NULL DEFAULT 'Stabu iela 53',
ADD COLUMN "localPickupCity" TEXT NOT NULL DEFAULT 'Rīga',
ADD COLUMN "localPickupPostalCode" TEXT NOT NULL DEFAULT 'LV-1011',
ADD COLUMN "localPickupCountry" TEXT NOT NULL DEFAULT 'LV',
ADD COLUMN "localPickupPrice" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN "localPickupInstructions" TEXT;
