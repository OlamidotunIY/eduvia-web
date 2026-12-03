import * as React from "react";
import {
  CheckIcon,
  CopyIcon,
  RefreshCcwIcon,
  Share2Icon,
  ThumbsDownIcon,
  ThumbsUpIcon,
  Volume2Icon,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { MessageFooter } from "@/shared/ui/message";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/shared/ui/tooltip";

interface MessageActionProps extends React.ComponentProps<typeof Button> {
  label: string;
}

export function MessageAction({
  label,
  children,
  ...props
}: MessageActionProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            {...props}
          >
            {children}
          </Button>
        }
      />
      <TooltipContent>
        <p>{label}</p>
      </TooltipContent>
    </Tooltip>
  );
}

interface ChatAiResponseFooterProps {
  content: string;
  onSpeak?: () => void;
  onRetry?: () => void;
  onFeedback?: (rating: "like" | "dislike" | null) => void;
}

/** Shared AI assistant message footer with Copy, Like/Dislike, Retry, Share, and Read Aloud. */
export function ChatAiResponseFooter({
  content,
  onSpeak,
  onRetry,
  onFeedback,
}: ChatAiResponseFooterProps) {
  const [copied, setCopied] = React.useState(false);
  const [shared, setShared] = React.useState(false);
  const [feedback, setFeedback] = React.useState<"like" | "dislike" | null>(
    null,
  );

  React.useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  React.useEffect(() => {
    if (!shared) return;
    const timeout = window.setTimeout(() => setShared(false), 2000);
    return () => window.clearTimeout(timeout);
  }, [shared]);

  const handleCopy = () => {
    void navigator.clipboard.writeText(content);
    setCopied(true);
  };

  const handleShare = async () => {
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ text: content });
      } else {
        await navigator.clipboard.writeText(content);
      }
      setShared(true);
    } catch {
      // Ignore cancelled share sheets
    }
  };

  const toggleFeedback = (next: "like" | "dislike") => {
    const resolved = feedback === next ? null : next;
    setFeedback(resolved);
    onFeedback?.(resolved);
  };

  return (
    <TooltipProvider delay={200}>
      <MessageFooter className="px-0">
        <MessageAction
          label={copied ? "Copied" : "Copy"}
          onClick={handleCopy}
        >
          {copied ? <CheckIcon className="size-3.5" /> : <CopyIcon className="size-3.5" />}
        </MessageAction>

        <MessageAction
          label="Good response"
          aria-pressed={feedback === "like"}
          onClick={() => toggleFeedback("like")}
        >
          <ThumbsUpIcon
            className={
              feedback === "like" ? "size-3.5 fill-current" : "size-3.5"
            }
          />
        </MessageAction>

        <MessageAction
          label="Bad response"
          aria-pressed={feedback === "dislike"}
          onClick={() => toggleFeedback("dislike")}
        >
          <ThumbsDownIcon
            className={
              feedback === "dislike" ? "size-3.5 fill-current" : "size-3.5"
            }
          />
        </MessageAction>

        {onRetry && (
          <MessageAction label="Retry" onClick={onRetry}>
            <RefreshCcwIcon className="size-3.5" />
          </MessageAction>
        )}

        <MessageAction
          label={shared ? "Shared" : "Share"}
          onClick={() => void handleShare()}
        >
          {shared ? <CheckIcon className="size-3.5" /> : <Share2Icon className="size-3.5" />}
        </MessageAction>

        {onSpeak && (
          <MessageAction label="Read aloud" onClick={onSpeak}>
            <Volume2Icon className="size-3.5" />
          </MessageAction>
        )}
      </MessageFooter>
    </TooltipProvider>
  );
}
