/** A chip for a good count: green when there is something to count, otherwise neutral. */
export function countChip(count, label) {
  return { label, tone: Number(count) > 0 ? "success" : "neutral" };
}
