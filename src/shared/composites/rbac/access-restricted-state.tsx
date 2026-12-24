import { ShieldAlert } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/shared/ui/button";
import { useFeatureAccess } from "./use-feature-access";

interface AccessRestrictedStateProps {
  title?: string;
  description?: string;
  featureLabel?: string;
}

export function AccessRestrictedState({
  title,
  description,
  featureLabel,
}: AccessRestrictedStateProps) {
  const navigate = useNavigate();
  const access = useFeatureAccess();
  const roleName = access.activeRoleName;

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground mb-4">
        <ShieldAlert className="size-6" />
      </div>
      <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">
        {title ?? "Access Restricted"}
      </h2>
      <p className="mt-1.5 max-w-md text-xs sm:text-sm text-muted-foreground leading-relaxed">
        {description ??
          `Your current role${roleName ? ` (${roleName})` : ""} does not include access to ${featureLabel ?? "this workspace section"}. Contact your organization owner if you need access.`}
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-5"
        onClick={() => navigate(access.getFirstAccessibleRoute(), { replace: true })}
      >
        Return to Workspace
      </Button>
    </div>
  );
}
