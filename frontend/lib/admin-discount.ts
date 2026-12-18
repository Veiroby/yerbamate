export type AdminDiscountSource = "wheel" | "newsletter" | "manual";

type Money = { toString(): string } | number | string | null;

export type AdminDiscountRow = {
  id: string;
  code: string;
  type: "FIXED_AMOUNT" | "PERCENTAGE";
  value: Money;
  minOrderValue: Money;
  maxUses: number | null;
  usedCount: number;
  active: boolean;
  expiresAt: Date | null;
  createdAt: Date;
  freeShipping: boolean;
  singleUse: boolean;
  usedAt: Date | null;
  boundEmail: string | null;
  wheelSpinId: string | null;
};

export function adminDiscountSource(row: Pick<AdminDiscountRow, "wheelSpinId" | "code">): AdminDiscountSource {
  if (row.wheelSpinId) return "wheel";
  if (row.code.startsWith("NEWS-")) return "newsletter";
  return "manual";
}

function money(value: Money): number | null {
  if (value == null) return null;
  const parsed = typeof value === "number" ? value : Number(value.toString());
  return Number.isFinite(parsed) ? parsed : null;
}

/** Plain JSON for the admin discounts table. Prisma decimals are not left as objects. */
export function serializeAdminDiscount(row: AdminDiscountRow) {
  return {
    id: row.id,
    code: row.code,
    type: row.type,
    value: money(row.value) ?? 0,
    minOrderValue: money(row.minOrderValue),
    maxUses: row.maxUses,
    usedCount: row.usedCount,
    active: row.active,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    freeShipping: row.freeShipping,
    singleUse: row.singleUse,
    usedAt: row.usedAt ? row.usedAt.toISOString() : null,
    boundEmail: row.boundEmail,
    source: adminDiscountSource(row),
  };
}
