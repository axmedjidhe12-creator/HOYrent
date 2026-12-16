import { StatusBadge } from "@/components/common/StatusBadge";
import { UserAvatar } from "@/features/users/components/UserAvatar";
import { cn } from "@/lib/utils";

/** One user in the grid view of the users page. */
export function UserCard({ user, actions }) {
  const rows = [
    ["Username", user.username],
    ["Email", user.email],
    ["Status", <StatusBadge key="status" status={user.active ? "active" : "inactive"} />],
    ["Gender", user.gender],
    ["Phone", user.phone],
    ["Confirmed", user.confirmed ? "Yes" : "No"],
  ];

  return (
    <article className="surface-card flex flex-col gap-5 p-5 transition-colors hover:border-border-strong">
      <div className="flex items-center gap-4">
        <UserAvatar
          user={user}
          className={cn(
            "size-20 ring-2 ring-offset-2 ring-offset-card",
            user.active ? "ring-success" : "ring-border-input"
          )}
        />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-snug font-semibold wrap-break-word">
            {user.full_name || `${user.first_name} ${user.last_name}`}
          </h2>
          <p className="text-sm text-foreground-secondary">{user.role || "No role"}</p>
        </div>
        <div className="self-start">{actions}</div>
      </div>
      <dl className="flex flex-col gap-3 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-4">
            <dt className="shrink-0 font-medium">{label}:</dt>
            <dd className="min-w-0 text-right wrap-anywhere text-foreground-secondary">
              {value || "—"}
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
