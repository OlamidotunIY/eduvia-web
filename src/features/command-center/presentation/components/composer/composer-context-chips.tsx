import { AtSign, X } from "lucide-react";
import type { ContextAttachment } from "@/shared/domain";

interface ComposerContextChipsProps {
  selectedContexts: ContextAttachment[];
  onRemoveContext: (ctx: ContextAttachment) => void;
}

export function ComposerContextChips({
  selectedContexts,
  onRemoveContext,
}: ComposerContextChipsProps) {
  if (selectedContexts.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5 px-3 pt-2">
      {selectedContexts.map((ctx) => (
        <span
          key={ctx.id}
          className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"
        >
          <AtSign className="size-2.5" />
          <span>{ctx.label}</span>
          <button
            type="button"
            onClick={() => onRemoveContext(ctx)}
            aria-label={`Remove ${ctx.label}`}
            className="hover:text-foreground ml-0.5 cursor-pointer"
          >
            <X className="size-2.5" />
          </button>
        </span>
      ))}
    </div>
  );
}
