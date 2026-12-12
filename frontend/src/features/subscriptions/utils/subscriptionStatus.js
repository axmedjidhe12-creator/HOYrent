/** An active or trialing subscription whose expiry date has passed shows as "expired". */
export function displaySubscriptionStatus(status, expiresAt) {
  const live = status === "active" || status === "trialing";
  if (live && expiresAt && new Date(expiresAt) <= new Date()) return "expired";
  return status;
}
