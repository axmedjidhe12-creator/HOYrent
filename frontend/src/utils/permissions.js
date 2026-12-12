export const PUBLIC_ACCESS = "Public Access";

/**
 * User may access if they hold ANY of the required permissions.
 * "Public Access" is a normal permission — it only grants access when it is
 * listed in `requiredPermissions`, not as a global bypass.
 */
export function hasPermission(userPermissions = [], requiredPermissions = []) {
  if (!requiredPermissions?.length) return true;
  return requiredPermissions.some((permission) =>
    userPermissions?.includes(permission)
  );
}

export function hasAllPermissions(userPermissions = [], requiredPermissions = []) {
  if (!requiredPermissions?.length) return true;
  return requiredPermissions.every((permission) =>
    userPermissions?.includes(permission)
  );
}

export function isSuperAdmin(userPermissions = []) {
  return userPermissions?.includes("Manage Clients");
}

export function filterNavByPermissions(navItems = [], userPermissions = []) {
  return navItems
    .map((item) => {
      if (item.children) {
        const children = filterNavByPermissions(item.children, userPermissions);
        if (!children.length) return null;
        return { ...item, children };
      }
      if (!item.permissions?.length) return item;
      return hasPermission(userPermissions, item.permissions) ? item : null;
    })
    .filter(Boolean);
}
