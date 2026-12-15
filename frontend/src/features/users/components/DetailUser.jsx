import { useGetUserQuery } from "@/features/users/api/usersApiSlice";
import { RoleBadge } from "@/components/common/RoleBadge";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { ErrorAlert } from "@/components/error-alert";

function getInitials(first = "", last = "") {
  return `${first?.[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase() || "U";
}

function DetailRow({ label, value }) {
  return (
    <div className="flex flex-col gap-0.5 border-b py-2 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <span className="text-sm">{value || "—"}</span>
    </div>
  );
}

export default function DetailUser({ userId }) {
  const {
    data: user,
    isLoading,
    isError,
  } = useGetUserQuery(userId, { skip: !userId });

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (isError || !user) {
    return (
      <ErrorAlert
        title="Failed to load user"
        description="We could not load this user's details. Please try again."
      />
    );
  }


  const fullName = `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Avatar className="size-20">
          <AvatarImage
            src={user.img_url || undefined}
            alt={fullName || user.username}
          />
          <AvatarFallback className="text-lg">
            {getInitials(user.first_name, user.last_name)}
          </AvatarFallback>
        </Avatar>
        <div className="flex flex-col gap-1">
          <h3 className="text-h3">
            {fullName || user.username}
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <RoleBadge role={user.roles.role} />
            <StatusBadge status={user.active ? "active" : "inactive"} />
            {user.confirmed ? (
              <StatusBadge status="verified" label="Confirmed" />
            ) : null}
          </div>
          {!user.img_url ? (
            <p className="text-xs text-muted-foreground">No profile photo</p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <div>
          <h4 className="mb-1 text-sm font-semibold">Basic Information</h4>
          <DetailRow label="Username" value={user.username} />
          <DetailRow label="Email" value={user.email} />
          <DetailRow label="Phone" value={user.phone} />
          <DetailRow label="Gender" value={user.gender} />
          <DetailRow
            label="Date of Birth"
            value={
              user.date_of_birth
                ? new Date(user.date_of_birth).toLocaleDateString()
                : ""
            }
          />
          <DetailRow label="About" value={user.about_me} />
        </div>

        <div>
          <h4 className="mb-2 text-sm font-semibold">
            Permissions ({user.permissions?.length ?? 0})
          </h4>
          {user.permissions?.length ? (
            <div className="flex flex-wrap gap-1.5">
              {user.permissions.map((permission) => (
                <Badge key={permission} variant="outline">
                  {permission}
                </Badge>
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
