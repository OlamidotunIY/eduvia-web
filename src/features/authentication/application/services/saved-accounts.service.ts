export interface SavedEduviaAccount {
  email: string;
  firstName: string;
  lastName: string;
  image: string | null;
  lastUsedAt: number;
}

const STORAGE_KEY = 'eduvia.saved_accounts.v1';
const MAX_SAVED_ACCOUNTS = 5;

export function getSavedEduviaAccounts(): SavedEduviaAccount[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SavedEduviaAccount =>
          Boolean(item) &&
          typeof item.email === 'string' &&
          typeof item.firstName === 'string' &&
          typeof item.lastName === 'string',
      )
      .sort((a, b) => (b.lastUsedAt ?? 0) - (a.lastUsedAt ?? 0));
  } catch {
    return [];
  }
}

export function saveEduviaAccountHint(account: {
  email: string;
  firstName: string;
  lastName: string;
  image: string | null;
}): void {
  if (typeof window === 'undefined' || !account.email) return;
  const normalizedEmail = account.email.trim().toLowerCase();
  const next: SavedEduviaAccount = {
    email: normalizedEmail,
    firstName: account.firstName,
    lastName: account.lastName,
    image: account.image ?? null,
    lastUsedAt: Date.now(),
  };

  const existing = getSavedEduviaAccounts().filter(
    (item) => item.email.toLowerCase() !== normalizedEmail,
  );
  const updated = [next, ...existing].slice(0, MAX_SAVED_ACCOUNTS);

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function removeSavedEduviaAccount(email: string): SavedEduviaAccount[] {
  if (typeof window === 'undefined') return [];
  const normalizedEmail = email.trim().toLowerCase();
  const updated = getSavedEduviaAccounts().filter(
    (item) => item.email.toLowerCase() !== normalizedEmail,
  );
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
  return updated;
}
