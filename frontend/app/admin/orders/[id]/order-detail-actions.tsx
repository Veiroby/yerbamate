"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { OrderStatus } from "@/app/generated/prisma/client";
import { deleteOrder, setOrderArchived, updateOrderStatus } from "../actions";
import { CARRIERS } from "@/lib/tracking-links";

type Props = {
  orderId: string;
  status: OrderStatus;
  archived: boolean;
  carrier?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  dpdTrackingNumber?: string | null;
  shippedEmailSentAt?: Date | null;
};

export function OrderDetailActions({
  orderId,
  status,
  archived,
  carrier,
  trackingNumber,
  trackingUrl,
  dpdTrackingNumber,
  shippedEmailSentAt,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <form
        action={async (fd) => {
          await updateOrderStatus(orderId, fd);
          router.refresh();
        }}
        className="flex flex-wrap items-center gap-2"
      >
        <select
          name="status"
          defaultValue={status}
          className="rounded-full border border-zinc-300 bg-white px-3 py-2 text-xs"
        >
          <option value="PENDING">PENDING</option>
          <option value="REQUIRES_PAYMENT">REQUIRES_PAYMENT</option>
          <option value="PAID">PAID</option>
          <option value="PROCESSING">PROCESSING</option>
          <option value="SHIPPED">SHIPPED</option>
          <option value="CANCELLED">CANCELLED</option>
          <option value="REFUNDED">REFUNDED</option>
        </select>
        <label className="text-xs text-zinc-600">
          Carrier
          <select
            name="carrier"
            defaultValue={carrier ?? (dpdTrackingNumber ? "dpd" : "dpd")}
            className="ml-1 rounded-full border border-zinc-300 bg-white px-2 py-2 text-xs"
          >
            {CARRIERS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <input
          name="trackingNumber"
          defaultValue={trackingNumber ?? dpdTrackingNumber ?? ""}
          placeholder="Tracking number"
          className="w-36 rounded-full border border-zinc-300 px-3 py-2 font-mono text-xs"
        />
        <input
          name="trackingUrl"
          defaultValue={trackingUrl ?? ""}
          placeholder="Tracking URL (optional)"
          className="w-48 rounded-full border border-zinc-300 px-3 py-2 text-xs"
        />
        <button
          type="submit"
          name="intent"
          value="update"
          disabled={pending}
          className="rounded-full bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          Update status
        </button>
        <button
          type="submit"
          name="intent"
          value="resend-shipped"
          disabled={pending}
          className="rounded-full border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
        >
          Resend shipped email
        </button>
      </form>
      {shippedEmailSentAt ? (
        <p className="w-full text-[11px] text-zinc-500">
          Shipped email sent {shippedEmailSentAt.toLocaleString()}
        </p>
      ) : null}

      {!archived ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            startTransition(async () => {
              await setOrderArchived(orderId, true);
              router.refresh();
            });
          }}
          className="rounded-full border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
        >
          Archive
        </button>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            startTransition(async () => {
              await setOrderArchived(orderId, false);
              router.refresh();
            });
          }}
          className="rounded-full border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-50"
        >
          Unarchive
        </button>
      )}

      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!confirm("Delete this order permanently?")) return;
          startTransition(async () => {
            await deleteOrder(orderId);
            router.push("/admin/orders");
            router.refresh();
          });
        }}
        className="rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-800 hover:bg-red-100 disabled:opacity-50"
      >
        Delete
      </button>
    </div>
  );
}
