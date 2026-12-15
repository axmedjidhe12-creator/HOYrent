import { useGetRolesQuery } from "@/features/roles/api/rolesApiSlice";
import { plural } from "@/lib/plural";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { ErrorAlert } from "@/components/error-alert";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/);
  return (
    `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase() || "U"
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="flex flex-col gap-0.5 border-b py-2 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <span className="text-sm">{value ?? "—"}</span>
    </div>
  );
}

export default function DetailRole({ roleId }) {
  const { data: roles = [], isLoading, isError } = useGetRolesQuery();
  const role = roles.find((r) => String(r.id) === String(roleId));

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (isError || !role) {
    return (
      <ErrorAlert
        title="Failed to load role"
        description="We could not load this role's details. Please try again."
      />
    );
  }

  const parentRole = roles.find((r) => r.id === role.parent);
  const totalPermissions =
    role.permissions?.reduce(
      (acc, cat) => acc + (cat.permissions?.length ?? 0),
      0
    ) ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <span
          className="size-12 rounded-full border"
          style={{ backgroundColor: role.color }}
        />
        <div className="flex flex-col gap-1">
          <h3 className="text-h3">{role.role}</h3>
          <div className="flex items-center gap-2">
            <Badge variant={role.system ? "secondary" : "outline"}>
              {role.system ? "System" : "Custom"}
            </Badge>
            <Badge variant="outline">{plural(role.users?.length, "user")}</Badge>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <div>
          <h4 className="mb-1 text-sm font-semibold">Details</h4>
          <DetailRow label="Role" value={role.role} />
          <DetailRow label="Plural" value={role.plural} />
          <DetailRow label="Parent" value={parentRole?.role || "No Parent"} />
          <DetailRow label="Permissions" value={totalPermissions} />
        </div>

        <div>
          <h4 className="mb-2 text-sm font-semibold">
            Members ({role.users?.length ?? 0})
          </h4>
          {role.users?.length ? (
            <div className="flex flex-wrap gap-2">
              {role.users.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center gap-2 rounded-full border py-1 pr-3 pl-1"
                >
                  <Avatar className="size-6">
                    <AvatarImage src={user.img_url} alt={user.name} />
                    <AvatarFallback className="text-[10px]">
                      {getInitials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm">{user.name}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No users assigned to this role.
            </p>
          )}
        </div>

        <div>
          <h4 className="mb-2 text-sm font-semibold">
            Privileges ({totalPermissions})
          </h4>
          {role.permissions?.length ? (
            <div className="flex flex-col gap-3">
              {role.permissions.map((category) => (
                <div key={category.category} className="surface-card overflow-hidden">
                  <div className="border-b bg-background-subtle px-3 py-2">
                    <p className="text-sm font-medium">{category.category}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 p-3">
                    {category.permissions.map((permission) => (
                      <Badge key={permission.id} variant="outline">
                        {permission.permission}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No permissions assigned.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
