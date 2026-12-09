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
  guide: {
    title: "Teacher Lesson Guide",
    description:
      "Editable teaching guide, worked examples, solutions, and quick-pin controls.",
  },
  chat: {
    title: "Classroom Chat",
    description:
      "Live discussion room for everyone enrolled in this classroom.",
  },
};

interface BoardSideDrawerProps {
  activeTab: BoardDrawerTab;
  onClose: () => void;
  guideContent: ReactNode;
  chatContent: ReactNode;
}

export function BoardSideDrawer({
  activeTab,
  onClose,
  guideContent,
  chatContent,
}: BoardSideDrawerProps) {
  const meta = activeTab ? TAB_META[activeTab] : null;
  const isChat = activeTab === "chat";

  return (
    <Sheet
      open={Boolean(activeTab)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side="right"
        className={
          isChat
            ? "flex h-full w-full flex-col p-0 data-[side=right]:w-[92vw] data-[side=right]:sm:max-w-md"
            : "w-full overflow-y-auto px-6 pb-8 data-[side=right]:w-[92vw] data-[side=right]:sm:max-w-2xl data-[side=right]:lg:max-w-3xl"
        }
      >
        {meta ? (
          <SheetHeader className={isChat ? "border-b border-border/60 px-5 py-3.5" : "pb-4"}>
            <SheetTitle>{meta.title}</SheetTitle>
            <SheetDescription>{meta.description}</SheetDescription>
          </SheetHeader>
        ) : null}

        {activeTab === "guide" ? guideContent : null}
        {activeTab === "chat" ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {chatContent}
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
