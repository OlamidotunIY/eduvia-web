import {
  AlertCircle,
  FileText,
  Image as ImageIcon,
  Loader2,
  Music,
  UploadCloud,
  Video,
} from "lucide-react";
import { useRef, useState } from "react";
import {
  MAX_UPLOAD_FILE_SIZE_BYTES,
  MAX_UPLOAD_FILE_SIZE_LABEL,
  uploadFileUniversal,
} from "@/shared/api";
import type { MessageAttachment } from "@/shared/domain";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";

type AttachmentTypeOption = {
  id: "image" | "video" | "document" | "audio";
  title: string;
  subtitle: string;
  accept: string;
  icon: typeof ImageIcon;
  accentClass: string;
};

const FILE_TYPE_CARDS: AttachmentTypeOption[] = [
  {
    id: "image",
    title: "Images",
    subtitle: "PNG, JPG, GIF, WEBP, SVG",
    accept: "image/*",
    icon: ImageIcon,
    accentClass: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
  },
  {
    id: "video",
    title: "Video",
    subtitle: "MP4, WEBM, MOV, M4V",
    accept: "video/*",
    icon: Video,
    accentClass: "bg-violet-500/12 text-violet-600 dark:text-violet-400",
  },
  {
    id: "document",
    title: "Documents",
    subtitle: "PDF, DOC, XLS, PPT, TXT, CSV",
    accept: ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.md,application/pdf",
    icon: FileText,
    accentClass: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
  },
  {
    id: "audio",
    title: "Audio",
    subtitle: "MP3, WAV, M4A, OGG, AAC",
    accept: "audio/*",
    icon: Music,
    accentClass: "bg-sky-500/12 text-sky-600 dark:text-sky-400",
  },
];

interface ChatAttachmentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFilesUploaded: (attachments: MessageAttachment[]) => void;
}

export function ChatAttachmentModal({
  open,
  onOpenChange,
  onFilesUploaded,
}: ChatAttachmentModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [acceptFilter, setAcceptFilter] = useState<string>("*/*");
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const processFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setErrorMsg(null);
    setIsUploading(true);
    try {
      const results: MessageAttachment[] = [];
      for (const file of files) {
        const uploaded = await uploadFileUniversal(file, {
          folder: "chat-attachments",
          maxSizeBytes: MAX_UPLOAD_FILE_SIZE_BYTES,
        });
        results.push({
          id: crypto.randomUUID(),
          name: uploaded.name,
          size: uploaded.size,
          mimeType: uploaded.mimeType,
          url: uploaded.url,
        });
      }
      onFilesUploaded(results);
      onOpenChange(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to upload selected file.",
      );
    } finally {
      setIsUploading(false);
    }
  };

  const openPickerFor = (accept: string) => {
    if (isUploading) return;
    setErrorMsg(null);
    setAcceptFilter(accept);
    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.accept = accept;
        inputRef.current.click();
      }
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isUploading) {
          setErrorMsg(null);
          onOpenChange(next);
        }
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center justify-between gap-2 pr-6">
            <DialogTitle>Attach File</DialogTitle>
            <Badge variant="secondary" className="text-[11px]">
              Max {MAX_UPLOAD_FILE_SIZE_LABEL} per file
            </Badge>
          </div>
          <DialogDescription>
            Choose a file category below or drop files directly to upload and attach to your message.
          </DialogDescription>
        </DialogHeader>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept={acceptFilter}
          className="hidden"
          onChange={(e) => {
            const files = e.target.files;
            if (files && files.length > 0) {
              void processFiles(files);
            }
            e.target.value = "";
          }}
        />

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (!isUploading && e.dataTransfer.files.length > 0) {
              void processFiles(e.dataTransfer.files);
            }
          }}
          className={cn(
            "relative space-y-3 rounded-xl transition-colors",
            isDragging && "ring-2 ring-primary/60 bg-primary/5 p-1",
          )}
        >
          {isUploading ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border py-12 text-center">
              <Loader2 className="size-6 animate-spin text-primary" />
              <p className="text-sm font-medium text-foreground">
                Uploading attachment…
              </p>
              <p className="text-xs text-muted-foreground">
                Please wait while your file finishes uploading.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {FILE_TYPE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => openPickerFor(card.accept)}
                    className="group flex items-start gap-3 rounded-xl bg-muted/45 p-3.5 text-left ring-1 ring-border/50 transition-all hover:bg-muted/80 hover:ring-primary/50 hover:shadow-sm cursor-pointer"
                  >
                    <div
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-lg",
                        card.accentClass,
                      )}
                    >
                      <Icon className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                        {card.title}
                      </p>
                      <p className="text-[11px] leading-snug text-muted-foreground">
                        {card.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-border/70 bg-muted/20 px-3 py-2.5 text-xs text-muted-foreground">
            <UploadCloud className="size-4 text-primary" />
            <span>
              You can also drag &amp; drop any supported file here (max {MAX_UPLOAD_FILE_SIZE_LABEL}).
            </span>
          </div>

          {errorMsg ? (
            <div className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
