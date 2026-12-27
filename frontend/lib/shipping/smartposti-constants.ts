/** Client-safe SmartPosti constants (no Node.js APIs). */

export const SMARTPOSTI_POSTAL_METHOD_ID = "smartposti-postal-parcel";
export const SMARTPOSTI_HOME_METHOD_ID = "smartposti-home-parcel";
export const SMARTPOSTI_EXPRESS_METHOD_ID = "smartposti-express-business-day";

export const SMARTPOSTI_METHOD_IDS = [
  SMARTPOSTI_POSTAL_METHOD_ID,
  SMARTPOSTI_HOME_METHOD_ID,
  SMARTPOSTI_EXPRESS_METHOD_ID,
] as const;

export type SmartPostiMethodId = (typeof SMARTPOSTI_METHOD_IDS)[number];

export const SMARTPOSTI_BALTIC_FI_COUNTRIES = ["LV", "EE", "LT", "FI"] as const;

export const SMARTPOSTI_DEFAULT_UNIT_KG = 0.5;
export const SMARTPOSTI_MIN_CHARGEABLE_KG = 0.1;
export const SMARTPOSTI_MAX_PARCEL_KG = 25;
export const SMARTPOSTI_DEFAULT_FUEL_SURCHARGE = 0.2278;
export const SMARTPOSTI_VAT_RATE = 0.21;

export function isSmartPostiMethodId(id: string | null | undefined): id is SmartPostiMethodId {
  return (
    id === SMARTPOSTI_POSTAL_METHOD_ID ||
    id === SMARTPOSTI_HOME_METHOD_ID ||
    id === SMARTPOSTI_EXPRESS_METHOD_ID
  );
}

export function isSmartPostiPostalMethodId(id: string | null | undefined): boolean {
  return id === SMARTPOSTI_POSTAL_METHOD_ID;
}

export function isSmartPostiLockerCountry(country: string): boolean {
  const code = country.toUpperCase();
  return (SMARTPOSTI_BALTIC_FI_COUNTRIES as readonly string[]).includes(code);
}
