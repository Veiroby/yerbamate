-- AlterTable
ALTER TABLE "ShippingSettings"
ADD COLUMN "localPickupEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "localPickupName" TEXT NOT NULL DEFAULT 'Local pickup',
ADD COLUMN "localPickupAddress" TEXT NOT NULL DEFAULT 'Ieriķu iela 66-112',
ADD COLUMN "localPickupCity" TEXT NOT NULL DEFAULT 'Rīga',
ADD COLUMN "localPickupPostalCode" TEXT NOT NULL DEFAULT 'LV-1084',
ADD COLUMN "localPickupCountry" TEXT NOT NULL DEFAULT 'LV',
ADD COLUMN "localPickupPrice" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN "localPickupInstructions" TEXT;
