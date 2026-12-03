import { useForm } from "@tanstack/react-form";
import { Mic, MicOff, Send } from "lucide-react";
import { useRef } from "react";
import type { UiContextSnapshotDto } from "@/shared/api/generated";
import { useVoiceDictation } from "@/shared/hooks";
import { Button } from "@/shared/ui/button";

interface DrawerComposerProps {
  orgId?: string;
  uiContext: UiContextSnapshotDto;
  isSending: boolean;
  onSend: (text: string) => Promise<void>;
  onError: (message: string | null) => void;
}

export function DrawerComposer({
  orgId,
  uiContext,
  isSending,
  onSend,
  onError,
}: DrawerComposerProps) {
  const {
    isDictating: isRecording,
    startDictation,
    stopDictation,
  } = useVoiceDictation();
  const inputBeforeDictationRef = useRef("");

  const form = useForm({
    defaultValues: { prompt: "" },
    onSubmit: async ({ value, formApi }) => {
      const trimmed = value.prompt.trim();
      if (!trimmed || isSending) return;
      formApi.reset();
      await onSend(trimmed);
    },
  });

  const handleToggleVoice = async () => {
    if (!orgId) return;
    if (isRecording) {
      stopDictation();
      return;
    }

    const baseInput = form.state.values.prompt.trimEnd();
    inputBeforeDictationRef.current = baseInput;
    onError(null);

    await startDictation({
      orgId,
      draftPrefix: baseInput,
      contextHints: [
        uiContext.currentRoute ?? "",
        uiContext.currentViewId ?? "",
      ].filter(Boolean),
      onTranscriptUpdate: (transcript) => {
        const cleanTranscript = transcript.trim();
        if (!cleanTranscript) return;
        const prefix = inputBeforeDictationRef.current;
        form.setFieldValue(
          "prompt",
          prefix ? `${prefix} ${cleanTranscript}` : cleanTranscript,
        );
      },
      onError: (msg) => onError(msg),
    });
  };

  return (
    <footer className="border-t p-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
        className="flex items-end gap-2"
      >
        <Button
          type="button"
          variant={isRecording ? "destructive" : "outline"}
          size="icon"
          title={isRecording ? "Stop recording" : "Push to talk"}
          onClick={() => void handleToggleVoice()}
          disabled={isSending && !isRecording}
        >
          {isRecording ? (
            <MicOff className="size-4" />
          ) : (
            <Mic className="size-4" />
          )}
        </Button>

        <form.Field name="prompt">
          {(field) => (
            <textarea
              rows={1}
              name={field.name}
              value={field.state.value}
              readOnly={isRecording}
              onBlur={field.handleBlur}
              onChange={(e) => {
                if (!isRecording) field.handleChange(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void form.handleSubmit();
                }
              }}
              placeholder={
                isRecording ? "Listening and transcribing…" : "Ask Eduvia AI…"
              }
              className="max-h-48 min-h-9 flex-1 resize-none overflow-y-auto rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
            />
          )}
        </form.Field>

        <form.Subscribe selector={(state) => state.values.prompt}>
          {(prompt) => (
            <Button
              type="submit"
              size="icon"
              disabled={!prompt.trim() || isSending}
            >
              <Send className="size-4" />
            </Button>
          )}
        </form.Subscribe>
      </form>
    </footer>
  );
}
