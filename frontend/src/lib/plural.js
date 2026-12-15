/** plural(1, "Bath") → "1 Bath", plural(2, "Bath") → "2 Baths", plural(3, "property", "properties") → "3 properties" */
export function plural(count, singular, many = `${singular}s`) {
  const amount = Number(count) || 0;
  return `${amount.toLocaleString()} ${amount === 1 ? singular : many}`;
}
