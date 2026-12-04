export function formatMoney(amount: number, currency: string): string {
  const value = (Math.round(amount * 100) / 100).toFixed(2);
  if (currency === "EUR") return `€${value}`;
  return `${value} ${currency}`;
}
