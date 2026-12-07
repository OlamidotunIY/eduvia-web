import { FileUp, Loader2, StickyNote } from "lucide-react";
import { useRef, useState } from "react";
import type { BoardSection } from "@/shared/domain";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";

interface BoardMaterialsPanelProps {
  sections: BoardSection[];
  canManageBoard: boolean;
  isUploading: boolean;
  onUploadFile: (file: File) => Promise<void> | void;
  onAddStickyNote: (text: string) => void;
}

export function BoardMaterialsPanel({
  sections,
  canManageBoard,
  isUploading,
  onUploadFile,
  onAddStickyNote,
}: BoardMaterialsPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  const handleAddNote = () => {
    const trimmed = noteDraft.trim();
    if (!trimmed) return;
    onAddStickyNote(trimmed);
    setNoteDraft("");
  };

  return (
    <div className="space-y-5">
      {canManageBoard ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-secondary/50 p-4 space-y-2.5">
            <p className="text-xs font-semibold text-foreground">
              Pin Sticky Note to Canvas
            </p>
            <Textarea
              rows={3}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Write a formula, key takeaway, or reminder…"
              className="text-xs"
            />
            <div className="flex justify-end">
              <Button
                type="button"
                size="xs"
                disabled={!noteDraft.trim()}
                onClick={handleAddNote}
                className="gap-1.5"
              >
                <StickyNote className="size-3.5" />
                <span>Add to Board</span>
              </Button>
            </div>
          </div>

          <div className="rounded-xl bg-secondary/50 p-4 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-foreground">
                Upload Image or PDF
              </p>
              <p className="text-[11px] text-muted-foreground">
                Attach reference diagrams or worksheets to this board.
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void onUploadFile(file);
                  e.target.value = "";
                }
              }}
            />
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="gap-1.5 shrink-0"
            >
              {isUploading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <FileUp className="size-3.5" />
              )}
              <span>Upload</span>
            </Button>
          </div>
        </div>
      ) : null}

      <div className="space-y-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Board Sections ({sections.length})
        </p>
        {sections.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No extra sections or uploaded files yet.
          </p>
        ) : (
          sections.map((s) => (
            <div
              key={s.id}
              className="rounded-xl bg-secondary/40 px-3.5 py-2.5 text-xs space-y-1"
            >
              <p className="font-medium text-foreground">
                {s.title || s.type}
              </p>
              {s.content ? (
                <p className="text-[11px] text-muted-foreground line-clamp-3">
                  {s.content}
                </p>
              ) : null}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
