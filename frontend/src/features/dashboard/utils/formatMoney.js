const CURRENCIES = ["ETB", "USD", "EUR", "SOS"];

export function formatMoney(amount, currency = "ETB", { cents = false } = {}) {
  if (amount == null || Number.isNaN(Number(amount))) return "—";
  const value = cents ? Number(amount) / 100 : Number(amount);
  return `${value.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} ${currency}`;
}

/** Pick the dominant currency from a map of amounts (cents or major). */
export function primaryCurrency(map = {}) {
  let best = "ETB";
  let bestAbs = -1;
  for (const currency of CURRENCIES) {
    const abs = Math.abs(Number(map[currency] || 0));
    if (abs > bestAbs) {
      bestAbs = abs;
      best = currency;
    }
  }
  return best;
}

export function sumCurrencyMap(map = {}) {
  return CURRENCIES.reduce((sum, c) => sum + Number(map[c] || 0), 0);
}

export function nonZeroCurrencyEntries(map = {}, { cents = false } = {}) {
  return CURRENCIES.filter((c) => Number(map[c] || 0) !== 0).map((currency) => ({
    currency,
    amount: Number(map[currency] || 0),
    label: formatMoney(map[currency], currency, { cents }),
  }));
}

export { CURRENCIES };
