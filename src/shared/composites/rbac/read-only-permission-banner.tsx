import { Lock } from "lucide-react";
import { cn } from "cn";

interface ReadOnlyPermissionBannerProps {
  featureLabel?: string;
  message?: string;
  className?: string;
}

/**
 * Option C (Hybrid / Tiered Access) read-only indicator shown when a user has
 * view access to a feature/settings page but lacks manage/edit permissions.
 */
export function ReadOnlyPermissionBanner({
  featureLabel,
  message,
  className,
}: ReadOnlyPermissionBannerProps) {
  return (
    <div
      role="status"
      className={cn(
        "flex items-center gap-2.5 rounded-xl border border-border/70 bg-muted/50 px-3.5 py-2.5 text-xs text-muted-foreground",
        className,
      )}
    >
      <Lock className="size-3.5 shrink-0 text-muted-foreground" />
      <span>
        {message ??
          `View-only access${featureLabel ? ` for ${featureLabel}` : ""}. Contact your organization owner or administrator to request edit permissions.`}
      </span>
    </div>
  );
}
