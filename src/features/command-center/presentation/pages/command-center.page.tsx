import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { PanelRightOpen } from "lucide-react";
import { toast } from "@/shared/ui/toast";
import { MainHeaderTailPortal } from "@/app/shell/main/header/main-header-slot";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { Button } from "@/shared/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/shared/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { useCommandCenterSession } from "../../application";
import {
  CommandCenterComposer,
  CommandCenterHistory,
  CommandCenterThreadView,
  getPromptsForRole,
  type QuickCommandPrompt,
} from "../components";

export function CommandCenterPage() {
  const session = useCommandCenterSession();
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [composerHeight, setComposerHeight] = useState(124);
  const [prefillPrompt, setPrefillPrompt] = useState<{
    id: number;
    text: string;
  } | null>(null);

  const quickPrompts = useMemo(
    () => getPromptsForRole(session.userRole),
    [session.userRole],
  );

  const handleSelectPrompt = (
    prompt: QuickCommandPrompt,
    runImmediately: boolean,
  ) => {
    if (runImmediately) {
      void session.sendPrompt(prompt.prompt);
    } else {
      setPrefillPrompt({ id: Date.now(), text: prompt.prompt });
    }
  };

  const { noticeBanner, setNoticeBanner, revertedDraft } = session;

  const activePrefillPrompt =
    revertedDraft && (!prefillPrompt || revertedDraft.id >= prefillPrompt.id)
      ? revertedDraft
      : prefillPrompt;

  useEffect(() => {
    if (!noticeBanner) return;
    toast.add({
      title: noticeBanner,
      type: "error",
    });
    setNoticeBanner(null);
  }, [noticeBanner, setNoticeBanner]);

  if (!session.conversationId && session.orgId && session.rememberedThreadId) {
    return (
      <Navigate
        to={`${APP_ROUTES.COMMAND_CENTER}/${session.rememberedThreadId}`}
        replace
      />
    );
  }

  return (
    <div className="relative flex h-full min-h-0 w-full overflow-hidden bg-background">
      <MainHeaderTailPortal>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => setIsHistoryOpen((open) => !open)}
                aria-label="Open chat list"
                className="size-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60"
              />
            }
          >
            <PanelRightOpen className="size-4" />
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p className="text-xs">Chat list</p>
          </TooltipContent>
        </Tooltip>
      </MainHeaderTailPortal>

      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <CommandCenterThreadView
          thread={session.activeThread}
          composerHeight={composerHeight}
          isLoadingThread={Boolean(
            session.selectedThreadId &&
              session.isLoadingThread &&
              (!session.activeThread ||
                session.activeThread.messages.length === 0),
          )}
          quickPrompts={quickPrompts}
          onNewSession={() => {
            session.handleNewSession();
            setPrefillPrompt({ id: Date.now(), text: "" });
          }}
          onSelectPrompt={handleSelectPrompt}
          onResumeOrchestration={() => undefined}
          onSpeakReply={session.handleSpeakReply}
          onRetryMessage={session.handleRetryMessage}
          onEditMessage={session.handleEditMessage}
          onResumeInterrupt={(threadId, messageId, interruptId, decision) =>
            void session.handleResumeInterrupt(
              threadId,
              messageId,
              interruptId,
              decision,
            )
          }
        />

        <CommandCenterComposer
          orgId={session.orgId}
          uiContext={session.uiContext}
          effort={session.effort}
          selectedContexts={session.selectedContexts}
          contextUsage={session.contextUsage}
          isGenerating={session.isSending}
          prefillPrompt={activePrefillPrompt}
          onEffortChange={session.setEffort}
          onToggleContext={session.handleToggleContext}
          onSend={(text, attachments) =>
            void session.sendPrompt(text, { attachments })
          }
          onStop={session.handleStopGeneration}
          onNoticeError={session.setNoticeBanner}
          onHeightChange={setComposerHeight}
        />
      </div>

      <Sheet open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
        <SheetContent
          side="right"
          showCloseButton={false}
          className="w-80 sm:max-w-sm p-0 gap-0"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>AI Conversations</SheetTitle>
            <SheetDescription>
              Browse, search, pin, or start AI conversations.
            </SheetDescription>
          </SheetHeader>
          <CommandCenterHistory
            threads={session.threads}
            selectedThreadId={session.selectedThreadId}
            onSelectThread={(id) => {
              session.handleSelectThread(id);
              setIsHistoryOpen(false);
            }}
            onNewSession={() => {
              session.handleNewSession();
              setPrefillPrompt({ id: Date.now(), text: "" });
              setIsHistoryOpen(false);
            }}
            onCollapsePanel={() => setIsHistoryOpen(false)}
            onTogglePin={session.handleTogglePin}
            onDeleteThread={(id) => void session.handleDeleteThread(id)}
          />
        </SheetContent>
      </Sheet>
    </div>
  );
}
