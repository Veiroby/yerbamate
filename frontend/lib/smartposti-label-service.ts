import { prisma } from "@/lib/db";
import { writeAuditLog } from "@/lib/admin-audit";
import {
  createSmartPostiShipment,
  fetchSmartPostiLabel,
  smartPostiProductCodeForMethod,
} from "@/lib/smartposti";
import { isSmartPostiMethodId } from "@/lib/shipping/smartposti-constants";
import { resolveSmartPostiShipmentPickupPointId } from "@/lib/shipping/smartposti-pickup";

type ShippingAddress = {
  name?: string;
  line1?: string;
  city?: string;
  postalCode?: string;
  country?: string;
  shippingMethodId?: string;
  smartpostiPickupPointId?: string;
  smartpostiWeightKg?: number;
  smartpostiParcelCount?: number;
};

export type SmartPostiLabelResult =
  | {
      ok: true;
      message: string;
      shipmentId: string | null;
      trackingNumber: string | null;
      labelPdf: string | null;
    }
  | { ok: false; error: string; status: number };

export async function getOrCreateSmartPostiLabelForOrder(
  orderId: string,
  actorId: string | null,
): Promise<SmartPostiLabelResult> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
  });
  if (!order) return { ok: false, error: "Order not found", status: 404 };

  if (order.smartpostiTrackingNumber) {
    let labelPdf = order.smartpostiLabelPdf;
    if (!labelPdf && order.smartpostiShipmentId) {
      try {
        labelPdf = await fetchSmartPostiLabel(
          order.smartpostiShipmentId,
          order.smartpostiTrackingNumber,
        );
        if (labelPdf) {
          await prisma.order.update({
            where: { id: orderId },
            data: { smartpostiLabelPdf: labelPdf, smartpostiLabelCreatedAt: new Date() },
          });
        }
      } catch (error) {
        console.error("[smartposti] existing label fetch failed", error);
      }
    }
    return {
      ok: true,
      message: "Existing SmartPosti label",
      shipmentId: order.smartpostiShipmentId,
      trackingNumber: order.smartpostiTrackingNumber,
      labelPdf,
    };
  }

  const address = (order.shippingAddress ?? {}) as ShippingAddress;
  if (!isSmartPostiMethodId(address.shippingMethodId)) {
    return { ok: false, error: "This order is not a SmartPosti shipment", status: 400 };
  }

  let pickupPointId = address.smartpostiPickupPointId?.trim() || "";
  if (pickupPointId) {
    const resolved = await resolveSmartPostiShipmentPickupPointId(
      address.country ?? "LV",
      pickupPointId,
    );
    if (!resolved) {
      return {
        ok: false,
        error: "SmartPosti pickup point could not be matched to a Posti pupCode",
        status: 502,
      };
    }
    pickupPointId = resolved;
  }

  const created = await createSmartPostiShipment({
    orderNumber: order.orderNumber,
    productCode: smartPostiProductCodeForMethod(address.shippingMethodId),
    weightKg: address.smartpostiWeightKg ?? 0.5,
    parcels: address.smartpostiParcelCount ?? 1,
    pickupPointId: pickupPointId || undefined,
    recipient: {
      name: address.name ?? "Customer",
      address: address.line1 ?? "",
      postalCode: address.postalCode ?? "",
      city: address.city ?? "",
      country: address.country ?? "LV",
      phone: order.phone,
      email: order.email,
    },
    contents: `YerbaTea ${order.orderNumber}`,
  });

  if (!created.ok) {
    return { ok: false, error: created.error, status: 502 };
  }

  await prisma.order.update({
    where: { id: orderId },
    data: {
      smartpostiShipmentId: created.shipmentId,
      smartpostiTrackingNumber: created.trackingNumber,
      smartpostiLabelPdf: created.labelPdf,
      smartpostiLabelCreatedAt: new Date(),
      carrier: "smartposti",
      trackingNumber: created.trackingNumber,
    },
  });

  if (actorId) {
    await writeAuditLog(actorId, "order.smartposti_label", "Order", orderId, {
      trackingNumber: created.trackingNumber,
    });
  }

  return {
    ok: true,
    message: "SmartPosti label created",
    shipmentId: created.shipmentId,
    trackingNumber: created.trackingNumber,
    labelPdf: created.labelPdf,
  };
}
