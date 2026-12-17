import * as React from "react";
import { useGetUserRolesQuery } from "@/features/roles/api/rolesApiSlice";
import { useGetGroupedPermissionsQuery } from "@/features/permissions/api/permissionsApiSlice";
import { usePermissions } from "@/hooks/usePermissions";
import { SchemaForm } from "@/components/common/SchemaForm";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { ProfileImageField } from "./ProfileImageField";

function toDateInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().split("T")[0];
}

function formatDateForSubmit(value) {
  if (value == null || value === "") return null;
  const str = String(value).trim();
  if (!str || str.toLowerCase() === "invalid date") return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const date = new Date(str);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().split("T")[0];
}

/** Flatten grouped permissions the current admin is allowed to grant. */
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
          permissions.push({
            id: permission.id,
            permission: permission.permission,
          });
        }
      });
      return permissions.length
        ? { category: category.name, permissions }
        : null;
    })
    .filter(Boolean);
}

function collectRolePermissionIds(role) {
  const ids = new Set();
  (role?.permissions || []).forEach((category) => {
    (category.permissions || []).forEach((permission) => {
      ids.add(Number(permission.id));
    });
  });
  return ids;
}

function PermissionSelector({
  allowed,
  value,
  onChange,
  inheritedIds,
  loading,
}) {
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
        Select a role to configure privileges.
      </div>
    );
  }

  const toggle = (id, checked) => {
    if (inheritedIds.has(Number(id))) return;
    onChange((prev) => ({ ...prev, [id]: Boolean(checked) }));
  };

  return (
    <div className="flex flex-col gap-3">
      {allowed.map((category) => (
        <div key={category.category} className="surface-card overflow-hidden">
          <div className="border-b bg-background-subtle px-3 py-2">
            <p className="text-sm font-medium">{category.category}</p>
          </div>
          <div className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-2">
            {category.permissions.map((permission) => {
              const inherited = inheritedIds.has(Number(permission.id));
              return (
                <Label
                  key={permission.id}
                  className="flex items-center gap-2 font-normal"
                >
                  <Checkbox
                    checked={Boolean(value[permission.id]) || inherited}
                    disabled={inherited}
                    onCheckedChange={(checked) =>
                      toggle(permission.id, checked)
                    }
                  />
                  <span className="flex flex-col gap-0.5">
                    <span>{permission.permission}</span>
                    {inherited ? (
                      <span className="text-xs text-muted-foreground">
                        Inherited from role
                      </span>
                    ) : null}
                  </span>
                </Label>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// One shared empty list, so the lists below keep their identity while data loads or fails.
const NO_ITEMS = [];

/**
 * Reusable user form shared by AddUser and EditUser.
 * Role permissions are inherited (locked). Only extras are saved on the user.
 */
export function UserForm({ mode = "add", initialUser = null, submitting, onSubmit }) {
  const { data: userRoles = NO_ITEMS, isLoading: rolesLoading } =
    useGetUserRolesQuery();
  const { data: groupedPermissions = NO_ITEMS, isLoading: permsLoading } =
    useGetGroupedPermissionsQuery();
  const { permissions: myPermissions, isSuperAdmin } = usePermissions();

  const isEdit = mode === "edit";

  const [permissions, setPermissions] = React.useState({});
  const initializedRoleRef = React.useRef(null);

  const allowedPermissions = React.useMemo(
    () => buildAllowedCategories(groupedPermissions, myPermissions, isSuperAdmin),
    [groupedPermissions, myPermissions, isSuperAdmin]
  );

  const overrides = React.useMemo(() => {
    if (!initialUser) {
      return {
        gender: "Male",
        active: true,
        verified: false,
      };
    }
    return {
      first_name: initialUser.first_name ?? "",
      last_name: initialUser.last_name ?? "",
      phone: initialUser.phone ?? "",
      date_of_birth: toDateInput(initialUser.date_of_birth),
      role: initialUser.role_id ?? "",
      gender: initialUser.gender ?? "Male",
      about_me: initialUser.about_me ?? "",
      active: Boolean(initialUser.active),
      verified: Boolean(initialUser.confirmed),
      username: initialUser.username ?? "",
      email: initialUser.email ?? "",
    };
  }, [initialUser]);

  const [formData, setFormData] = React.useState(() => ({
    first_name: { value: overrides.first_name ?? "", error: "" },
    last_name: { value: overrides.last_name ?? "", error: "" },
    phone: { value: overrides.phone ?? "", error: "" },
    date_of_birth: { value: overrides.date_of_birth ?? "", error: "" },
    role: { value: overrides.role ?? "", error: "" },
    gender: { value: overrides.gender ?? "Male", error: "" },
    about_me: { value: overrides.about_me ?? "", error: "" },
    active: { value: overrides.active ?? true, error: "" },
    verified: { value: overrides.verified ?? false, error: "" },
    username: { value: overrides.username ?? "", error: "" },
    email: { value: overrides.email ?? "", error: "" },
    password: { value: "", error: "" },
    confirm_password: { value: "", error: "" },
    profile_image: { value: null, error: "" },
  }));

  const roleValue = formData.role?.value;

  const selectedRole = React.useMemo(
    () => userRoles.find((r) => String(r.id) === String(roleValue)) ?? null,
    [userRoles, roleValue]
  );

  const inheritedIds = React.useMemo(
    () => collectRolePermissionIds(selectedRole),
    [selectedRole]
  );

  React.useEffect(() => {
    if (!roleValue || !allowedPermissions.length) {
      // Keep the same object when it is already empty, or the form renders again forever.
      setPermissions((current) => (Object.keys(current).length ? {} : current));
      initializedRoleRef.current = null;
      return;
    }

    if (initializedRoleRef.current === String(roleValue)) return;
    initializedRoleRef.current = String(roleValue);

    const isOriginalRole =
      isEdit && String(roleValue) === String(initialUser?.role_id);
    const assignedExtras = new Set(
      initialUser?.direct_permissions ?? []
    );

    const nextPermissions = {};
    allowedPermissions.forEach((category) => {
      category.permissions.forEach((permission) => {
        const id = permission.id;
        if (inheritedIds.has(Number(id))) {
          nextPermissions[id] = true;
        } else if (isOriginalRole) {
          nextPermissions[id] = assignedExtras.has(permission.permission);
        } else {
          nextPermissions[id] = false;
        }
      });
    });
    setPermissions(nextPermissions);
  }, [
    roleValue,
    allowedPermissions,
    inheritedIds,
    isEdit,
    initialUser,
  ]);

  const schema = React.useMemo(
    () => ({
      profile_image: {
        type: "custom",
        group: 1,
        fullWidth: true,
        render: (data, setData) => (
          <ProfileImageField
            file={data.profile_image?.value ?? null}
            existingUrl={initialUser?.img_url ?? null}
            disabled={submitting}
            onChange={(file) =>
              setData((prev) => ({
                ...prev,
                profile_image: { value: file, error: "" },
              }))
            }
          />
        ),
      },
      first_name: { type: "text", label: "First Name", placeholder: "First name", group: 1, required: true },
      last_name: { type: "text", label: "Last Name", placeholder: "Last name", group: 1, required: true },
      phone: { type: "phone", label: "Phone Number", placeholder: "Phone number", group: 1 },
      date_of_birth: { type: "date", label: "Date of Birth", group: 1 },
      role: {
        type: "select",
        label: "Role",
        placeholder: "Select a role",
        group: 1,
        required: true,
        options: userRoles.map((role) => ({ value: role.id, label: role.role })),
      },
      gender: {
        type: "radio",
        label: "Gender",
        row: true,
        group: 1,
        options: [
          { value: "Male", label: "Male" },
          { value: "Female", label: "Female" },
        ],
      },
      about_me: {
        type: "textarea",
        label: "About",
        placeholder: "Short description about the user",
        group: 1,
        rows: 3,
      },
      active: {
        type: "switch",
        label: "Active",
        checkboxLabel: "Active (user can sign in)",
        group: 1,
      },
      verified: {
        type: "switch",
        label: "Confirmed",
        checkboxLabel: "Confirmed (skip email verification)",
        group: 1,
      },
      permissions: {
        type: "custom",
        group: 2,
        render: () => (
          <PermissionSelector
            allowed={allowedPermissions}
            value={permissions}
            onChange={setPermissions}
            inheritedIds={inheritedIds}
            loading={permsLoading}
          />
        ),
      },
      username: { type: "text", label: "Username", placeholder: "Username", group: 3, required: true },
      email: { type: "email", label: "Email", placeholder: "name@example.com", group: 3, required: true },
      password: {
        type: "password",
        label: isEdit ? "New Password" : "Password",
        placeholder: isEdit ? "Leave blank to keep current" : "Password",
        group: 3,
        required: !isEdit,
      },
      confirm_password: {
        type: "confirm_password",
        label: "Confirm Password",
        placeholder: "Re-enter password",
        group: 3,
        required: !isEdit,
        referName: "password",
      },
    }),
    [
      userRoles,
      isEdit,
      allowedPermissions,
      permissions,
      inheritedIds,
      permsLoading,
      initialUser?.img_url,
      submitting,
    ]
  );

  const groups = [
    { id: 1, name: "Basic Information" },
    {
      id: 2,
      name: "Privileges",
      description:
        "Role permissions are inherited automatically. Only extra privileges are saved on this user.",
    },
    { id: 3, name: "Credentials" },
  ];

  const handleSubmit = () => {
    // Send only extras — backend also filters against the role set.
    const selectedPermissionIds = Object.entries(permissions)
      .filter(([id, checked]) => checked && !inheritedIds.has(Number(id)))
      .map(([id]) => id);

    const fd = new FormData();
    if (isEdit && initialUser?.id != null) fd.append("id", initialUser.id);
    fd.append("first_name", formData.first_name.value);
    fd.append("last_name", formData.last_name.value);
    fd.append("username", formData.username.value);
    fd.append("email", formData.email.value);
    fd.append("phone", formData.phone.value ?? "");
    fd.append("about_me", formData.about_me.value ?? "");
    fd.append("gender", formData.gender.value ?? "");
    const dateOfBirth = formatDateForSubmit(formData.date_of_birth.value);
    if (dateOfBirth) fd.append("date_of_birth", dateOfBirth);
    fd.append("role", formData.role.value);
    fd.append("active", String(Boolean(formData.active.value)));
    fd.append("confirmed", String(Boolean(formData.verified.value)));
    fd.append("permissions", selectedPermissionIds.join(","));
    if (formData.password.value) fd.append("password", formData.password.value);
    if (formData.profile_image?.value instanceof File) {
      fd.append("file", formData.profile_image.value);
    }

    onSubmit(fd);
  };

  if (rolesLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  return (
    <SchemaForm
      schema={schema}
      groups={groups}
      formData={formData}
      setFormData={setFormData}
      onSubmit={handleSubmit}
      submitLabel={isEdit ? "Update User" : "Create User"}
      loading={submitting}
    />
  );
}
