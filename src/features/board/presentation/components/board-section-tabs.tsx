import { Plus, X } from "lucide-react";
import type { BoardSection } from "@/shared/domain";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

interface BoardSectionTabsProps {
  sections: BoardSection[];
  activeSectionId: string | null;
  canManageBoard: boolean;
  onSelectSection: (sectionId: string | null) => void;
  onAddSection: () => void;
  onRemoveSection?: (sectionId: string) => void;
}

export function BoardSectionTabs({
  sections,
  activeSectionId,
  canManageBoard,
  onSelectSection,
  onAddSection,
  onRemoveSection,
}: BoardSectionTabsProps) {
  return (
    <div className="flex items-center gap-1 overflow-x-auto border-b border-border/60 bg-background/80 px-3 py-1.5 text-xs">
      <button
        type="button"
        onClick={() => onSelectSection(null)}
        className={cn(
          "shrink-0 rounded-lg px-2.5 py-1 font-medium transition-colors cursor-pointer",
          activeSectionId === null
            ? "bg-primary/12 text-foreground"
            : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
        )}
      >
        Main Canvas
      </button>

      {sections.map((section, idx) => {
        const isActive = activeSectionId === section.id;
        return (
          <div
            key={section.id}
            className={cn(
              "group inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 font-medium transition-colors",
              isActive
                ? "bg-primary/12 text-foreground"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
            )}
          >
            <button
              type="button"
              onClick={() => onSelectSection(section.id)}
              className="truncate max-w-36 cursor-pointer"
            >
              {section.content?.trim().slice(0, 24) || `Section ${idx + 1}`}
            </button>
            {canManageBoard && onRemoveSection ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveSection(section.id);
                }}
                aria-label="Remove section"
                className="opacity-0 group-hover:opacity-100 rounded p-0.5 hover:bg-destructive/15 hover:text-destructive transition-opacity cursor-pointer"
              >
                <X className="size-3" />
              </button>
            ) : null}
          </div>
        );
      })}

      {canManageBoard ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={onAddSection}
          title="Add board section"
          aria-label="Add board section"
          className="size-6 shrink-0 rounded-md text-muted-foreground"
        >
          <Plus className="size-3.5" />
        </Button>
      ) : null}
    </div>
  );
}
