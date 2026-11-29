import { CheckIcon, CheckCheckIcon, RefreshCcwIcon } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { MessageFooter } from "@/shared/ui/message";
import type { MessageDeliveryStatus } from "@/shared/domain";

interface ChatDeliveryFooterProps {
  timestamp?: string;
  status?: MessageDeliveryStatus;
  errorLabel?: string | null;
  onRetry?: () => void;
  showStatusIcon?: boolean;
}

/** Shared outgoing/incoming message footer displaying timestamp, delivery checks, or retry controls. */
export function ChatDeliveryFooter({
  timestamp,
  status,
  errorLabel,
  onRetry,
  showStatusIcon = true,
}: ChatDeliveryFooterProps) {
  if (errorLabel) {
    return (
      <MessageFooter className="gap-2">
        <span className="font-normal text-destructive">{errorLabel}</span>
        {onRetry && (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            title="Retry"
            aria-label="Retry"
            onClick={onRetry}
          >
            <RefreshCcwIcon className="size-3.5" />
          </Button>
        )}
      </MessageFooter>
    );
  }

  if (!timestamp && !showStatusIcon) return null;

  const resolvedStatus: MessageDeliveryStatus = status ?? "sent";

  return (
    <MessageFooter className="gap-1.5 text-[11px] font-normal text-muted-foreground">
      {timestamp && <span>{timestamp}</span>}
      {showStatusIcon &&
        (resolvedStatus === "sent" ? (
          <CheckIcon
            className="size-3.5 text-muted-foreground"
            aria-label="Sent"
          />
        ) : resolvedStatus === "delivered" ? (
          <CheckCheckIcon
            className="size-3.5 text-muted-foreground"
            aria-label="Delivered"
          />
        ) : (
          <CheckCheckIcon
            className="size-3.5 text-primary"
            aria-label="Read"
          />
        ))}
    </MessageFooter>
  );
}
