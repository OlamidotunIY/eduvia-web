export function formatMinorCurrency(
  amountMinor: number,
  currency = "USD",
): string {
  const code = (currency || "USD").trim().toUpperCase();
  const major = amountMinor / 100;
  const fractionDigits = major % 1 === 0 ? 0 : 2;
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: code,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: 2,
    }).format(major);
  } catch {
    return `${code} ${major.toLocaleString(undefined, {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: 2,
    })}`;
  }
}
