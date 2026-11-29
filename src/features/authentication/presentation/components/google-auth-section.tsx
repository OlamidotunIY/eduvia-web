import { ChevronDown, UserPlus, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import {
  beginGoogleOAuth,
  getSavedEduviaAccounts,
  removeSavedEduviaAccount,
  type SavedEduviaAccount,
} from '../../application';

interface GoogleAuthSectionProps {
  intent: 'login' | 'signup';
}

export function GoogleAuthSection({ intent }: GoogleAuthSectionProps) {
  const [accounts, setAccounts] = useState<SavedEduviaAccount[]>(() =>
    getSavedEduviaAccounts(),
  );
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const primary = accounts[0];
  const others = accounts.slice(1);

  if (!primary) {
    return (
      <Button
        className="w-full"
        variant="outline"
        size="lg"
        type="button"
        onClick={() => beginGoogleOAuth(intent)}
      >
        Continue with Google
      </Button>
    );
  }

  const handleForget = (email: string) => {
    const updated = removeSavedEduviaAccount(email);
    setAccounts(updated);
    if (updated.length === 0) {
      setIsDropdownOpen(false);
    }
  };

  const initials = `${primary.firstName[0] ?? ''}${primary.lastName[0] ?? ''}`.toUpperCase();

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 rounded-lg border bg-card p-2.5">
        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-3 text-left transition-opacity hover:opacity-85"
          onClick={() => beginGoogleOAuth(intent, primary.email)}
        >
          {primary.image ? (
            <img
              src={primary.image}
              alt={`${primary.firstName} ${primary.lastName}`}
              className="size-9 shrink-0 rounded-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
              {initials || primary.email[0]?.toUpperCase() || 'E'}
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">
              Continue as {primary.firstName} {primary.lastName}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {primary.email}
            </span>
          </span>
        </button>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-expanded={isDropdownOpen}
          aria-label="Choose a different Google account"
          onClick={() => setIsDropdownOpen((open) => !open)}
        >
          <ChevronDown
            className={`size-4 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`}
          />
        </Button>
      </div>

      {isDropdownOpen && (
        <div className="space-y-1 rounded-lg border bg-card p-1.5 shadow-sm">
          <div className="flex items-center justify-between rounded-md px-2 py-1 text-xs text-muted-foreground">
            <span>Saved on this browser</span>
            <button
              type="button"
              className="hover:text-foreground"
              onClick={() => handleForget(primary.email)}
            >
              Remove {primary.firstName}
            </button>
          </div>

          {others.map((account) => {
            const acctInitials =
              `${account.firstName[0] ?? ''}${account.lastName[0] ?? ''}`.toUpperCase();
            return (
              <div
                key={account.email}
                className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 hover:bg-muted/60"
              >
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  onClick={() => beginGoogleOAuth(intent, account.email)}
                >
                  {account.image ? (
                    <img
                      src={account.image}
                      alt={`${account.firstName} ${account.lastName}`}
                      className="size-7 shrink-0 rounded-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                      {acctInitials || account.email[0]?.toUpperCase() || 'E'}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium">
                      {account.firstName} {account.lastName}
                    </span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {account.email}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${account.email}`}
                  className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  onClick={() => handleForget(account.email)}
                >
                  <X className="size-3.5" />
                </button>
              </div>
            );
          })}

          <button
            type="button"
            className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-xs font-medium text-foreground hover:bg-muted/60"
            onClick={() => beginGoogleOAuth(intent)}
          >
            <UserPlus className="size-4 text-muted-foreground" />
            <span>Use another Google account</span>
          </button>
        </div>
      )}
    </div>
  );
}
