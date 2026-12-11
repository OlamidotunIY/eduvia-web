import { ChevronDownIcon } from "lucide-react";
import type { AiEffortLevel } from "@/shared/domain";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { InputGroupButton } from "@/shared/ui/input-group";

const IS_DEV_MODE = import.meta.env.DEV;

const EFFORT_OPTIONS: Array<{
  id: AiEffortLevel;
  name: string;
  description: string;
}> = [
  { id: "low", name: "Low", description: "Free models" },
  { id: "medium", name: "Medium", description: "Balanced models" },
  { id: "high", name: "High", description: "Flagship models" },
  { id: "auto", name: "Auto", description: "Based on task difficulty" },
];

interface ComposerEffortMenuProps {
  effort: AiEffortLevel;
  onEffortChange: (effort: AiEffortLevel) => void;
}

/** Reasoning effort selector matching the PromptInputDemo dropdown pattern. */
export function ComposerEffortMenu({
  effort,
  onEffortChange,
}: ComposerEffortMenuProps) {
  const effectiveEffort: AiEffortLevel = IS_DEV_MODE ? "low" : effort;
  const currentEffort =
    EFFORT_OPTIONS.find((item) => item.id === effectiveEffort) ??
    EFFORT_OPTIONS[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <InputGroupButton
            type="button"
            variant="ghost"
            size="sm"
            className="h-9 gap-1.5 px-2.5 text-sm text-muted-foreground hover:text-foreground"
            aria-label={`Effort level: ${currentEffort.name}`}
          />
        }
      >
        <span>{currentEffort.name}</span>
        <ChevronDownIcon className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-52">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center justify-between">
            <span>Effort</span>
            {IS_DEV_MODE && (
              <span className="text-[10px] font-normal text-muted-foreground">
                Dev: Low only
              </span>
            )}
          </DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={effectiveEffort}
            onValueChange={(value) => {
              if (IS_DEV_MODE && value !== "low") return;
              onEffortChange(value as AiEffortLevel);
            }}
          >
            {EFFORT_OPTIONS.map((item) => {
              const disabled = IS_DEV_MODE && item.id !== "low";
              return (
                <DropdownMenuRadioItem
                  key={item.id}
                  value={item.id}
                  disabled={disabled}
                >
                  <div className="flex flex-col">
                    <span>{item.name}</span>
                    <span className="text-[11px] text-muted-foreground">
                      {item.description}
                    </span>
                  </div>
                </DropdownMenuRadioItem>
              );
            })}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
