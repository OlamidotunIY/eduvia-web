import type { ReactNode } from "react";
import type { AppFeatureId } from "@/shared/domain/rbac";
import { useFeature } from "./use-feature-access";
import { AccessRestrictedState } from "./access-restricted-state";

interface FeatureRouteGuardProps {
  feature: AppFeatureId;
  children: ReactNode;
}

/**
 * Centralized route-level RBAC guard used in `workspace.routes.tsx` so pages
 * never duplicate access checks individually.
 */
export function FeatureRouteGuard({
  feature,
  children,
}: FeatureRouteGuardProps) {
  const access = useFeature(feature);

  if (!access.canView) {
    return <AccessRestrictedState featureLabel={access.label} />;
  }

  return <>{children}</>;
}
