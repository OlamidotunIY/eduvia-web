import { DownloadIcon, FileTextIcon, MusicIcon, PlayIcon } from "lucide-react";
import { cn } from "cn";
import type { MessageAttachment } from "@/shared/domain";
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "@/shared/ui/attachment";

function isImageAttachment(att: MessageAttachment): boolean {
  if (att.mimeType.toLowerCase().startsWith("image/")) return true;
  return /\.(png|jpe?g|gif|webp|avif|svg)$/i.test(att.url ?? att.name);
}

function isVideoAttachment(att: MessageAttachment): boolean {
  if (att.mimeType.toLowerCase().startsWith("video/")) return true;
  return /\.(mp4|webm|mov|m4v|ogg)$/i.test(att.url ?? att.name);
}

function isAudioAttachment(att: MessageAttachment): boolean {
  if (att.mimeType.toLowerCase().startsWith("audio/")) return true;
  return /\.(mp3|wav|m4a|aac|flac)$/i.test(att.url ?? att.name);
}

function isMediaAttachment(att: MessageAttachment): boolean {
  return isImageAttachment(att) || isVideoAttachment(att);
}

function formatDocumentDescription(att: MessageAttachment): string {
  const ext = att.name.split(".").pop()?.toUpperCase();
  const typeLabel = ext && ext.length <= 5 ? ext : "FILE";
  return att.size ? `${typeLabel} · ${att.size}` : typeLabel;
}

interface ChatAttachmentListProps {
  attachments: MessageAttachment[];
  onAttachmentClick?: (attachment: MessageAttachment, index: number) => void;
  className?: string;
}

/** Renders media (images/videos) in a grid with +N overflow and documents as horizontal cards. */
export function ChatAttachmentList({
  attachments,
  onAttachmentClick,
  className,
}: ChatAttachmentListProps) {
  if (!attachments.length) return null;

  const mediaItems = attachments.filter(isMediaAttachment);
  const audioItems = attachments.filter(
    (att) => !isMediaAttachment(att) && isAudioAttachment(att),
  );
  const documentItems = attachments.filter(
    (att) => !isMediaAttachment(att) && !isAudioAttachment(att),
  );
  const visibleMedia = mediaItems.slice(0, 4);
  const extraMediaCount = Math.max(0, mediaItems.length - 4);

  const handleDownload = (att: MessageAttachment) => {
    if (!att.url) return;
    window.open(att.url, "_blank", "noopener,noreferrer");
  };

  return (
    <div
      data-slot="message-attachments"
      className={cn(
        "flex max-w-full flex-col gap-2 group-data-[align=end]/message:items-end",
        className,
      )}
    >
      {mediaItems.length === 1 && (
        <Attachment
          orientation="vertical"
          className="w-60 overflow-hidden p-0 border-border/50"
        >
          <AttachmentMedia variant="image" className="aspect-4/3 w-full">
            {isVideoAttachment(mediaItems[0]) && mediaItems[0].url ? (
              <div className="relative h-full w-full bg-black/80">
                <video
                  src={mediaItems[0].url}
                  className="h-full w-full object-cover"
                  muted
                  playsInline
                />
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                  <span className="flex size-10 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm">
                    <PlayIcon className="size-4 fill-current" />
                  </span>
                </span>
              </div>
            ) : mediaItems[0].url ? (
              <img
                src={mediaItems[0].url}
                alt={mediaItems[0].name}
                className="h-full w-full object-cover"
              />
            ) : (
              <FileTextIcon />
            )}
          </AttachmentMedia>
          <AttachmentTrigger
            aria-label={`View ${mediaItems[0].name}`}
            onClick={() => onAttachmentClick?.(mediaItems[0], 0)}
          />
        </Attachment>
      )}

      {mediaItems.length > 1 && (
        <AttachmentGroup className="grid w-64 sm:w-72 grid-cols-2 gap-1.5 overflow-visible p-0">
          {visibleMedia.map((att, index) => {
            const isOverflowTile = index === 3 && extraMediaCount > 0;
            const isVideo = isVideoAttachment(att);
            return (
              <Attachment
                key={att.id}
                orientation="vertical"
                className="relative w-full overflow-hidden p-0 border-border/50"
              >
                <AttachmentMedia variant="image" className="aspect-square w-full">
                  {isVideo && att.url ? (
                    <div className="relative h-full w-full bg-black/80">
                      <video
                        src={att.url}
                        className="h-full w-full object-cover"
                        muted
                        playsInline
                      />
                      {!isOverflowTile && (
                        <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20">
                          <span className="flex size-8 items-center justify-center rounded-full bg-background/85 text-foreground shadow-xs">
                            <PlayIcon className="size-3.5 fill-current" />
                          </span>
                        </span>
                      )}
                    </div>
                  ) : att.url ? (
                    <img
                      src={att.url}
                      alt={att.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <FileTextIcon />
                  )}

                  {isOverflowTile && (
                    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/55 text-base font-semibold text-white backdrop-blur-[1px]">
                      +{extraMediaCount}
                    </div>
                  )}
                </AttachmentMedia>
                <AttachmentTrigger
                  aria-label={`View ${att.name}`}
                  onClick={() => onAttachmentClick?.(att, index)}
                />
              </Attachment>
            );
          })}
        </AttachmentGroup>
      )}

      {audioItems.map((att) => (
        <Attachment key={att.id} className="w-72 max-w-full flex-col items-stretch gap-2 p-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <AttachmentMedia className="size-8">
                <MusicIcon className="size-4" />
              </AttachmentMedia>
              <AttachmentContent>
                <AttachmentTitle>{att.name}</AttachmentTitle>
                <AttachmentDescription>
                  {formatDocumentDescription(att)}
                </AttachmentDescription>
              </AttachmentContent>
            </div>
            <AttachmentAction
              type="button"
              title="Download"
              aria-label={`Download ${att.name}`}
              size="icon-sm"
              variant="secondary"
              onClick={() => handleDownload(att)}
            >
              <DownloadIcon />
            </AttachmentAction>
          </div>
          {att.url ? (
            <audio controls preload="metadata" src={att.url} className="h-8 w-full" />
          ) : null}
        </Attachment>
      ))}

      {documentItems.map((att, idx) => (
        <Attachment key={att.id} className="max-w-sm">
          <AttachmentMedia>
            <FileTextIcon />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>{att.name}</AttachmentTitle>
            <AttachmentDescription>
              {formatDocumentDescription(att)}
            </AttachmentDescription>
          </AttachmentContent>
          <AttachmentActions>
            <AttachmentAction
              type="button"
              title="Download"
              aria-label={`Download ${att.name}`}
              size="icon-sm"
              variant="secondary"
              onClick={() => {
                if (onAttachmentClick) {
                  onAttachmentClick(att, mediaItems.length + idx);
                } else {
                  handleDownload(att);
                }
              }}
            >
              <DownloadIcon />
            </AttachmentAction>
          </AttachmentActions>
        </Attachment>
      ))}
    </div>
  );
}
