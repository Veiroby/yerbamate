"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Ga4PurchaseTracker } from "@/app/components/ga4-events";

function SuccessBody() {
  const params = useSearchParams();
  const orderNumber = params.get("orderNumber");
  const provider = params.get("provider");
  const sessionId = params.get("session_id");
  const trackMaksekeskus = provider === "maksekeskus" && Boolean(orderNumber);
  const trackStripe = Boolean(sessionId) && provider !== "maksekeskus";

  return (
    <div className="tg-center" style={{ display: "grid", gap: "0.9rem", justifyItems: "center" }}>
      {trackMaksekeskus || trackStripe ? (
        <Ga4PurchaseTracker
          orderNumber={orderNumber}
          stripeSessionId={trackStripe ? sessionId : null}
          purchaseToken={trackMaksekeskus ? params.get("pt") : null}
          transactionId={trackMaksekeskus ? params.get("tx") : null}
        />
      ) : null}
      <p className="tg-brand" style={{ fontSize: "1.1rem", margin: 0 }}>
        YerbaTea
      </p>
      <h1 className="tg-title">Thank you</h1>
      <p className="tg-sub" style={{ maxWidth: "18rem" }}>
        {orderNumber ? (
          <>
            Order <strong>{orderNumber}</strong> is confirmed
            {provider === "maksekeskus"
              ? " (bank payment)."
              : provider
                ? "."
                : " — if you paid by card, Stripe will finalize shortly."}
          </>
        ) : (
          "Your payment was submitted. You can close this window and return to Telegram."
        )}
      </p>
      <Link href="/tg" className="tg-btn" style={{ maxWidth: "14rem" }}>
        Back to catalog
      </Link>
    </div>
  );
}

export default function TgSuccessPage() {
  return (
    <Suspense fallback={<p className="tg-center tg-muted">Loading…</p>}>
      <SuccessBody />
    </Suspense>
  );
}
