import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getPreorderCampaign } from "@/lib/preorder";
import { DEFAULT_PREORDER_ENDS_AT, rigaLocalToUtc, utcToRigaInput } from "@/lib/preorder-pricing";

export const dynamic = "force-dynamic";

function moneyInput(value: { toString(): string } | null): string {
  if (!value) return "";
  const amount = Number(value.toString());
  return Number.isFinite(amount) && amount > 0 ? amount.toFixed(2) : "";
}

export default async function AdminPreordersPage({
  searchParams,
}: {
  searchParams?: Promise<{ saved?: string; error?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const [campaign, products] = await Promise.all([
    getPreorderCampaign(),
    prisma.product.findMany({
      where: { isPreorder: true },
      orderBy: [{ preorderSort: "asc" }, { preorderCode: "asc" }],
      select: {
        id: true,
        preorderCode: true,
        nameLv: true,
        nameEn: true,
        name: true,
        preorderKind: true,
        soldAs: true,
        active: true,
        priceEUR: true,
        price: true,
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-zinc-900">Pre-orders</h1>
        <p className="mt-1 max-w-2xl text-sm text-zinc-500">
          Martín Fierro collection. Prices are euros. Leave a price empty to show “Cena drīzumā” and keep the button off.
          Argentine peso catalog prices are not stored or shown.
        </p>
      </div>
      {sp.saved === "1" ? (
        <p className="rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-800">Pre-order settings saved.</p>
      ) : null}
      {sp.error === "date" ? (
        <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-800">
          The end date could not be read. Use the Europe/Riga date and time.
        </p>
      ) : null}
      {sp.error === "price" ? (
        <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-800">
          A price was not a positive euro amount. Empty means the price is not published yet.
        </p>
      ) : null}

      <section className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-zinc-900">Campaign</h2>
        <p className="mt-1 text-xs text-zinc-500">
          Default end is 31 January 2027, 23:59:59 Europe/Riga. After that, shoppers see “Pre-order has ended” and cannot
          order. The homepage section and navigation stay visible unless you hide them.
        </p>
        <form action={saveCampaign} className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm text-zinc-700 sm:col-span-2">
            Ends (Europe/Riga)
            <input
              type="datetime-local"
              name="endsAt"
              step={1}
              required
              defaultValue={utcToRigaInput(campaign.endsAt)}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2"
            />
          </label>
          <label className="block text-sm text-zinc-700">
            Shipping estimate (LV)
            <textarea
              name="shippingEstimateLv"
              rows={3}
              defaultValue={campaign.shippingEstimateLv}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2"
            />
          </label>
          <label className="block text-sm text-zinc-700">
            Shipping estimate (EN)
            <textarea
              name="shippingEstimateEn"
              rows={3}
              defaultValue={campaign.shippingEstimateEn}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2"
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-zinc-700 sm:col-span-2">
            <input type="checkbox" name="hideAfterEnd" defaultChecked={campaign.hideAfterEnd} />
            Hide the homepage section and navigation link after the campaign ends
          </label>
          <div>
            <button type="submit" className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white">
              Save campaign
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-zinc-900">Products ({products.length})</h2>
        <form action={saveProducts} className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="py-2 pr-3">Visible</th>
                <th className="py-2 pr-3">Product</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">EUR price</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id} className="border-t border-zinc-100">
                  <td className="py-2 pr-3 align-middle">
                    <input type="checkbox" name={`active_${product.id}`} defaultChecked={product.active} />
                  </td>
                  <td className="py-2 pr-3">
                    <p className="font-medium text-zinc-900">{product.nameLv || product.name}</p>
                    <p className="text-xs text-zinc-500">
                      {product.preorderCode} · {product.nameEn}
                      {product.soldAs === "piece" ? " · per piece" : ""}
                    </p>
                  </td>
                  <td className="py-2 pr-3 capitalize text-zinc-600">{product.preorderKind}</td>
                  <td className="py-2 pr-3">
                    <input
                      name={`price_${product.id}`}
                      inputMode="decimal"
                      placeholder="Price coming soon"
                      defaultValue={moneyInput(product.priceEUR ?? (Number(product.price) > 0 ? product.price : null))}
                      className="w-36 rounded-lg border border-zinc-300 px-3 py-1.5"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="submit" className="mt-4 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white">
            Save products
          </button>
        </form>
      </section>
      <p className="text-xs text-zinc-400">Default deadline stored as {DEFAULT_PREORDER_ENDS_AT}.</p>
    </div>
  );
}

async function saveCampaign(formData: FormData) {
  "use server";
  const endsAt = rigaLocalToUtc(formData.get("endsAt")?.toString() ?? "");
  if (!endsAt) redirect("/admin/preorders?error=date");
  const shippingEstimateLv = formData.get("shippingEstimateLv")?.toString().trim() ?? "";
  const shippingEstimateEn = formData.get("shippingEstimateEn")?.toString().trim() ?? "";
  await prisma.preorderCampaign.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      endsAt,
      shippingEstimateLv,
      shippingEstimateEn,
      hideAfterEnd: formData.get("hideAfterEnd") === "on",
    },
    update: {
      endsAt,
      shippingEstimateLv,
      shippingEstimateEn,
      hideAfterEnd: formData.get("hideAfterEnd") === "on",
    },
  });
  revalidatePath("/admin/preorders");
  revalidatePath("/lv");
  revalidatePath("/en");
  revalidatePath("/lv/preorder");
  revalidatePath("/en/preorder");
  redirect("/admin/preorders?saved=1");
}

async function saveProducts(formData: FormData) {
  "use server";
  const products = await prisma.product.findMany({
    where: { isPreorder: true },
    select: { id: true },
  });
  for (const product of products) {
    const raw = formData.get(`price_${product.id}`)?.toString().trim() ?? "";
    let priceEUR: number | null = null;
    if (raw !== "") {
      const amount = Number.parseFloat(raw.replace(",", "."));
      if (!Number.isFinite(amount) || amount <= 0) redirect("/admin/preorders?error=price");
      priceEUR = Math.round(amount * 100) / 100;
    }
    await prisma.product.update({
      where: { id: product.id },
      data: {
        active: formData.get(`active_${product.id}`) === "on",
        priceEUR,
        price: priceEUR ?? 0,
      },
    });
  }
  revalidatePath("/admin/preorders");
  revalidatePath("/lv");
  revalidatePath("/en");
  revalidatePath("/lv/preorder");
  revalidatePath("/en/preorder");
  redirect("/admin/preorders?saved=1");
}
