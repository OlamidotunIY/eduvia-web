import type { ReactNode } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/shared/ui/sheet";
import type { BoardDrawerTab } from "../../application/store/board-session.store";

const TAB_META: Record<
  Exclude<BoardDrawerTab, null>,
  { title: string; description: string }
> = {
  plan: {
    title: "Teacher Lesson Guide",
    description:
      "Your private teaching guide, worked examples, solutions, and quick-pin controls.",
  },
  questions: {
    title: "Board Questions",
    description:
      "Attach questions from your Question Bank for worked examples, classwork, or assignments.",
  },
  materials: {
    title: "Board Materials",
    description: "Pinned notes, files, and uploaded reference images.",
  },
};

interface BoardSideDrawerProps {
  activeTab: BoardDrawerTab;
  onClose: () => void;
  planContent: ReactNode;
  questionsContent: ReactNode;
  materialsContent: ReactNode;
}

export function BoardSideDrawer({
  activeTab,
  onClose,
  planContent,
  questionsContent,
  materialsContent,
}: BoardSideDrawerProps) {
  const meta = activeTab ? TAB_META[activeTab] : null;

  return (
    <Sheet
      open={Boolean(activeTab)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side="right"
        className="w-full data-[side=right]:w-[92vw] data-[side=right]:sm:max-w-2xl data-[side=right]:lg:max-w-3xl overflow-y-auto px-6 pb-8"
      >
        {meta ? (
          <SheetHeader className="pb-4">
            <SheetTitle>{meta.title}</SheetTitle>
            <SheetDescription>{meta.description}</SheetDescription>
          </SheetHeader>
        ) : null}

        {activeTab === "plan" ? planContent : null}
        {activeTab === "questions" ? questionsContent : null}
        {activeTab === "materials" ? materialsContent : null}
      </SheetContent>
    </Sheet>
  );
}
