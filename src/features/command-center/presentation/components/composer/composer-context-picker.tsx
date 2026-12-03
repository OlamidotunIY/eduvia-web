import { Check, X } from "lucide-react";
import { cn } from "cn";
import type { ContextAttachment } from "@/shared/domain";
import { AVAILABLE_CONTEXTS } from "./composer-context-options";

interface ComposerContextPickerProps {
  selectedContexts: ContextAttachment[];
  onToggleContext: (ctx: ContextAttachment) => void;
  onClose: () => void;
}

export function ComposerContextPicker({
  selectedContexts,
  onToggleContext,
  onClose,
}: ComposerContextPickerProps) {
  return (
    <div
      role="region"
      aria-label="Scope AI to Eduvia context"
      className="border-b border-border/40 bg-muted/30 p-2 flex flex-wrap items-center gap-1.5 animate-in fade-in-50 duration-150"
    >
      <span className="mr-1 text-xs font-semibold text-muted-foreground">
        Attach Context:
      </span>
      {AVAILABLE_CONTEXTS.map((ctx) => {
        const selected = selectedContexts.some((c) => c.id === ctx.id);
        return (
          <button
            key={ctx.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onToggleContext(ctx)}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors cursor-pointer",
              selected
                ? "border-primary/50 bg-primary/15 text-primary"
                : "border-border/50 bg-background/60 text-muted-foreground hover:text-foreground",
            )}
          >
            {selected && <Check className="size-3" />}
            <span>{ctx.label}</span>
          </button>
        );
      })}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close context picker"
        className="ml-auto flex size-6 items-center justify-center rounded-md text-muted-foreground hover:text-foreground cursor-pointer"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
}
