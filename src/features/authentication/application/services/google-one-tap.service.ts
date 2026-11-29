import { authApi } from '../../infrastructure/rest/auth.api';

interface GoogleAccountsIdApi {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
    use_fedcm_for_prompt?: boolean;
  }) => void;
  prompt: () => void;
  cancel: () => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsIdApi;
      };
    };
  }
}

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
let gsiLoadPromise: Promise<GoogleAccountsIdApi | null> | null = null;
let cachedClientId: string | null | undefined;

async function resolveGoogleClientId(): Promise<string | null> {
  const envClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  if (typeof envClientId === 'string' && envClientId.trim()) {
    return envClientId.trim();
  }
  if (cachedClientId !== undefined) return cachedClientId;
  try {
    const config = await authApi.getGoogleConfig();
    cachedClientId = config.clientId?.trim() || null;
  } catch {
    cachedClientId = null;
  }
  return cachedClientId;
}

function loadGoogleIdentityScript(): Promise<GoogleAccountsIdApi | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google.accounts.id);
  }
  if (gsiLoadPromise) return gsiLoadPromise;

  gsiLoadPromise = new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GSI_SCRIPT_SRC}"]`,
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google?.accounts?.id ?? null), {
        once: true,
      });
      existing.addEventListener('error', () => resolve(null), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google?.accounts?.id ?? null);
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
}

export async function startGoogleOneTap(onCredential: (idToken: string) => void): Promise<boolean> {
  const [clientId, gsi] = await Promise.all([
    resolveGoogleClientId(),
    loadGoogleIdentityScript(),
  ]);
  if (!clientId || !gsi) return false;

  gsi.initialize({
    client_id: clientId,
    callback: (response) => {
      if (response.credential) {
        onCredential(response.credential);
      }
    },
    auto_select: false,
    cancel_on_tap_outside: false,
    use_fedcm_for_prompt: true,
  });
  gsi.prompt();
  return true;
}

export function stopGoogleOneTap(): void {
  window.google?.accounts?.id?.cancel();
}
