import { describe, expect, it } from "vitest";
import {
  smartPostiNumericPostalCode,
  smartPostiProductCodeForMethod,
} from "./smartposti";
import { smartPostiPupCode } from "./shipping/smartposti-pickup";
import {
  SMARTPOSTI_EXPRESS_METHOD_ID,
  SMARTPOSTI_HOME_METHOD_ID,
  SMARTPOSTI_POSTAL_METHOD_ID,
} from "./shipping/smartposti-constants";

describe("smartPostiProductCodeForMethod", () => {
  it("uses Baltic Postal Parcel for lockers", () => {
    expect(smartPostiProductCodeForMethod(SMARTPOSTI_POSTAL_METHOD_ID)).toBe("2103");
  });

  it("uses Home Parcel for address delivery", () => {
    expect(smartPostiProductCodeForMethod(SMARTPOSTI_HOME_METHOD_ID)).toBe("2104");
  });

  it("uses Express Business Day Baltics for express", () => {
    expect(smartPostiProductCodeForMethod(SMARTPOSTI_EXPRESS_METHOD_ID)).toBe("2317");
  });
});

describe("smartPostiNumericPostalCode", () => {
  it("strips a country prefix", () => {
    expect(smartPostiNumericPostalCode("LV-1011")).toBe("1011");
  });

  it("keeps a numeric code", () => {
    expect(smartPostiNumericPostalCode("1039")).toBe("1039");
  });
});

describe("smartPostiPupCode", () => {
  it("builds the 9-digit Posti pupCode from a Latvian locker", () => {
    expect(smartPostiPupCode("1039", "3202")).toBe("010393202");
  });

  it("keeps a 5-digit postal code", () => {
    expect(smartPostiPupCode("40525", "3201")).toBe("405253201");
  });
});
