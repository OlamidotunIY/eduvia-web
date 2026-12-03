import { AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { useTeacherPlansDialog } from "@/shared/store";
import { Button } from "@/shared/ui/button";

interface DrawerUpgradeGateProps {
  onClose: () => void;
}

export function DrawerUpgradeGate({ onClose }: DrawerUpgradeGateProps) {
  const navigate = useNavigate();

  return (
    <div className="space-y-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs">
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">
            Upgrade required for AI Orchestration
          </p>
          <p className="leading-relaxed text-muted-foreground">
            Your organization is currently on the Free plan. Upgrade your plan
            to use the Ask AI orchestration drawer across workspace pages, or
            use the Command Center for basic AI questions.
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 pt-1">
        <Button
          type="button"
          size="sm"
          onClick={() => {
            onClose();
            useTeacherPlansDialog.getState().open();
          }}
        >
          Upgrade plan
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            onClose();
            navigate(APP_ROUTES.COMMAND_CENTER);
          }}
        >
          Open Command Center
        </Button>
      </div>
    </div>
  );
}
