import { useForm } from "@tanstack/react-form";
import { ArrowUpIcon, Loader2Icon, MicIcon, SquareIcon } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import { cn } from "cn";
import type {
  AiAttachmentDto,
  UiContextSnapshotDto,
} from "@/shared/api/generated";
import { VoiceVisualizer } from "@/shared/composites/ai";
import type { AiEffortLevel, ContextAttachment } from "@/shared/domain";
import { useVoiceDictation } from "@/shared/hooks";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
} from "@/shared/ui/input-group";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/shared/ui/tooltip";
import { ComposerAttachMenu } from "./composer-attach-menu";
import { ComposerAttachmentsBar } from "./composer-attachments-bar";
import { ComposerContextMeter } from "./composer-context-meter";
import { ComposerEffortMenu } from "./composer-effort-menu";
import {
  readFilesToAttachments,
  type ComposerFileAttachment,
} from "./composer-types";

interface CommandCenterComposerProps {
  orgId?: string;
  uiContext: UiContextSnapshotDto;
  effort: AiEffortLevel;
  selectedContexts: ContextAttachment[];
  isGenerating?: boolean;
  prefillPrompt?: { id: number; text: string } | null;
  onEffortChange: (effort: AiEffortLevel) => void;
  onToggleContext: (ctx: ContextAttachment) => void;
  onSend: (text: string, attachments?: AiAttachmentDto[]) => void;
  onStop?: () => void;
  onNoticeError: (message: string | null) => void;
  onHeightChange?: (height: number) => void;
  /** "page" renders the floating Command Center bar; "drawer" renders a compact inline footer for side drawers. */
  variant?: "page" | "drawer";
}

const COMPOSER_MAX_HEIGHT_PX = 420;
const DRAWER_COMPOSER_MAX_HEIGHT_PX = 180;

