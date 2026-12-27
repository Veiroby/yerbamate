-- AlterTable
ALTER TABLE "Order"
ADD COLUMN "smartpostiShipmentId" TEXT,
ADD COLUMN "smartpostiTrackingNumber" TEXT,
ADD COLUMN "smartpostiLabelPdf" TEXT,
ADD COLUMN "smartpostiLabelCreatedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "ShippingSettings"
ADD COLUMN "smartpostiFuelSurcharge" DECIMAL(6,4);
