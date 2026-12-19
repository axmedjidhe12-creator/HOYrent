import * as React from "react";
import { useGetGroupedPermissionsQuery } from "@/features/permissions/api/permissionsApiSlice";
import { usePermissions } from "@/hooks/usePermissions";
import { SchemaForm } from "@/components/common/SchemaForm";
import { buildInitialFormData } from "@/components/common/schemaFormData";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { LIGHT_TOKENS } from "@/styles/tokens";

const DEFAULT_COLOR = LIGHT_TOKENS["--secondary"];

function normalizeColor(value) {
  if (!value || typeof value !== "string") return DEFAULT_COLOR;
  const hex = value.trim();
  const match = /^#([0-9a-fA-F]{6})/.exec(hex);
  return match ? `#${match[1]}` : DEFAULT_COLOR;
}

/**
 * Flatten the grouped permissions endpoint into simple
 * `[{ category, permissions: [{ id, permission }] }]` shape,
 * keeping only permissions the current user is allowed to grant.
 */
function buildAllowedCategories(grouped = [], userPermissions = [], isSuperAdmin) {
  const canGrant = (permission) =>
    isSuperAdmin || userPermissions.includes(permission);

  return grouped
    .map((category) => {
      const permissions = [];
      (category.permissions || []).forEach((permission) => {
        if (permission.single === false && permission.permissions) {
          permission.permissions.forEach((sub) => {
            if (canGrant(sub.permission)) {
              permissions.push({ id: sub.id, permission: sub.permission });
            }
          });
        } else if (canGrant(permission.permission)) {
          permissions.push({ id: permission.id, permission: permission.permission });
        }
      });
      return permissions.length
        ? { category: category.name, permissions }
        : null;
    })
    .filter(Boolean);
}

function PermissionSelector({ allowed, value, onChange, loading }) {
  if (loading) {
    return (
      <div className="flex h-24 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
        <Spinner />
      </div>
    );
  }

  if (!allowed.length) {
    return (
      <div className="flex h-24 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
        No privileges available to assign.
      </div>
    );
  }

  const toggle = (id, checked) =>
    onChange((prev) => ({ ...prev, [id]: Boolean(checked) }));

  return (
    <div className="flex flex-col gap-3">
      {allowed.map((category) => (
        <div key={category.category} className="surface-card overflow-hidden">
          <div className="border-b bg-background-subtle px-3 py-2">
            <p className="text-sm font-medium">{category.category}</p>
          </div>
          <div className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-2">
            {category.permissions.map((permission) => (
              <Label
                key={permission.id}
                className="flex items-center gap-2 font-normal"
              >
                <Checkbox
                  checked={Boolean(value[permission.id])}
                  onCheckedChange={(checked) => toggle(permission.id, checked)}
                />
                {permission.permission}
              </Label>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Reusable role form shared by AddRole and EditRole. Handles the role
 * details, parent selection, and (in edit mode) the grouped permission
 * assignment logic ported from the cellutech template.
 */
export function RoleForm({
  mode = "add",
  initialRole = null,
  roles = [],
  submitting,
  onSubmit,
}) {
  const isEdit = mode === "edit";
  const { permissions: userPermissions, isSuperAdmin } = usePermissions();
  const { data: grouped = [], isLoading: permsLoading } =
    useGetGroupedPermissionsQuery(undefined, { skip: !isEdit });

  const [permissions, setPermissions] = React.useState({});

  const allowedPermissions = React.useMemo(
    () => buildAllowedCategories(grouped, userPermissions, isSuperAdmin),
    [grouped, userPermissions, isSuperAdmin]
  );

  const parentOptions = React.useMemo(() => {
    const options = [{ value: "", label: "No Parent" }];
    roles
      .filter((role) => !isEdit || role.id !== initialRole?.id)
      .forEach((role) => {
        options.push({ value: String(role.id), label: role.role });
      });
    return options;
  }, [roles, isEdit, initialRole]);

  const overrides = React.useMemo(() => {
    if (!initialRole) return { color: DEFAULT_COLOR };
    return {
      role: initialRole.role ?? "",
      plural: initialRole.plural ?? "",
      color: normalizeColor(initialRole.color),
      parent: initialRole.parent != null ? String(initialRole.parent) : "",
    };
  }, [initialRole]);

  const schema = React.useMemo(
    () => ({
      role: {
        type: "text",
        label: "Role",
        placeholder: "Role name",
        group: 1,
        required: true,
      },
      plural: {
        type: "text",
        label: "Plural",
        placeholder: "Plural name",
        group: 1,
        required: true,
      },
      color: {
        type: "color",
        label: "Color",
        group: 1,
      },
      parent: {
        type: "select",
        label: "Parent",
        placeholder: "Select parent role",
        group: 1,
        options: parentOptions,
      },
      ...(isEdit
        ? {
            permissions: {
              type: "custom",
              group: 2,
              render: () => (
                <PermissionSelector
                  allowed={allowedPermissions}
                  value={permissions}
                  onChange={setPermissions}
                  loading={permsLoading}
                />
              ),
            },
          }
        : {}),
    }),
    [parentOptions, isEdit, allowedPermissions, permissions, permsLoading]
  );

  const [formData, setFormData] = React.useState(() =>
    buildInitialFormData(schema, overrides)
  );

  // Pre-check permissions already assigned to the role.
  const [loadedRole, setLoadedRole] = React.useState(null);
  if (isEdit && initialRole && initialRole !== loadedRole) {
    const checked = {};
    (initialRole.permissions || []).forEach((category) => {
      (category.permissions || []).forEach((permission) => {
        checked[permission.id] = true;
      });
    });
    setLoadedRole(initialRole);
    setPermissions(checked);
  }

  const groups = [
    { id: 1, name: "Role Details" },
    ...(isEdit
      ? [
          {
            id: 2,
            name: "Permissions",
            description: "Grant the privileges this role should have.",
          },
        ]
      : []),
  ];

  const handleSubmit = () => {
    const parentValue = formData.parent.value;
    const payload = {
      role: formData.role.value,
      plural: formData.plural.value,
      color: formData.color.value,
      parent: parentValue === "" ? null : Number(parentValue),
    };

    if (isEdit && initialRole?.id != null) {
      payload.id = initialRole.id;
      payload.permissions = Object.entries(permissions)
        .filter(([, checked]) => checked)
        .map(([id]) => Number(id));
    }

    onSubmit(payload);
  };

  return (
    <SchemaForm
      schema={schema}
      groups={groups}
      formData={formData}
      setFormData={setFormData}
      onSubmit={handleSubmit}
      submitLabel={isEdit ? "Update Role" : "Create Role"}
      loading={submitting}
    />
  );
}
