"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { OrderStatus } from "@/app/generated/prisma/client";
import { DpdLabelButton } from "./dpd-label-button";
import { SmartPostiLabelButton } from "./smartposti-label-button";
import {
  AdminBadge,
  formatOrderStatus,
  orderStatusTone,
} from "../components/ui/admin-badge";
import {
  deleteOrder,
  sendUnpaidOrderReminder,
  setOrderArchived,
  updateOrderStatus,
} from "./actions";

type ShippingAddress = {
  name?: string;
  line1?: string;
  line2?: string;
  city?: string;
  postalCode?: string;
  country?: string;
  dpdPickupPointId?: string;
  dpdPickupPointName?: string;
  shippingMethodId?: string;
  shippingMethodName?: string;
  smartpostiPickupPointId?: string;
  smartpostiPickupPointName?: string;
  smartpostiService?: string;
  smartpostiWeightKg?: number;
  smartpostiParcelCount?: number;
};

export type AdminSerializedOrder = {
  id: string;
  orderNumber: string;
  email: string;
  userId: string | null;
  accountEmail: string | null;
  accountName: string | null;
  phone: string | null;
  companyAddress: string | null;
  vatNumber: string | null;
  billingAddress: unknown | null;
  sessionId: string | null;
  stripePaymentIntentId: string | null;
  maksekeskusTransactionId: string | null;
  status: OrderStatus;
  archived: boolean;
  createdAt: string;
  customerType: string;
  paymentMethod: string;
  companyName: string | null;
  discountCode: string | null;
  subtotal: number;
  discountAmount: number | null;
  shippingCost: number;
  tax: number;
  total: number;
  currency: string;
  shippingAddress: ShippingAddress | null;
  dpdLabelPdf: boolean;
  dpdTrackingNumber: string | null;
  dpdShipmentId: string | null;
  smartpostiLabelPdf: boolean;
  smartpostiTrackingNumber: string | null;
  smartpostiShipmentId: string | null;
  items: { id: string; productName: string; quantity: number; total: number; isPreorder?: boolean }[];
};

const NEW_ORDER_DAYS = 7;

function formatBillingSnapshot(addr: unknown): string | null {
  if (addr == null) return null;
  if (typeof addr !== "object" || Array.isArray(addr)) {
    return JSON.stringify(addr, null, 2);
  }
  const o = addr as Record<string, unknown>;
  const keys = ["name", "line1", "line2", "city", "postalCode", "country"];
  const lines: string[] = [];
  for (const k of keys) {
    const v = o[k];
    if (typeof v === "string" && v.trim()) lines.push(v);
  }
  if (lines.length > 0) return lines.join("\n");
  if (Object.keys(o).length === 0) return null;
  return JSON.stringify(o, null, 2);
}

function requestOrdersReload() {
  window.dispatchEvent(new Event("admin-orders-reload"));
}

function formatOrderMoney(currency: string, total: number) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "EUR",
    }).format(total);
  } catch {
    return `${currency || "EUR"} ${Number(total).toFixed(2)}`;
  }
}

function isNewOrder(createdAtIso: string, archived: boolean) {
  if (archived) return false;
  const ms = NEW_ORDER_DAYS * 24 * 60 * 60 * 1000;
  return Date.now() - new Date(createdAtIso).getTime() < ms;
}

