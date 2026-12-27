import { NextResponse } from "next/server";
import { isSmartPostiLockerCountry } from "@/lib/shipping/smartposti-constants";
import { getSmartPostiPickupPoints } from "@/lib/shipping/smartposti-pickup";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const country = (url.searchParams.get("country") ?? "").toUpperCase();
  const query = url.searchParams.get("query");

  if (!country) {
    return NextResponse.json({ error: "Country parameter required" }, { status: 400 });
  }

  if (!isSmartPostiLockerCountry(country)) {
    return NextResponse.json(
      {
        pickupPoints: [],
        error: "SmartPosti parcel lockers are available in LV, EE, LT, and FI",
      },
      { status: 400 },
    );
  }

  const result = await getSmartPostiPickupPoints(country, query);
  return NextResponse.json({
    pickupPoints: result.pickupPoints,
    source: result.source,
    error: result.error ?? null,
  });
}
