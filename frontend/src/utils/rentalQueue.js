export const MAX_TENANT_QUEUE_ENTRIES = 5;

/** User is waiting in queue — blocks re-join and counts toward the 5-property limit. */
export const ACTIVE_TENANT_QUEUE_STATUSES = ["pending", "under_review"];

export function isActiveTenantQueueStatus(status) {
  return ACTIVE_TENANT_QUEUE_STATUSES.includes(status);
}

export function propertyAcceptsQueueJoin(property) {
  if (!property) return false;
  return Boolean(property.is_verified && property.status === "active");
}

export function isTenantApplicant(canAccess, isSuperAdmin) {
  return (
    !isSuperAdmin &&
    canAccess(["Submit Rental Request"]) &&
    !canAccess([
      "Manage Rental Queue",
      "View Properties",
      "Add Properties",
      "Edit Properties",
      "View Own Properties",
      "Edit Own Properties",
      "View Own Requests",
    ])
  );
}

export function filterMyQueueEntries(entries, userId) {
  if (!Array.isArray(entries) || !userId) return [];
  return entries.filter(
    (entry) =>
      Number(entry.tenant_id) === Number(userId) &&
      isActiveTenantQueueStatus(entry.status)
  );
}
