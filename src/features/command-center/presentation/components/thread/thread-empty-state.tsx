import { Sparkles } from "lucide-react";
import type { QuickCommandPrompt } from "./quick-prompts";

interface ThreadEmptyStateProps {
  quickPrompts: QuickCommandPrompt[];
  onSelectPrompt: (prompt: QuickCommandPrompt, runImmediately: boolean) => void;
}

export function ThreadEmptyState({
  quickPrompts,
  onSelectPrompt,
}: ThreadEmptyStateProps) {
  return (
    <div className="py-10 sm:py-16 flex flex-col items-center justify-center text-center animate-in fade-in-50 duration-200">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20 shadow-2xs mb-4">
        <Sparkles className="size-6" />
      </div>
      <h2 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-foreground">
        How can Eduvia assist your teaching today?
      </h2>
      <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground max-w-lg">
        Orchestrate lesson board decks, balance assessment questions, or draft
        comprehensive parent progress digests.
      </p>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full text-left">
        {quickPrompts.map((qp) => (
          <button
            key={qp.id}
            type="button"
            onClick={() => onSelectPrompt(qp, false)}
            className="flex flex-col items-start p-3.5 sm:p-4 rounded-xl border border-border/60 hover:border-primary/40 hover:bg-muted/40 transition-colors group cursor-pointer shadow-2xs"
          >
            <span className="text-xs sm:text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
              {qp.title}
            </span>
            <span className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
              {qp.description}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
