import { AlertTriangle } from "lucide-react";
import { useTeacherPlansDialog } from "@/shared/store";
import { Button } from "@/shared/ui/button";

interface CommandCenterNoticeBannerProps {
  message: string | null;
}

export function CommandCenterNoticeBanner({
  message,
}: CommandCenterNoticeBannerProps) {
  if (!message) return null;

  return (
    <div className="mx-4 mt-3 flex items-center justify-between gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs">
      <div className="flex items-center gap-2">
        <AlertTriangle className="size-4 shrink-0 text-amber-500" />
        <span>{message}</span>
      </div>
      <Button
        type="button"
        size="xs"
        variant="outline"
        onClick={() => useTeacherPlansDialog.getState().open()}
      >
        Upgrade plan
      </Button>
    </div>
  );
}
