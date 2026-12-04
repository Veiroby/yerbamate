import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import {
  getShippingSettings,
  saveShippingSettings,
} from "@/lib/shipping/settings";
import { DPD_BALTIC_COUNTRIES } from "@/lib/shipping/dpd";

export default async function AdminShippingPage() {
  const [zones, settings] = await Promise.all([
    prisma.shippingZone.findMany({
      include: {
        methods: true,
      },
    }),
    getShippingSettings(),
  ]);

  const countryLabels: Record<string, string> = {
    LV: "Latvia",
    EE: "Estonia",
    LT: "Lithuania",
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold text-zinc-900">
          Shipping settings
        </h2>
        <p className="mb-4 text-xs text-zinc-500">
          Free shipping threshold and DPD parcel machine price per country.
          Leave free shipping empty to disable.
        </p>
        <form
          action={async (formData) => {
            "use server";
            const thresholdRaw = formData.get("freeShippingThreshold")?.toString()?.trim();
            const freeShippingThreshold =
              thresholdRaw !== undefined && thresholdRaw !== ""
                ? Number.parseFloat(thresholdRaw)
                : null;
            const freeShippingCurrency =
              formData.get("freeShippingCurrency")?.toString()?.trim() || "EUR";
            const dpdPriceByCountry: Record<string, number> = {};
            for (const code of DPD_BALTIC_COUNTRIES) {
              const val = formData.get(`dpdPrice_${code}`)?.toString();
              const num = val ? Number.parseFloat(val) : NaN;
              dpdPriceByCountry[code] = Number.isFinite(num) ? num : 4.99;
            }
            const priceRaw = formData.get("localPickupPrice")?.toString()?.trim();
            const localPickupPrice = priceRaw ? Number.parseFloat(priceRaw) : 0;
            await saveShippingSettings({
              freeShippingThreshold: Number.isFinite(freeShippingThreshold)
                ? freeShippingThreshold
                : null,
              freeShippingCurrency,
              dpdPriceByCountry,
              localPickup: {
                enabled: formData.get("localPickupEnabled") === "on",
                name: formData.get("localPickupName")?.toString() ?? "",
                address: formData.get("localPickupAddress")?.toString() ?? "",
                city: formData.get("localPickupCity")?.toString() ?? "",
                postalCode: formData.get("localPickupPostalCode")?.toString() ?? "",
                country: formData.get("localPickupCountry")?.toString() ?? "",
                price: Number.isFinite(localPickupPrice) ? localPickupPrice : 0,
                instructions: formData.get("localPickupInstructions")?.toString() ?? "",
              },
            });
            revalidatePath("/admin/shipping");
          }}
          className="space-y-4"
        >
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
            <label className="flex flex-col gap-1 text-xs text-zinc-600">
              Free shipping over (order value)
              <input
                type="number"
                name="freeShippingThreshold"
                step="0.01"
                min="0"
                placeholder="e.g. 50"
                defaultValue={
                  settings.freeShippingThreshold != null
                    ? String(settings.freeShippingThreshold)
                    : ""
                }
                className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-zinc-600">
              Currency for threshold
              <input
                type="text"
                name="freeShippingCurrency"
                placeholder="EUR"
                defaultValue={settings.freeShippingCurrency}
                className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
              />
            </label>
          </div>
          <div>
            <p className="mb-2 text-xs font-medium text-zinc-700">
              DPD parcel machine price per country
            </p>
            <div className="flex flex-wrap gap-4">
              {DPD_BALTIC_COUNTRIES.map((code) => (
                <label
                  key={code}
                  className="flex flex-col gap-1 text-xs text-zinc-600"
                >
                  {countryLabels[code] ?? code}
                  <input
                    type="number"
                    name={`dpdPrice_${code}`}
                    step="0.01"
                    min="0"
                    defaultValue={settings.dpdPriceByCountry[code] ?? 4.99}
                    className="w-24 rounded-xl border border-zinc-300 px-3 py-2 text-sm"
                  />
                </label>
              ))}
            </div>
          </div>
          <div className="space-y-3 border-t border-zinc-100 pt-4">
            <div>
              <p className="text-xs font-medium text-zinc-700">Local pickup</p>
              <p className="mt-1 text-xs text-zinc-500">
                Customers who choose local pickup collect the order at this
                address. Saving here updates checkout immediately.
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm text-zinc-800">
              <input
                type="checkbox"
                name="localPickupEnabled"
                defaultChecked={settings.localPickup.enabled}
                className="h-4 w-4 rounded border-zinc-300 text-emerald-600"
              />
              Offer local pickup at checkout
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs text-zinc-600">
                Method name
                <input
                  type="text"
                  name="localPickupName"
                  defaultValue={settings.localPickup.name}
                  className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-zinc-600">
                Price
                <input
                  type="number"
                  name="localPickupPrice"
                  step="0.01"
                  min="0"
                  defaultValue={settings.localPickup.price}
                  className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-zinc-600 sm:col-span-2">
                Street address
                <input
                  type="text"
                  name="localPickupAddress"
                  defaultValue={settings.localPickup.address}
                  className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-zinc-600">
                City
                <input
                  type="text"
                  name="localPickupCity"
                  defaultValue={settings.localPickup.city}
                  className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-zinc-600">
                Postal code
                <input
                  type="text"
                  name="localPickupPostalCode"
                  defaultValue={settings.localPickup.postalCode}
                  className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-zinc-600">
                Country code
                <input
                  type="text"
                  name="localPickupCountry"
                  defaultValue={settings.localPickup.country}
                  className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-zinc-600 sm:col-span-2">
                Instructions for the customer
                <textarea
                  name="localPickupInstructions"
                  rows={2}
                  defaultValue={settings.localPickup.instructions}
                  placeholder="For example: pick up at the shop desk, weekdays 10:00–18:00"
                  className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
                />
              </label>
            </div>
          </div>
          <button
            type="submit"
            className="rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
          >
            Save settings
          </button>
        </form>
      </section>

      <section className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold text-zinc-900">
          Add shipping zone
        </h2>
        <form
          action={async (formData) => {
            "use server";
            const name = formData.get("name")?.toString().trim();
            const countriesRaw = formData.get("countries")?.toString() ?? "";
            const countries = countriesRaw
              .split(",")
              .map((c) => c.trim().toUpperCase())
              .filter(Boolean);

            if (!name || countries.length === 0) return;

            await prisma.shippingZone.create({
              data: {
                name,
                countries,
              },
            });
          }}
          className="grid gap-3 md:grid-cols-3"
        >
          <input
            name="name"
            placeholder="Zone name"
            className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            required
          />
          <input
            name="countries"
            placeholder="Countries (e.g. US,CA)"
            className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            required
          />
          <button
            type="submit"
            className="rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
          >
            Save zone
          </button>
        </form>
      </section>

      <section className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold text-zinc-900">
          Zones & methods
        </h2>
        <div className="space-y-4 text-sm">
          {zones.map((zone) => (
            <div
              key={zone.id}
              className="space-y-3 rounded-xl border border-zinc-200 p-3"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-zinc-900">{zone.name}</p>
                  <p className="text-xs text-zinc-500">
                    Countries:{" "}
                    {(zone.countries as unknown as string[]).join(", ")}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                {zone.methods.map((method) => {
                  const config = method.rateConfig as unknown as {
                    amount?: number;
                  };
                  return (
                    <div
                      key={method.id}
                      className="flex items-center justify-between rounded-lg border border-zinc-200 px-3 py-2"
                    >
                      <span>
                        {method.name} •{" "}
                        {method.estimatedDays
                          ? `${method.estimatedDays} days`
                          : "N/A"}
                      </span>
                      <span>
                        {(config.amount ?? 5).toFixed(2)} {""}
                      </span>
                    </div>
                  );
                })}
                {zone.methods.length === 0 && (
                  <p className="text-xs text-zinc-500">
                    No methods for this zone yet.
                  </p>
                )}
              </div>

              <form
                action={async (formData) => {
                  "use server";
                  const name = formData.get("name")?.toString().trim();
                  const amount = Number.parseFloat(
                    formData.get("amount")?.toString() ?? "0",
                  );
                  const estimatedDaysRaw =
                    formData.get("estimatedDays")?.toString() ?? "";
                  const estimatedDays = estimatedDaysRaw
                    ? Number.parseInt(estimatedDaysRaw, 10)
                    : null;

                  if (!name || !Number.isFinite(amount)) return;

                  await prisma.shippingMethod.create({
                    data: {
                      zoneId: zone.id,
                      name,
                      type: "FLAT",
                      rateConfig: { amount },
                      estimatedDays: estimatedDays ?? undefined,
                    },
                  });
                }}
                className="grid gap-2 md:grid-cols-4"
              >
                <input
                  name="name"
                  placeholder="Method name"
                  className="rounded-xl border border-zinc-300 px-3 py-1.5 text-xs"
                  required
                />
                <input
                  name="amount"
                  placeholder="Flat amount"
                  type="number"
                  step="0.01"
                  className="rounded-xl border border-zinc-300 px-3 py-1.5 text-xs"
                  required
                />
                <input
                  name="estimatedDays"
                  placeholder="ETA days"
                  type="number"
                  className="rounded-xl border border-zinc-300 px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                >
                  Add method
                </button>
              </form>
            </div>
          ))}
          {zones.length === 0 && (
            <p className="text-sm text-zinc-500">
              No shipping zones configured yet.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

