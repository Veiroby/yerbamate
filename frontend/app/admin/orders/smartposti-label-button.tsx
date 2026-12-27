"use client";

import { useState } from "react";

type Props = {
  orderId: string;
  orderNumber: string;
  hasLabel: boolean;
  trackingNumber?: string | null;
};

export function SmartPostiLabelButton({
  orderId,
  orderNumber,
  hasLabel: initialHasLabel,
  trackingNumber: initialTrackingNumber,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [hasLabel, setHasLabel] = useState(initialHasLabel);
  const [trackingNumber, setTrackingNumber] = useState(initialTrackingNumber);
  const [error, setError] = useState<string | null>(null);

  const openLabel = (labelPdf: string) => {
    const href = labelPdf.startsWith("data:")
      ? labelPdf
      : `data:application/pdf;base64,${labelPdf}`;
    const win = window.open();
    if (win) {
      win.document.write(
        `<iframe src="${href}" style="border:0;width:100%;height:100%" title="SmartPosti label ${orderNumber}"></iframe>`,
      );
    }
  };

  const generateLabel = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/smartposti-label`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to generate SmartPosti label");
        return;
      }
      setHasLabel(!!data.labelPdf);
      setTrackingNumber(data.trackingNumber);
      if (data.labelPdf) openLabel(data.labelPdf);
    } catch {
      setError("Failed to generate SmartPosti label");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={generateLabel}
        disabled={loading}
        className="rounded-full bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
      >
        {loading ? "Working…" : hasLabel ? "Open SmartPosti label" : "Create SmartPosti label"}
      </button>
      {trackingNumber ? (
        <p className="font-mono text-[11px] text-zinc-500">{trackingNumber}</p>
      ) : null}
      {error ? <p className="max-w-[220px] text-right text-[11px] text-red-600">{error}</p> : null}
    </div>
  );
}
