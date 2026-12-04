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

export const DEFAULT_LOCAL_PICKUP: LocalPickupDetails = {
  enabled: true,
  name: "Local pickup",
  address: "Ieriķu iela 66-112",
  city: "Rīga",
  postalCode: "LV-1084",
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

export function localPickupOrderAddress(
  customerName: string,
  pickup: LocalPickupDetails,
): {
  name: string;
  line1: string;
  city: string;
  postalCode: string;
  country: string;
  localPickup: true;
} | null {
  if (!pickup.enabled || !pickup.address.trim()) return null;
  return {
    name: customerName,
    line1: pickup.address.trim(),
    city: pickup.city.trim(),
    postalCode: pickup.postalCode.trim(),
    country: (pickup.country.trim() || "LV").toUpperCase(),
    localPickup: true,
  };
}
