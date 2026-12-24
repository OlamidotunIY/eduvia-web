import type { ReactNode } from "react";
import type { AppFeatureId } from "@/shared/domain/rbac";
import { useFeature } from "./use-feature-access";

interface FeatureGateProps {
  feature: AppFeatureId;
  action?: "view" | "manage";
  /**
   * Option C modes:
   * - `hide`: removes the element completely when unauthorized (default for nav/destructive buttons)
   * - `disable`: renders children inside a non-interactive, muted wrapper with tooltip hint
   */
  mode?: "hide" | "disable";
  disabledHint?: string;
  fallback?: ReactNode;
  children: ReactNode;
}

export function FeatureGate({
  feature,
  action = "view",
  mode = "hide",
  disabledHint,
  fallback = null,
  children,
}: FeatureGateProps) {
  const access = useFeature(feature);
  const allowed = action === "manage" ? access.canManage : access.canView;

  if (allowed) {
    return <>{children}</>;
  }

  if (mode === "disable") {
    return (
      <div
        aria-disabled="true"
        title={
          disabledHint ??
          `You do not have permission to ${action === "manage" ? "modify" : "access"} ${access.label}.`
        }
        className="pointer-events-none select-none opacity-55"
      >
        {children}
      </div>
    );
  }

  return <>{fallback}</>;
}
