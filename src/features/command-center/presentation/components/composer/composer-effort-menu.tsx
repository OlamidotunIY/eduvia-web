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

const EFFORT_OPTIONS: Array<{ id: AiEffortLevel; name: string }> = [
  { id: "low", name: "Low" },
  { id: "medium", name: "Medium" },
  { id: "high", name: "High" },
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
  const currentEffort =
    EFFORT_OPTIONS.find((item) => item.id === effort) ?? EFFORT_OPTIONS[1];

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
      <DropdownMenuContent side="top" align="start" className="w-40">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Effort</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={effort}
            onValueChange={(value) => onEffortChange(value as AiEffortLevel)}
          >
            {EFFORT_OPTIONS.map((item) => (
              <DropdownMenuRadioItem key={item.id} value={item.id}>
                {item.name}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
