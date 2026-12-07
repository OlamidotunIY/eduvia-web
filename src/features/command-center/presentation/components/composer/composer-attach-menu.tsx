import { AtSignIcon, PaperclipIcon, PlusIcon } from "lucide-react";
import type { ContextAttachment } from "@/shared/domain";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { InputGroupButton } from "@/shared/ui/input-group";
import { ComposerContextSubmenu } from "./composer-context-submenu";

interface ComposerAttachMenuProps {
  orgId?: string;
  selectedContexts: ContextAttachment[];
  onPickFiles: () => void;
  onToggleContext: (ctx: ContextAttachment) => void;
}

/** Upward popup menu on `+` for attaching local files or Eduvia contexts. */
export function ComposerAttachMenu({
  orgId,
  selectedContexts,
  onPickFiles,
  onToggleContext,
}: ComposerAttachMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <InputGroupButton
            type="button"
            variant="ghost"
            size="icon-sm"
            className="size-9 rounded-full"
            aria-label="Add file or context"
          />
        }
      >
        <PlusIcon className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-48">
        <DropdownMenuItem onClick={onPickFiles} className="gap-2">
          <PaperclipIcon className="size-4 text-muted-foreground" />
          <span>File</span>
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="gap-2">
            <AtSignIcon className="size-4 text-muted-foreground" />
            <span>Context</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-48">
            <ComposerContextSubmenu
              orgId={orgId}
              selectedContexts={selectedContexts}
              onToggleContext={onToggleContext}
            />
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
