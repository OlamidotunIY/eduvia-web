import { useContext, useMemo } from "react";
import { RbacReactContext } from "@/app/providers/rbac-provider";
import type {
  AppFeatureId,
  FeatureAccessContext,
  FeatureAccessResolution,
} from "@/shared/domain/rbac";

export function useFeatureAccess(): FeatureAccessContext {
  return useContext(RbacReactContext);
}

export function useFeature(featureId: AppFeatureId): FeatureAccessResolution {
  const access = useContext(RbacReactContext);
  return useMemo(() => access.getAccess(featureId), [access, featureId]);
}
