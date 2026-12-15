import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  FileText,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Music,
  Paperclip,
  Send,
  Video,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { MessageAttachment } from "@/shared/domain";
import { cn } from "@/shared/lib/utils";
import {
  RichTextToolbar,
  stripRichTextToPlainText,
} from "@/shared/ui/rich-text-editor";
import "@/shared/ui/rich-text-editor/rich-text-editor.css";
import { ChatAttachmentModal } from "./chat-attachment-modal";
import { ChatEmojiPicker } from "./chat-emoji-picker";

interface MessageInputProps {
  conversationName: string;
  onSendMessage: (content: string, attachments?: MessageAttachment[]) => void;
  onTypingChange?: (isTyping: boolean) => void;
}

function getAttachmentIcon(mimeType: string) {
  const mime = mimeType.toLowerCase();
  if (mime.startsWith("image/")) return ImageIcon;
  if (mime.startsWith("video/")) return Video;
  if (mime.startsWith("audio/")) return Music;
  return FileText;
}

/**
 * Sleek Slack-style rich-text chat composer powered by Tiptap, categorized Emoji Pack,
 * and universal 4-card file attachment upload.
 */
export function MessageInput({
  conversationName,
  onSendMessage,
  onTypingChange,
}: MessageInputProps) {
  const [hasText, setHasText] = useState(false);
  const [attachments, setAttachments] = useState<MessageAttachment[]>([]);
  const [showFormattingBar, setShowFormattingBar] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const [attachModalOpen, setAttachModalOpen] = useState(false);

  const typingTimerRef = useRef<number | null>(null);
  const isTypingRef = useRef(false);
  const submitRef = useRef<() => void>(() => {});

  const notifyTyping = useCallback(
    (nextTyping: boolean) => {
      if (isTypingRef.current === nextTyping) return;
      isTypingRef.current = nextTyping;
      onTypingChange?.(nextTyping);
    },
    [onTypingChange],
  );

  useEffect(() => {
    return () => {
      if (typingTimerRef.current !== null) {
        window.clearTimeout(typingTimerRef.current);
      }
      if (isTypingRef.current) {
        isTypingRef.current = false;
        onTypingChange?.(false);
      }
    };
  }, [onTypingChange]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false,
        link: false,
        underline: false,
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          rel: "noopener noreferrer nofollow",
          target: "_blank",
        },
      }),
      Placeholder.configure({
        placeholder: `Message ${conversationName}...`,
      }),
    ],
    content: "",
    editorProps: {
      attributes: {
        class:
          "eduvia-rich-text w-full px-3.5 py-2.5 text-sm leading-relaxed focus:outline-none",
      },
      handleKeyDown: (view, event) => {
        if (event.key === "Enter" && !event.shiftKey && !event.altKey) {
          const isMacMod = event.metaKey || event.ctrlKey;
          const inCodeBlock = view.state.selection.$from.parent.type.name === "codeBlock";
          if (!inCodeBlock || isMacMod) {
            event.preventDefault();
            submitRef.current();
            return true;
          }
        }
        return false;
      },
    },
    onUpdate: ({ editor: instance }) => {
      const plain = stripRichTextToPlainText(instance.getHTML());
      const nonEmpty = plain.length > 0;
      setHasText(nonEmpty);

      if (nonEmpty) {
        notifyTyping(true);
        if (typingTimerRef.current !== null) {
          window.clearTimeout(typingTimerRef.current);
        }
        typingTimerRef.current = window.setTimeout(() => {
          typingTimerRef.current = null;
          notifyTyping(false);
        }, 2500);
      } else {
        if (typingTimerRef.current !== null) {
          window.clearTimeout(typingTimerRef.current);
          typingTimerRef.current = null;
        }
        notifyTyping(false);
      }
    },
  });

  const handleSend = useCallback(() => {
    if (!editor) return;
    const html = editor.getHTML();
    const plain = stripRichTextToPlainText(html);
    const hasFiles = attachments.length > 0;

    if (plain.length === 0 && !hasFiles) return;

    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    notifyTyping(false);

    onSendMessage(plain.length > 0 ? html : "", hasFiles ? attachments : undefined);
    editor.commands.clearContent(true);
    setHasText(false);
    setAttachments([]);
  }, [attachments, editor, notifyTyping, onSendMessage]);

  useEffect(() => {
    submitRef.current = handleSend;
  }, [handleSend]);

  const canSend = hasText || attachments.length > 0;

  return (
    <div className="shrink-0 border-t border-border/50 bg-background px-3.5 py-3 md:px-4">
      <div className="overflow-hidden rounded-2xl border border-border/75 bg-card/85 shadow-sm transition-all focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
        {/* Top Tiptap Formatting Bar (Slack-style collapsible strip) */}
        {showFormattingBar && editor ? (
          <RichTextToolbar editor={editor} variant="chat" />
        ) : null}

        {/* Staged File Attachment Chips */}
        {attachments.length > 0 ? (
          <div className="flex flex-wrap gap-2 border-b border-border/40 bg-muted/20 px-3 py-2">
            {attachments.map((att) => {
              const Icon = getAttachmentIcon(att.mimeType);
              return (
                <div
                  key={att.id}
                  className="inline-flex max-w-56 items-center gap-2 rounded-lg border border-border/60 bg-background px-2.5 py-1.5 text-xs shadow-2xs"
                >
                  <Icon className="size-3.5 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground">
                      {att.name}
                    </p>
                    {att.size ? (
                      <p className="text-[10px] text-muted-foreground">
                        {att.size}
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${att.name}`}
                    onClick={() =>
                      setAttachments((prev) =>
                        prev.filter((item) => item.id !== att.id),
                      )
                    }
                    className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : null}

        {/* Rich Text Editor Area */}
        <div
          className={cn(
            "overflow-y-auto transition-[max-height] duration-150",
            isExpanded ? "min-h-32 max-h-72" : "min-h-11 max-h-36",
          )}
        >
          <EditorContent editor={editor} />
        </div>

        {/* Bottom Composer Action Row */}
        <div className="flex items-center justify-between gap-2 px-2.5 pb-2 pt-1">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setAttachModalOpen(true)}
              title="Attach image, video, document, or audio"
              aria-label="Attach file"
              className="flex size-7.5 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/70 hover:text-foreground transition-colors cursor-pointer"
            >
              <Paperclip className="size-4" />
            </button>

            <ChatEmojiPicker
              onSelectEmoji={(emoji) => {
                editor?.chain().focus().insertContent(emoji).run();
              }}
            />

            <button
              type="button"
              onClick={() => setShowFormattingBar((v) => !v)}
              title={
                showFormattingBar
                  ? "Hide formatting toolbar"
                  : "Show formatting toolbar"
              }
              aria-pressed={showFormattingBar}
              className={cn(
                "flex h-7.5 shrink-0 items-center justify-center rounded-lg px-2 text-xs font-semibold transition-colors cursor-pointer",
                showFormattingBar
                  ? "bg-primary/12 text-primary"
                  : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
              )}
            >
              Aa
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsExpanded((v) => !v)}
              title={isExpanded ? "Compact input" : "Expand input"}
              aria-label={isExpanded ? "Compact input" : "Expand input"}
              className="hidden sm:flex size-7.5 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/70 hover:text-foreground transition-colors cursor-pointer"
            >
              {isExpanded ? (
                <Minimize2 className="size-3.5" />
              ) : (
                <Maximize2 className="size-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleSend}
              disabled={!canSend}
              title="Send message (Enter)"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-xs transition-all hover:bg-primary/90 disabled:opacity-45 cursor-pointer"
            >
              <Send className="size-3.5" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        </div>
      </div>

      <ChatAttachmentModal
        open={attachModalOpen}
        onOpenChange={setAttachModalOpen}
        onFilesUploaded={(uploaded) =>
          setAttachments((prev) => [...prev, ...uploaded])
        }
      />
    </div>
  );
}
