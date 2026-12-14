import { APP_ROUTES, parentInviteRoute } from "@/shared/constant/routes.constants";
import { isOnboardingComplete, type CurrentUserBootstrap } from "@/shared/domain";
import { parentInviteStore } from "@/shared/store";

const RETURN_TO_STORAGE_KEY = "eduvia:auth-return-to";
const PREFERRED_ROLE_STORAGE_KEY = "eduvia:auth-preferred-role";
const AUTH_MODE_STORAGE_KEY = "eduvia:auth-mode";

const SIGNUP_COUNTRY_STORAGE_KEY = "eduvia_signup_country";

const DISALLOWED_RETURN_PREFIXES = [
  "/login",
  "/signup",
  "/register",
  "/forgot-password",
  APP_ROUTES.VERIFY_EMAIL,
  APP_ROUTES.AUTH_CALLBACK,
  APP_ROUTES.CALLBACK,
  APP_ROUTES.ONBOARDING,
];

export type PreferredOnboardingRole = "teacher" | "parent";
export type AuthFlowMode = "default" | "student" | "create_org";

export function sanitizeReturnToPath(path: string | null | undefined): string | null {
  if (!path || typeof path !== "string") return null;
  const trimmed = path.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  if (
    DISALLOWED_RETURN_PREFIXES.some(
      (prefix) => trimmed === prefix || trimmed.startsWith(`${prefix}?`),
    )
  ) {
    return null;
  }
  return trimmed;
}

export function saveAuthReturnTo(path: string | null | undefined): void {
  if (typeof window === "undefined") return;
  const clean = sanitizeReturnToPath(path);
  try {
    if (clean) {
      window.sessionStorage.setItem(RETURN_TO_STORAGE_KEY, clean);
    } else {
      window.sessionStorage.removeItem(RETURN_TO_STORAGE_KEY);
    }
  } catch {
    // ignore storage failures
  }
}

export function peekAuthReturnTo(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return sanitizeReturnToPath(window.sessionStorage.getItem(RETURN_TO_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function consumeAuthReturnTo(): string | null {
  const value = peekAuthReturnTo();
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(RETURN_TO_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return value;
}

export function savePreferredOnboardingRole(
  role: PreferredOnboardingRole | null,
): void {
  if (typeof window === "undefined") return;
  try {
    if (role) {
      window.sessionStorage.setItem(PREFERRED_ROLE_STORAGE_KEY, role);
    } else {
      window.sessionStorage.removeItem(PREFERRED_ROLE_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export function consumePreferredOnboardingRole(): PreferredOnboardingRole | null {
  if (typeof window === "undefined") return null;
  try {
    const val = window.sessionStorage.getItem(PREFERRED_ROLE_STORAGE_KEY);
    window.sessionStorage.removeItem(PREFERRED_ROLE_STORAGE_KEY);
    return val === "teacher" || val === "parent" ? val : null;
  } catch {
    return null;
  }
}

export function saveAuthFlowMode(mode: AuthFlowMode | null): void {
  if (typeof window === "undefined") return;
  try {
    if (mode && mode !== "default") {
      window.sessionStorage.setItem(AUTH_MODE_STORAGE_KEY, mode);
    } else {
      window.sessionStorage.removeItem(AUTH_MODE_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export function consumeAuthFlowMode(): AuthFlowMode {
  if (typeof window === "undefined") return "default";
  try {
    const val = window.sessionStorage.getItem(AUTH_MODE_STORAGE_KEY);
    window.sessionStorage.removeItem(AUTH_MODE_STORAGE_KEY);
    if (val === "student" || val === "create_org") return val;
    return "default";
  } catch {
    return "default";
  }
}

export function saveSignupCountry(country: string | null | undefined): void {
  const normalized = country?.trim().toUpperCase();
  if (!normalized || normalized.length !== 2) {
    sessionStorage.removeItem(SIGNUP_COUNTRY_STORAGE_KEY);
    return;
  }
  sessionStorage.setItem(SIGNUP_COUNTRY_STORAGE_KEY, normalized);
}

export function getSignupCountry(): string | null {
  const raw = sessionStorage.getItem(SIGNUP_COUNTRY_STORAGE_KEY)?.trim().toUpperCase();
  if (!raw || raw.length !== 2) {
    return null;
  }
  return raw;
}

export function clearSignupCountry(): void {
  sessionStorage.removeItem(SIGNUP_COUNTRY_STORAGE_KEY);
}

export function resolveDefaultLandingRoute(
  user: CurrentUserBootstrap | null | undefined,
): string {
  const userType = user?.user.userType;
  if (userType === "student" || userType === "admin") {
    return APP_ROUTES.DASHBOARD;
  }
  if (userType === "parent" || userType === "teacher") {
    return APP_ROUTES.MARKETPLACE_SUBJECTS;
  }
  return APP_ROUTES.LOGIN;
}

export function resolvePostAuthDestination(
  user: CurrentUserBootstrap | null | undefined,
  explicitReturnTo?: string | null,
): string {
  const pendingInviteToken = parentInviteStore.getState().pendingToken;
  if (pendingInviteToken) {
    return parentInviteRoute(pendingInviteToken);
  }

  if (user && !isOnboardingComplete(user)) {
    if (explicitReturnTo) {
      saveAuthReturnTo(explicitReturnTo);
    }
    return APP_ROUTES.ONBOARDING;
  }

  const userType = user?.user.userType;
  // Students never enter Marketplace Mode; route them straight to Dashboard Mode.
  if (userType === "student" || userType === "admin") {
    consumeAuthReturnTo();
    consumePreferredOnboardingRole();
    consumeAuthFlowMode();
    return APP_ROUTES.DASHBOARD;
  }

  const flowMode = consumeAuthFlowMode();
  const returnTo = sanitizeReturnToPath(explicitReturnTo) ?? consumeAuthReturnTo();
  if (returnTo) {
    return returnTo;
  }

  if (flowMode === "create_org") {
    return APP_ROUTES.ONBOARDING_CREATE_ORGANIZATION;
  }

  return resolveDefaultLandingRoute(user);
}
