import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { RoleBadge } from "@/components/common/RoleBadge";
import { StatusBadge } from "@/components/common/StatusBadge";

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

export function ProfileDetails({ user }) {
  if (!user) return null;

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
            {user.role ? <RoleBadge role={user.role} /> : null}
            <StatusBadge status={user.active ? "active" : "inactive"} />
            {user.confirmed ? <StatusBadge status="verified" label="Confirmed" /> : null}
          </div>
        </div>
      </div>

      <div>
        <h4 className="mb-1 text-sm font-semibold">Account information</h4>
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
    </div>
  );
}
