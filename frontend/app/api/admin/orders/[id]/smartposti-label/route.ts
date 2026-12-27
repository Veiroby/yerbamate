import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { adminApiGuard } from "@/lib/admin-api-guard";
import { getOrCreateSmartPostiLabelForOrder } from "@/lib/smartposti-label-service";

type RouteParams = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: RouteParams) {
  const g = await adminApiGuard(false);
  if (!g.ok) return g.response;

  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    select: {
      smartpostiShipmentId: true,
      smartpostiTrackingNumber: true,
      smartpostiLabelPdf: true,
      smartpostiLabelCreatedAt: true,
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json({
    hasLabel: !!order.smartpostiLabelPdf,
    shipmentId: order.smartpostiShipmentId,
    trackingNumber: order.smartpostiTrackingNumber,
    labelPdf: order.smartpostiLabelPdf,
    createdAt: order.smartpostiLabelCreatedAt,
  });
}

export async function POST(_request: Request, { params }: RouteParams) {
  const g = await adminApiGuard(true);
  if (!g.ok) return g.response;

  const { id } = await params;
  const result = await getOrCreateSmartPostiLabelForOrder(id, g.user.id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    success: true,
    message: result.message,
    shipmentId: result.shipmentId,
    trackingNumber: result.trackingNumber,
    labelPdf: result.labelPdf,
  });
}
