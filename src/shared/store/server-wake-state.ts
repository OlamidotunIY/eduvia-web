import { create } from 'zustand';
import type { AxiosError } from 'axios';
import { API_BASE_URL } from '@/shared/constant/api-constant';

export interface ServerWakePayload {
  status?: string;
  project?: string;
  displayName?: string;
  ec2State?: string;
  retryAfterSeconds?: number;
  message?: string;
}

interface ServerWakeState {
  active: boolean;
  displayName: string;
  ec2State: string;
  startedAt: number | null;
  timedOut: boolean;
  attempt: number;
  retryNow: () => void;
  dismiss: () => void;
}

const POLL_INTERVAL_MS = 5000;
const MAX_WAIT_MS = 210_000; // 3.5 minutes safety cap

let activeWakePromise: Promise<boolean> | null = null;
let manualRetryResolver: (() => void) | null = null;

export function extractWakingPayload(error: unknown): ServerWakePayload | null {
  const axiosErr = error as AxiosError<ServerWakePayload> | undefined;
  const status = axiosErr?.response?.status;
  const data = axiosErr?.response?.data;

  if (status === 503 && data && typeof data === 'object' && data.status === 'waking') {
    return data;
  }

  // Also treat Cloudflare Tunnel 530 or boot-time 502 while already waking as waking
  if ((status === 530 || status === 502) && activeWakePromise !== null) {
    return { status: 'waking', ec2State: 'running', retryAfterSeconds: 5 };
  }

  return null;
}

function sleepOrManualRetry(ms: number): Promise<void> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      manualRetryResolver = null;
      resolve();
    }, ms);
    manualRetryResolver = () => {
      window.clearTimeout(timer);
      manualRetryResolver = null;
      resolve();
    };
  });
}

async function pollHealthUntilReady(): Promise<boolean> {
  const healthUrl = `${API_BASE_URL.replace(/\/+$/, '')}/health`;
  const startedAt = serverWakeStore.getState().startedAt ?? Date.now();

  while (true) {
    const elapsed = Date.now() - startedAt;
    if (elapsed >= MAX_WAIT_MS) {
      serverWakeStore.setState({ timedOut: true });
      // Wait until the user clicks "Retry now" (which resets startedAt & timedOut)
      await sleepOrManualRetry(60 * 60 * 1000);
      if (!serverWakeStore.getState().active) {
        return false;
      }
      continue;
    }

    const nextAttempt = serverWakeStore.getState().attempt + 1;
    serverWakeStore.setState({ attempt: nextAttempt });

    try {
      const res = await fetch(healthUrl, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });

      if (res.ok) {
        serverWakeStore.setState({ ec2State: 'ready' });
        // Brief pause so the user sees all 3 steps complete smoothly
        await new Promise((r) => window.setTimeout(r, 450));
        serverWakeStore.setState({
          active: false,
          startedAt: null,
          timedOut: false,
          attempt: 0,
        });
        return true;
      }

      if (res.status === 503) {
        const body = (await res.json().catch(() => null)) as ServerWakePayload | null;
        if (body?.ec2State) {
          serverWakeStore.setState({ ec2State: body.ec2State });
        }
      }
    } catch {
      // Transient network error while tunnel reconnects — keep polling.
    }

    await sleepOrManualRetry(POLL_INTERVAL_MS);
    if (!serverWakeStore.getState().active) {
      return false;
    }
  }
}

export function waitForServerReady(payload?: ServerWakePayload): Promise<boolean> {
  const now = Date.now();
  const current = serverWakeStore.getState();

  serverWakeStore.setState({
    active: true,
    displayName: payload?.displayName ?? current.displayName ?? 'Eduvia',
    ec2State: payload?.ec2State ?? current.ec2State ?? 'starting',
    startedAt: current.startedAt ?? now,
    timedOut: false,
  });

  if (!activeWakePromise) {
    activeWakePromise = pollHealthUntilReady().finally(() => {
      activeWakePromise = null;
    });
  }

  return activeWakePromise;
}

export const serverWakeStore = create<ServerWakeState>((set) => ({
  active: false,
  displayName: 'Eduvia',
  ec2State: 'starting',
  startedAt: null,
  timedOut: false,
  attempt: 0,
  retryNow: () => {
    set({ startedAt: Date.now(), timedOut: false });
    manualRetryResolver?.();
  },
  dismiss: () => {
    set({ active: false, startedAt: null, timedOut: false, attempt: 0 });
    manualRetryResolver?.();
  },
}));
