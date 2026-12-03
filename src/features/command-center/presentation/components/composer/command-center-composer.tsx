import { useForm } from "@tanstack/react-form";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { UiContextSnapshotDto } from "@/shared/api/generated";
import type { CommandMode, ContextAttachment } from "@/shared/domain";
import { useVoiceDictation } from "@/shared/hooks";
import { TooltipProvider } from "@/shared/ui/tooltip";
import { ComposerContextChips } from "./composer-context-chips";
import { ComposerContextPicker } from "./composer-context-picker";
import { ComposerLeftActions } from "./composer-left-actions";
import { ComposerRightActions } from "./composer-right-actions";

interface CommandCenterComposerProps {
  orgId?: string;
  uiContext: UiContextSnapshotDto;
  mode: CommandMode;
  selectedContexts: ContextAttachment[];
  isGenerating?: boolean;
  prefillPrompt?: { id: number; text: string } | null;
  onModeChange: (mode: CommandMode) => void;
  onToggleContext: (ctx: ContextAttachment) => void;
  onSend: (text: string) => void;
  onStop?: () => void;
  onNoticeError: (message: string | null) => void;
}

export function CommandCenterComposer({
  orgId,
  uiContext,
  mode,
  selectedContexts,
  isGenerating = false,
  prefillPrompt,
  onModeChange,
  onToggleContext,
  onSend,
  onStop,
  onNoticeError,
}: CommandCenterComposerProps) {
  const [showContextPicker, setShowContextPicker] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const draftBeforeDictationRef = useRef("");

  const {
    isDictating: isVoiceActive,
    audioLevels,
    startDictation,
    stopDictation,
  } = useVoiceDictation();

  const form = useForm({
    defaultValues: { prompt: "" },
    onSubmit: ({ value, formApi }) => {
      const trimmed = value.prompt.trim();
      if (!trimmed || isGenerating) return;
      formApi.reset();
      onSend(trimmed);
    },
  });

  useEffect(() => {
    if (!prefillPrompt) return;
    form.setFieldValue("prompt", prefillPrompt.text);
    textareaRef.current?.focus();
  }, [form, prefillPrompt]);

  const resizeTextarea = () => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = "auto";
    const nextHeight = Math.min(textareaRef.current.scrollHeight, 224);
    textareaRef.current.style.height = `${nextHeight}px`;
    if (isVoiceActive) {
      textareaRef.current.scrollTop = textareaRef.current.scrollHeight;
    }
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
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-background via-background/85 to-transparent px-4 sm:px-6 md:px-8 pt-6 pb-3">
        <div className="pointer-events-auto mx-auto max-w-3xl lg:max-w-4xl xl:max-w-5xl">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void form.handleSubmit();
            }}
            className="relative rounded-2xl border border-border/70 bg-card/75 dark:bg-[#18181b]/95 shadow-sm backdrop-blur-md transition-all focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/20 overflow-hidden"
          >
            {showContextPicker && (
              <ComposerContextPicker
                selectedContexts={selectedContexts}
                onToggleContext={onToggleContext}
                onClose={() => setShowContextPicker(false)}
              />
            )}

            {!showContextPicker && (
              <ComposerContextChips
                selectedContexts={selectedContexts}
                onRemoveContext={onToggleContext}
              />
            )}

            <div className="flex items-end gap-1.5 px-2 py-1.5">
              <ComposerLeftActions
                mode={mode}
                showContextPicker={showContextPicker}
                selectedContextCount={selectedContexts.length}
                onToggleContextPicker={() =>
                  setShowContextPicker((prev) => !prev)
                }
                onModeChange={onModeChange}
              />

              <div className="flex-1 min-w-0 flex items-center">
                <form.Field name="prompt">
                  {(field) => (
                    <textarea
                      ref={textareaRef}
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
                      placeholder={
                        mode === "orchestrate"
                          ? "Instruct Eduvia AI to orchestrate actions..."
                          : "Work with Eduvia AI..."
                      }
                      className="w-full resize-none overflow-y-auto bg-transparent py-1.5 px-1.5 text-sm text-foreground placeholder:text-muted-foreground/60 placeholder:text-sm focus:outline-none min-h-8 max-h-56 leading-5 scrollbar-thin"
                    />
                  )}
                </form.Field>
              </div>

              <form.Subscribe selector={(state) => state.values.prompt}>
                {(prompt) => (
                  <ComposerRightActions
                    hasDraft={prompt.trim().length > 0}
                    isVoiceActive={isVoiceActive}
                    audioLevels={audioLevels}
                    isGenerating={isGenerating}
                    onStop={onStop}
                    onToggleVoice={() => void handleToggleVoice()}
                  />
                )}
              </form.Subscribe>
            </div>
          </form>
        </div>
      </div>
    </TooltipProvider>
  );
}