export function AdminOrdersList({ orders }: { orders: AdminSerializedOrder[] }) {
  const router = useRouter();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const toggle = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  if (orders.length === 0) {
    return <p className="text-sm text-zinc-500">No orders in this view.</p>;
  }

  return (
    <div className="space-y-2 text-sm">
      {orders.map((order) => {
        const shippingAddress = order.shippingAddress;
        const isDpdOrder = !!shippingAddress?.dpdPickupPointId;
        const isSmartPostiOrder =
          !!shippingAddress?.smartpostiPickupPointId ||
          (shippingAddress?.shippingMethodId ?? "").startsWith("smartposti-");
        const billingText = formatBillingSnapshot(order.billingAddress);
        const isNew = isNewOrder(order.createdAt, order.archived);
        const expanded = expandedId === order.id;
        const itemCount = order.items.reduce((a, i) => a + i.quantity, 0);

        return (
          <div
            key={order.id}
            className={`admin-card overflow-hidden transition-shadow ${
              isNew ? "ring-2 ring-[var(--admin-accent)] ring-offset-1" : ""
            }`}
          >
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={`order-details-${order.id}`}
              id={`order-summary-${order.id}`}
              onClick={() => toggle(order.id)}
              className="admin-table-row flex w-full items-center gap-2 px-3 py-2.5 text-left transition sm:gap-4 sm:px-4"
            >
              <span
                className={`shrink-0 transition-transform ${expanded ? "rotate-90" : ""}`}
                aria-hidden
              >
                <svg
                  className="h-4 w-4 text-zinc-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="font-mono text-xs font-semibold text-[var(--admin-text)]">
                    {order.orderNumber}
                  </span>
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="text-xs font-medium text-[var(--admin-accent)] hover:underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Open
                  </Link>
                  {isNew && (
                    <AdminBadge tone="success">New</AdminBadge>
                  )}
                  <AdminBadge tone={orderStatusTone(order.status)} className="sm:hidden">
                    {formatOrderStatus(order.status)}
                  </AdminBadge>
                </div>
                <p className="truncate text-xs text-[var(--admin-text-secondary)]">{order.email}</p>
                {order.phone && (
                  <p className="truncate text-xs text-[var(--admin-text-subdued)]">{order.phone}</p>
                )}
              </div>

              <div className="hidden shrink-0 text-xs text-[var(--admin-text-secondary)] sm:block">
                {new Date(order.createdAt).toLocaleString(undefined, {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>

              <div className="hidden shrink-0 text-xs text-zinc-500 md:block">
                {itemCount} {itemCount === 1 ? "item" : "items"}
              </div>

              <AdminBadge tone={orderStatusTone(order.status)} className="hidden sm:inline-flex">
                {formatOrderStatus(order.status)}
              </AdminBadge>

              <div className="shrink-0 text-right">
                <p className="text-sm font-semibold tabular-nums text-[var(--admin-text)]">
                  {formatOrderMoney(order.currency, order.total)}
                </p>
                <p className="text-[10px] text-zinc-400 sm:hidden">Tap for details</p>
              </div>
            </button>

            {expanded && (
              <div
                id={`order-details-${order.id}`}
                role="region"
                aria-labelledby={`order-summary-${order.id}`}
                className="border-t border-zinc-100 bg-zinc-50/50 p-3 sm:p-4"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <form
                    action={async (fd) => {
                      await updateOrderStatus(order.id, fd);
                      requestOrdersReload();
                        router.refresh();
                    }}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <select
                      name="status"
                      defaultValue={order.status}
                      className="rounded-full border border-zinc-300 bg-white px-3 py-1.5 text-xs"
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="REQUIRES_PAYMENT">REQUIRES_PAYMENT</option>
                      <option value="PAID">PAID</option>
                      <option value="PROCESSING">PROCESSING</option>
                      <option value="SHIPPED">SHIPPED</option>
                      <option value="CANCELLED">CANCELLED</option>
                      <option value="REFUNDED">REFUNDED</option>
                    </select>
                    <button
                      type="submit"
                      disabled={pending}
                      className="rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      Update status
                    </button>
                  </form>

                  {(order.status === "PENDING" || order.status === "REQUIRES_PAYMENT") && (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        startTransition(async () => {
                          await sendUnpaidOrderReminder(order.id);
                          requestOrdersReload();
                        router.refresh();
                        });
                      }}
                      className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                    >
                      Send payment reminder email
                    </button>
                  )}

                  {!order.archived ? (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        startTransition(async () => {
                          await setOrderArchived(order.id, true);
                          requestOrdersReload();
                        router.refresh();
                          setExpandedId(null);
                        });
                      }}
                      className="rounded-full border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
                    >
                      Archive
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        startTransition(async () => {
                          await setOrderArchived(order.id, false);
                          requestOrdersReload();
                        router.refresh();
                        });
                      }}
                      className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                    >
                      Unarchive
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => {
                      if (
                        !confirm(
                          `Delete order ${order.orderNumber} permanently? This cannot be undone.`,
                        )
                      ) {
                        return;
                      }
                      startTransition(async () => {
                        await deleteOrder(order.id);
                        requestOrdersReload();
                        router.refresh();
                        setExpandedId(null);
                      });
                    }}
                    className="rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>

                <p className="mb-3 text-xs text-zinc-500 sm:hidden">
                  {new Date(order.createdAt).toLocaleString()}
                </p>

                {/* Customer */}
                <div className="mb-3 rounded-lg bg-white p-3 text-xs shadow-sm ring-1 ring-zinc-100">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                    Customer
                  </p>
                  {shippingAddress?.name && (
                    <p className="text-zinc-800">
                      <span className="text-zinc-500">Name: </span>
                      {shippingAddress.name}
                    </p>
                  )}
                  <p className="text-zinc-800">
                    <span className="text-zinc-500">Email: </span>
                    {order.email}
                  </p>
                  <p className="text-zinc-800">
                    <span className="text-zinc-500">Phone: </span>
                    {order.phone ?? "—"}
                  </p>
                  <p className="text-zinc-800">
                    <span className="text-zinc-500">Type: </span>
                    {order.customerType === "BUSINESS" ? "Business" : "Individual"}
                  </p>
                  {order.customerType === "BUSINESS" && (
                    <>
                      {order.companyName && (
                        <p className="text-zinc-800">
                          <span className="text-zinc-500">Company: </span>
                          {order.companyName}
                        </p>
                      )}
                      {order.vatNumber && (
                        <p className="text-zinc-800">
                          <span className="text-zinc-500">VAT: </span>
                          <span className="font-mono">{order.vatNumber}</span>
                        </p>
                      )}
                      {order.companyAddress && (
                        <p className="mt-1 whitespace-pre-wrap text-zinc-700">
                          <span className="text-zinc-500">Company address: </span>
                          {order.companyAddress}
                        </p>
                      )}
                    </>
                  )}
                  {(order.userId || order.accountEmail) && (
                    <div className="mt-2 border-t border-zinc-100 pt-2 text-zinc-600">
                      <p className="text-[11px] font-medium text-zinc-500">Account</p>
                      {order.userId && (
                        <p>
                          <span className="text-zinc-500">User ID: </span>
                          <span className="font-mono text-[11px]">{order.userId}</span>
                        </p>
                      )}
                      {order.accountEmail && (
                        <p>
                          <span className="text-zinc-500">Account email: </span>
                          {order.accountEmail}
                        </p>
                      )}
                      {order.accountName && (
                        <p>
                          <span className="text-zinc-500">Account name: </span>
                          {order.accountName}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {billingText && (
                  <div className="mb-3 rounded-lg bg-white p-3 text-xs shadow-sm ring-1 ring-zinc-100">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                      Billing address
                    </p>
                    <p className="whitespace-pre-wrap text-zinc-700">{billingText}</p>
                  </div>
                )}

                {/* Shipping */}
                {shippingAddress && (
                  <div className="mb-3 rounded-lg bg-white p-3 text-xs shadow-sm ring-1 ring-zinc-100">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="font-medium text-zinc-700">
                          {isDpdOrder
                            ? "📦 DPD Pickup"
                            : isSmartPostiOrder
                              ? "📦 SmartPosti"
                              : "🚚 Delivery"}
                        </p>
                        {isSmartPostiOrder && (
                          <>
                            <p className="text-zinc-600">
                              {shippingAddress.shippingMethodName ?? shippingAddress.smartpostiService}
                            </p>
                            <p className="text-zinc-500">
                              {shippingAddress.country}
                              {shippingAddress.smartpostiWeightKg != null
                                ? ` · ${shippingAddress.smartpostiWeightKg} kg`
                                : ""}
                              {shippingAddress.smartpostiParcelCount != null
                                ? ` · ${shippingAddress.smartpostiParcelCount} parcel(s)`
                                : ""}
                            </p>
                            {shippingAddress.smartpostiPickupPointName ? (
                              <>
                                <p className="mt-1 text-zinc-600">
                                  {shippingAddress.smartpostiPickupPointName}
                                </p>
                                <p className="text-zinc-500">
                                  ID: {shippingAddress.smartpostiPickupPointId}
                                </p>
                              </>
                            ) : null}
                          </>
                        )}
                        {isDpdOrder && (
                          <>
                            <p className="text-zinc-600">
                              <span className="text-zinc-500">Recipient: </span>
                              {shippingAddress.name ?? "—"}
                            </p>
                            <p className="text-zinc-600">
                              <span className="text-zinc-500">Contact: </span>
                              {order.phone ?? "—"}
                            </p>
                            <p className="mt-1 text-zinc-600">
                              {shippingAddress.dpdPickupPointName}
                            </p>
                            <p className="text-zinc-500">
                              ID: {shippingAddress.dpdPickupPointId}
                            </p>
                          </>
                        )}
                        {!isDpdOrder && !isSmartPostiOrder && (
                          <>
                            <p className="text-zinc-600">{shippingAddress.name}</p>
                            <p className="text-zinc-500">
                              {shippingAddress.line1}
                              {shippingAddress.line2 && `, ${shippingAddress.line2}`}
                            </p>
                            <p className="text-zinc-500">
                              {shippingAddress.city}, {shippingAddress.postalCode},{" "}
                              {shippingAddress.country}
                            </p>
                          </>
                        )}
                      </div>
                      {isDpdOrder && (
                        <DpdLabelButton
                          orderId={order.id}
                          orderNumber={order.orderNumber}
                          hasLabel={order.dpdLabelPdf}
                          trackingNumber={order.dpdTrackingNumber}
                          shipmentId={order.dpdShipmentId}
                        />
                      )}
                      {isSmartPostiOrder && (
                        <SmartPostiLabelButton
                          orderId={order.id}
                          orderNumber={order.orderNumber}
                          hasLabel={order.smartpostiLabelPdf}
                          trackingNumber={order.smartpostiTrackingNumber}
                        />
                      )}
                    </div>
                    {order.dpdTrackingNumber && (
                      <p className="mt-2 text-zinc-500">
                        Tracking:{" "}
                        <span className="font-mono">{order.dpdTrackingNumber}</span>
                      </p>
                    )}
                  </div>
                )}

                {/* Items */}
                <div className="space-y-1 rounded-lg bg-white p-3 text-xs shadow-sm ring-1 ring-zinc-100">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                    Line items
                  </p>
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 border-b border-zinc-50 py-1 last:border-0"
                    >
                      <span>
                        {item.productName} × {item.quantity}
                        {item.isPreorder ? (
                          <span className="ml-1 rounded bg-orange-100 px-1 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-orange-800">
                            Pre-order
                          </span>
                        ) : null}
                      </span>
                      <span className="tabular-nums">
                        {item.total.toFixed(2)} {order.currency}
                      </span>
                    </div>
                  ))}
                </div>

                {order.discountCode && (
                  <div className="mt-3 flex items-center justify-between text-xs text-emerald-700">
                    <span>Discount ({order.discountCode})</span>
                    <span>
                      -{(order.discountAmount ?? 0).toFixed(2)} {order.currency}
                    </span>
                  </div>
                )}

                <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
                  <span>Shipping</span>
                  <span>
                    {order.shippingCost.toFixed(2)} {order.currency}
                  </span>
                </div>

                <div className="mt-1 flex items-center justify-between border-t border-zinc-200 pt-2 text-sm font-semibold">
                  <span>Total</span>
                  <span>
                    {order.total.toFixed(2)} {order.currency}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`rounded-full px-2 py-0.5 ${
                      order.paymentMethod === "WIRE_TRANSFER"
                        ? "bg-amber-100 text-amber-700"
                        : order.paymentMethod === "MAKSEKESKUS"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {order.paymentMethod === "WIRE_TRANSFER"
                      ? "Wire Transfer"
                      : order.paymentMethod === "MAKSEKESKUS"
                        ? "Maksekeskus"
                        : "Stripe"}
                  </span>
                  {order.customerType === "BUSINESS" && (
                    <span className="rounded-full bg-purple-100 px-2 py-0.5 text-purple-700">
                      Business
                    </span>
                  )}
                </div>
                {(order.stripePaymentIntentId ||
                  order.maksekeskusTransactionId ||
                  order.sessionId) && (
                  <div className="mt-2 space-y-1 text-[11px] text-zinc-500">
                    {order.stripePaymentIntentId && (
                      <p>
                        Stripe payment intent:{" "}
                        <span className="font-mono text-zinc-700">
                          {order.stripePaymentIntentId}
                        </span>
                      </p>
                    )}
                    {order.maksekeskusTransactionId && (
                      <p>
                        Maksekeskus transaction:{" "}
                        <span className="font-mono text-zinc-700">
                          {order.maksekeskusTransactionId}
                        </span>
                      </p>
                    )}
                    {order.sessionId && (
                      <p>
                        Cart session:{" "}
                        <span className="font-mono text-zinc-700">
                          {order.sessionId}
                        </span>
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}

      {orders.length === 0 && (
        <p className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50/50 py-10 text-center text-sm text-zinc-500">
          No orders in this view.
        </p>
      )}
    </div>
  );
}
