import { useState } from "react";
import {
  CheckIcon,
  CopyIcon,
  Share2Icon,
  ThumbsDownIcon,
  ThumbsUpIcon,
  Volume2Icon,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { MessageFooter } from "@/shared/ui/message";
import { cn } from "cn";

interface ChatAiResponseFooterProps {
  content: string;
  onSpeak?: () => void;
  onFeedback?: (rating: "up" | "down" | null) => void;
}

/** Shared AI assistant message footer with Copy, Thumbs Up/Down, Share, and optional Read Aloud. */
export function ChatAiResponseFooter({
  content,
  onSpeak,
  onFeedback,
}: ChatAiResponseFooterProps) {
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const [rating, setRating] = useState<"up" | "down" | null>(null);

  const handleCopy = () => {
    void navigator.clipboard.writeText(content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleShare = async () => {
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ text: content });
      } else {
        await navigator.clipboard.writeText(content);
      }
      setShared(true);
      window.setTimeout(() => setShared(false), 1800);
    } catch {
      // Ignore cancelled share sheets
    }
  };

  const toggleRating = (next: "up" | "down") => {
    const resolved = rating === next ? null : next;
    setRating(resolved);
    onFeedback?.(resolved);
  };

  return (
    <MessageFooter className="gap-1 px-0 pt-0.5">
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={copied ? "Copied" : "Copy"}
        title={copied ? "Copied" : "Copy"}
        onClick={handleCopy}
      >
        {copied ? (
          <CheckIcon className="size-3.5 text-primary" />
        ) : (
          <CopyIcon className="size-3.5" />
        )}
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label="Like"
        title="Like"
        aria-pressed={rating === "up"}
        className={cn(rating === "up" && "text-primary bg-primary/10")}
        onClick={() => toggleRating("up")}
      >
        <ThumbsUpIcon className="size-3.5" />
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label="Dislike"
        title="Dislike"
        aria-pressed={rating === "down"}
        className={cn(
          rating === "down" && "text-destructive bg-destructive/10",
        )}
        onClick={() => toggleRating("down")}
      >
        <ThumbsDownIcon className="size-3.5" />
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={shared ? "Link/response copied" : "Share"}
        title={shared ? "Shared" : "Share"}
        onClick={() => void handleShare()}
      >
        {shared ? (
          <CheckIcon className="size-3.5 text-primary" />
        ) : (
          <Share2Icon className="size-3.5" />
        )}
      </Button>

      {onSpeak && (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Read aloud"
          title="Read aloud"
          onClick={onSpeak}
        >
          <Volume2Icon className="size-3.5" />
        </Button>
      )}
    </MessageFooter>
  );
}
