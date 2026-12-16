import { Button } from "@/components/ui/button";

// Both values come from .env.development.local, which stays on the developer's
// computer. A production build never has them, and this list is then empty.
const PASSWORD = import.meta.env.DEV ? import.meta.env.VITE_TEST_PASSWORD : "";
const ACCOUNTS = (import.meta.env.DEV && import.meta.env.VITE_TEST_ACCOUNTS) || "";

const accounts = ACCOUNTS.split(",")
  .filter(Boolean)
  .map((entry) => {
    const [username, role] = entry.split(":");
    return { username: username.trim(), role: role?.trim() };
  });

/** The test accounts of a development copy. A click fills in the login form. */
export function TestAccounts({ onSelect }) {
  if (!accounts.length || !PASSWORD) return null;

  return (
    <section aria-labelledby="test-accounts" className="flex flex-col gap-3 border-t">
      <div className="pt-4 text-center text-sm">
        <h2 id="test-accounts" className="font-semibold">
          Test accounts
        </h2>
        <p className="text-foreground-secondary">
          Password for all: <span className="font-mono text-foreground">{PASSWORD}</span>
        </p>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {accounts.map(({ username, role }) => (
          <li key={username} className="min-w-0">
            <Button
              type="button"
              variant="outline"
              className="h-auto w-full flex-col items-start gap-0 px-3 py-2 text-left"
              onClick={() => onSelect({ userOrEmail: username, password: PASSWORD })}
            >
              <span className="w-full truncate">{username}</span>
              <span className="text-xs font-normal text-foreground-secondary">{role}</span>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