/** Command Center prompt composer built on shadcn InputGroup primitives. */
export function CommandCenterComposer({
  orgId,
  uiContext,
  effort,
  selectedContexts,
  isGenerating = false,
  prefillPrompt,
  onEffortChange,
  onToggleContext,
  onSend,
  onStop,
  onNoticeError,
  onHeightChange,
  variant = "page",
}: CommandCenterComposerProps) {
  const isDrawer = variant === "drawer";
  const maxHeightPx = isDrawer
    ? DRAWER_COMPOSER_MAX_HEIGHT_PX
    : COMPOSER_MAX_HEIGHT_PX;
  const [files, setFiles] = useState<ComposerFileAttachment[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const draftBeforeDictationRef = useRef("");

  const {
    isDictating: isVoiceActive,
    isTranscribing,
    recordingSeconds,
    mediaRecorder,
    startDictation,
    stopDictation,
  } = useVoiceDictation();
  const isVoiceLocked = isVoiceActive || isTranscribing;

  const form = useForm({
    defaultValues: { prompt: "" },
    onSubmit: ({ value, formApi }) => {
      const trimmed = value.prompt.trim();
      if (!trimmed || isGenerating) return;
      const payloadAttachments: AiAttachmentDto[] = files.map(
        ({ name, mimeType, sizeBytes, textContent }) => ({
          name,
          ...(mimeType ? { mimeType } : {}),
          ...(sizeBytes !== undefined ? { sizeBytes } : {}),
          ...(textContent ? { textContent } : {}),
        }),
      );
      formApi.reset();
      setFiles([]);
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
      onSend(
        trimmed,
        payloadAttachments.length > 0 ? payloadAttachments : undefined,
      );
    },
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !onHeightChange) return;
    const report = () => {
      onHeightChange(Math.ceil(el.getBoundingClientRect().height));
    };
    report();
    const observer = new ResizeObserver(report);
    observer.observe(el);
    return () => observer.disconnect();
  }, [onHeightChange]);

  const resizeTextarea = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const nextHeight = Math.min(el.scrollHeight, maxHeightPx);
    el.style.height = `${nextHeight}px`;
  };

  useEffect(() => {
    if (!prefillPrompt) return;
    form.setFieldValue("prompt", prefillPrompt.text);
    textareaRef.current?.focus();
    window.requestAnimationFrame(resizeTextarea);
  }, [form, prefillPrompt]);

  useEffect(() => {
    if (!isVoiceLocked) {
      window.requestAnimationFrame(resizeTextarea);
    }
  }, [isVoiceLocked]);

  const handleAttachFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;
    const nextAttachments = await readFilesToAttachments(fileList);
    setFiles((prev) => [...prev, ...nextAttachments]);
    event.target.value = "";
  };

  const handleToggleVoice = async () => {
    if (!orgId) return;
    if (isVoiceActive) {
      stopDictation();
      return;
    }

    const baseDraft = form.state.values.prompt.trimEnd();
    draftBeforeDictationRef.current = baseDraft;
    onNoticeError(null);

    await startDictation({
      orgId,
      draftPrefix: baseDraft,
      contextHints: [
        uiContext.currentRoute ?? "",
        uiContext.currentViewId ?? "",
        ...selectedContexts.map((c) => c.label),
      ].filter(Boolean),
      onTranscriptUpdate: (transcript) => {
        const cleanTranscript = transcript.trim();
        if (!cleanTranscript) return;
        const prefix = draftBeforeDictationRef.current;
        form.setFieldValue(
          "prompt",
          prefix ? `${prefix} ${cleanTranscript}` : cleanTranscript,
        );
        window.requestAnimationFrame(resizeTextarea);
      },
      onError: (msg) => onNoticeError(msg),
    });
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void form.handleSubmit();
    }
  };

  return (
    <TooltipProvider delay={250}>
      <div
        ref={containerRef}
        className={cn(
          isDrawer
            ? "shrink-0 border-t border-border/60 bg-background px-3 py-2.5"
            : "pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-background via-background/85 to-transparent px-4 sm:px-6 md:px-8 pt-6 pb-3",
        )}
      >
        <div
          className={cn(
            isDrawer
              ? "w-full"
              : "pointer-events-auto mx-auto max-w-3xl lg:max-w-4xl xl:max-w-5xl",
          )}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void form.handleSubmit();
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => void handleAttachFiles(e)}
            />

            <InputGroup
              className={cn(
                "h-auto bg-card/85 dark:bg-[#18181b]/95 shadow-sm backdrop-blur-md",
                isDrawer ? "rounded-xl" : "rounded-2xl",
              )}
            >
              <ComposerAttachmentsBar
                files={files}
                selectedContexts={selectedContexts}
                onRemoveFile={(fileId) =>
                  setFiles((prev) => prev.filter((item) => item.id !== fileId))
                }
                onRemoveContext={onToggleContext}
              />

              <form.Field name="prompt">
                {(field) =>
                  isVoiceLocked ? (
                    <VoiceVisualizer
                      mediaRecorder={mediaRecorder}
                      elapsedSeconds={recordingSeconds}
                      isTranscribing={isTranscribing}
                    />
                  ) : (
                    <textarea
                      ref={textareaRef}
                      data-slot="input-group-control"
                      rows={1}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => {
                        field.handleChange(e.target.value);
                        resizeTextarea();
                      }}
                      onKeyDown={handleKeyDown}
                      aria-label="Prompt or instruction for Eduvia AI"
                      placeholder="Ask or instruct Eduvia AI..."
                      style={{ maxHeight: maxHeightPx }}
                      className={cn(
                        "flex-none w-full resize-none overflow-y-auto border-0 bg-transparent text-sm leading-6 text-foreground placeholder:text-muted-foreground outline-none shadow-none",
                        isDrawer ? "px-3 pt-2.5 pb-1" : "px-4 pt-3 pb-1.5",
                      )}
                    />
                  )
                }
              </form.Field>

              <InputGroupAddon
                align="block-end"
                className={cn(
                  "w-full flex-wrap",
                  isDrawer
                    ? "gap-1 px-2 pb-2 pt-1"
                    : "gap-1.5 px-3 pb-2.5 pt-1.5",
                )}
              >
                <ComposerAttachMenu
                  orgId={orgId}
                  selectedContexts={selectedContexts}
                  onPickFiles={() => fileInputRef.current?.click()}
                  onToggleContext={onToggleContext}
                />

                <ComposerEffortMenu
                  effort={effort}
                  onEffortChange={onEffortChange}
                />

                <div className="ml-auto flex items-center gap-1">
                  <ComposerContextMeter orgId={orgId} />

                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <InputGroupButton
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={isTranscribing}
                          onClick={() => void handleToggleVoice()}
                          aria-pressed={isVoiceActive}
                          aria-label={
                            isTranscribing
                              ? "Transcribing voice"
                              : isVoiceActive
                                ? "Stop voice dictation"
                                : "Start voice dictation"
                          }
                          className={cn(
                            isDrawer ? "size-8 rounded-full" : "size-9 rounded-full",
                            isVoiceActive &&
                              "bg-destructive/15 text-destructive hover:bg-destructive/20 hover:text-destructive",
                          )}
                        />
                      }
                    >
                      {isTranscribing ? (
                        <Loader2Icon className="size-4 animate-spin text-muted-foreground" />
                      ) : isVoiceActive ? (
                        <SquareIcon className="size-3.5 fill-current" />
                      ) : (
                        <MicIcon className="size-4" />
                      )}
                    </TooltipTrigger>
                    <TooltipContent side="top" className="text-xs">
                      {isTranscribing
                        ? "Transcribing…"
                        : isVoiceActive
                          ? "Stop recording"
                          : "Voice dictation"}
                    </TooltipContent>
                  </Tooltip>

                  {isGenerating ? (
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <InputGroupButton
                            type="button"
                            variant="default"
                            size="icon-sm"
                            onClick={onStop}
                            aria-label="Stop response"
                            className={cn(
                              "rounded-full bg-foreground text-background hover:bg-foreground/90",
                              isDrawer ? "size-8" : "size-9",
                            )}
                          />
                        }
                      >
                        <SquareIcon className="size-3.5 fill-current" />
                      </TooltipTrigger>
                      <TooltipContent side="top" className="text-xs">
                        Stop response
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    <form.Subscribe selector={(state) => state.values.prompt}>
                      {(prompt) => (
                        <InputGroupButton
                          type="submit"
                          variant="default"
                          size="icon-sm"
                          disabled={isVoiceLocked || prompt.trim().length === 0}
                          aria-label="Send message"
                          className={cn(
                            "rounded-full",
                            isDrawer ? "size-8" : "size-9",
                          )}
                        >
                          <ArrowUpIcon className="size-4" />
                        </InputGroupButton>
                      )}
                    </form.Subscribe>
                  )}
                </div>
              </InputGroupAddon>
            </InputGroup>
          </form>
        </div>
      </div>
    </TooltipProvider>
  );
}
