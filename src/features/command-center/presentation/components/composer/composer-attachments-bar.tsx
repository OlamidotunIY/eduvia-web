import { FileTextIcon, XIcon } from "lucide-react";
import type { ContextAttachment } from "@/shared/domain";
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@/shared/ui/attachment";
import { InputGroupAddon } from "@/shared/ui/input-group";
import { CONTEXT_CATEGORY_META } from "./composer-context-meta";
import type { ComposerFileAttachment } from "./composer-types";

interface ComposerAttachmentsBarProps {
  files: ComposerFileAttachment[];
  selectedContexts: ContextAttachment[];
  onRemoveFile: (fileId: string) => void;
  onRemoveContext: (ctx: ContextAttachment) => void;
}

/** Displays attached local files and Eduvia context entities inside the composer. */
export function ComposerAttachmentsBar({
  files,
  selectedContexts,
  onRemoveFile,
  onRemoveContext,
}: ComposerAttachmentsBarProps) {
  if (files.length === 0 && selectedContexts.length === 0) {
    return null;
  }

  return (
    <InputGroupAddon
      align="block-start"
      className="w-full px-3 pt-2.5 pb-0 flex-wrap gap-2"
    >
      {files.map((file) => (
        <Attachment key={file.id} size="xs" className="pr-1 max-w-56">
          <AttachmentMedia variant="icon">
            <FileTextIcon />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>{file.name}</AttachmentTitle>
          </AttachmentContent>
          <AttachmentActions>
            <AttachmentAction
              aria-label={`Remove ${file.name}`}
              onClick={() => onRemoveFile(file.id)}
            >
              <XIcon />
            </AttachmentAction>
          </AttachmentActions>
        </Attachment>
      ))}

      {selectedContexts.map((ctx) => {
        const meta = CONTEXT_CATEGORY_META[ctx.category];
        const Icon = meta.icon;
        return (
          <Attachment
            key={`${ctx.category}-${ctx.id}`}
            size="xs"
            className="pr-1 max-w-60"
          >
            <AttachmentMedia variant="icon">
              <Icon />
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>{ctx.label}</AttachmentTitle>
              <AttachmentDescription className="text-[10px] capitalize">
                {meta.label}
              </AttachmentDescription>
            </AttachmentContent>
            <AttachmentActions>
              <AttachmentAction
                aria-label={`Remove ${ctx.label}`}
                onClick={() => onRemoveContext(ctx)}
              >
                <XIcon />
              </AttachmentAction>
            </AttachmentActions>
          </Attachment>
        );
      })}
    </InputGroupAddon>
  );
}
