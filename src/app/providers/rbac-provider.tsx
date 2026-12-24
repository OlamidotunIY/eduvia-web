import { createContext, useMemo, type ReactNode } from "react";
import { FeatureAccessContext } from "@/shared/domain/rbac";
import { sessionStore } from "@/shared/store";

export const RbacReactContext = createContext<FeatureAccessContext>(
  FeatureAccessContext.fromBootstrap(null),
);

/**
 * Global feature-aware RBAC provider. Subscribes to `sessionStore.currentUser`
 * so the entire frontend automatically adjusts whenever a user logs in,
 * logs out, refreshes `/me`, or switches organizations.
 */
export function RbacProvider({ children }: { children: ReactNode }) {
  const currentUser = sessionStore((state) => state.currentUser);
  const accessContext = useMemo(
    () => FeatureAccessContext.fromBootstrap(currentUser),
    [currentUser],
  );

  return (
    <RbacReactContext.Provider value={accessContext}>
      {children}
    </RbacReactContext.Provider>
  );
}
