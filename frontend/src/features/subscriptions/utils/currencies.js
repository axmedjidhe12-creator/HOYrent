export const SUBSCRIPTION_CURRENCIES = ["ETB", "USD", "EUR", "SOS"].map(
  (value) => ({
    label: value,
    value,
  })
);

export function formatPlanPrice(priceCents, currency = "ETB") {
  if (priceCents == null) return "Custom";
  const amount = (Number(priceCents) / 100).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `${amount} ${currency}`;
}

export function formatPropertyLimit(min, max) {
  if (max == null) return "Unlimited properties";
  if (min != null && min > 1) return `${min}–${max} properties`;
  return `Up to ${max} properties`;
}
