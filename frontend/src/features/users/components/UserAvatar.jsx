import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

/** The user's photo, or the plain shape of a person when there is none. */
export function UserAvatar({ user, className }) {
  return (
    <Avatar className={className}>
      <AvatarImage src={user.img_url} alt="" />
      <AvatarFallback className="overflow-hidden bg-muted-surface-active">
        <svg viewBox="0 0 80 80" className="size-full fill-foreground-muted" aria-hidden="true">
          <circle cx="40" cy="31" r="14" />
          <path d="M12 80c0-17 12-28 28-28s28 11 28 28z" />
        </svg>
      </AvatarFallback>
    </Avatar>
  );
}
