export const LOCAL_PICKUP_METHOD_ID = "local-pickup";

export type LocalPickupDetails = {
  enabled: boolean;
  name: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  price: number;
  instructions: string;
};

/** Current shop pickup. Admins can replace this from Shipping settings. */
export const DEFAULT_LOCAL_PICKUP: LocalPickupDetails = {
  enabled: true,
  name: "Local pick-up",
  address: "Stabu iela 53",
  city: "Rīga",
  postalCode: "LV-1011",
  country: "LV",
  price: 0,
  instructions: "",
};

export function formatLocalPickupAddress(
  pickup: Pick<LocalPickupDetails, "address" | "city" | "postalCode" | "country">,
): string {
  const cityLine = [pickup.city, pickup.postalCode]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ");
  return [pickup.address, cityLine, pickup.country]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");
}

export function storedLocalPickupAddress(
  customerName: string,
  pickup: LocalPickupDetails,
  locale: "lv" | "en",
): {
  name: string;
  line1: string;
  line2?: string;
  city: string;
  postalCode: string;
  country: string;
} | null {
  if (!pickup.enabled || !pickup.address.trim()) return null;
  const label = locale === "lv" ? "Saņemšana uz vietas" : "Local pick-up";
  const instructions = pickup.instructions.trim();
  return {
    name: customerName,
    line1: `${label} — ${pickup.address.trim()}`,
    line2: instructions || undefined,
    city: pickup.city.trim(),
    postalCode: pickup.postalCode.trim(),
    country: (pickup.country.trim() || DEFAULT_LOCAL_PICKUP.country).toUpperCase(),
  };
}
