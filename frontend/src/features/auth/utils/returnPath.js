/**
 * Where to go after signing in: the listing that sent the visitor to the sign-in page,
 * or null. Only public listings are accepted, because any role may open those.
 */
export function getReturnPath(state) {
  const path = state?.returnTo;
  return typeof path === "string" && path.startsWith("/listings/") ? path : null;
}
