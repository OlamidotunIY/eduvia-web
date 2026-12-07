import { Trash2 } from "lucide-react";
import type { WhiteboardObject } from "@/shared/domain";
import { Button } from "@/shared/ui/button";

interface BoardObjectsLayerProps {
  objects: WhiteboardObject[];
  canEdit: boolean;
  onDeleteObject?: (objectId: string) => void;
}

/**
 * Unified world-space overlay for sticky notes, images, and math/graph cards.
 * Mounted inside BoardCanvasStage's viewport-transformed layer so coordinates
 * always stay 1:1 aligned with canvas ink at every zoom/pan level.
 */
export function BoardObjectsLayer({
  objects,
  canEdit,
  onDeleteObject,
}: BoardObjectsLayerProps) {
  if (!objects.length) return null;

  return (
    <>
      {objects.map((obj) => {
        const x = "x" in obj && typeof obj.x === "number" ? obj.x : 80;
        const y = "y" in obj && typeof obj.y === "number" ? obj.y : 80;
        const width =
          "width" in obj && typeof obj.width === "number" ? obj.width : 220;

        return (
          <div
            key={obj.id}
            style={{ left: x, top: y, width }}
            className="pointer-events-auto group absolute rounded-xl border border-border/70 bg-background/95 p-3 shadow-md backdrop-blur-sm"
          >
            {canEdit && onDeleteObject ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => onDeleteObject(obj.id)}
                aria-label="Remove board object"
                className="absolute -top-2.5 -right-2.5 size-6 rounded-full border border-border bg-background opacity-0 group-hover:opacity-100 transition-opacity text-destructive"
              >
                <Trash2 className="size-3" />
              </Button>
            ) : null}

            {obj.type === "sticky" && "text" in obj ? (
              <p className="whitespace-pre-wrap text-xs text-foreground">
                {String(obj.text ?? "")}
              </p>
            ) : obj.type === "image" && "url" in obj ? (
              <img
                src={String(obj.url ?? "")}
                alt="Board visual"
                className="w-full rounded-lg object-contain"
                draggable={false}
              />
            ) : (
              <div className="text-xs text-muted-foreground capitalize">
                {obj.type} object
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
