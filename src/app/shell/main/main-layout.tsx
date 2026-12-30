import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { MainHeader, MainHeaderSlotProvider } from "./header";
import { MainSidebar } from "./sidebar";
import { SidebarInset, SidebarProvider } from "@/shared/ui/sidebar";
import { LayoutProvider, useLayout } from "@/app/providers/layout-provider";
import { activeSessionStore, boardUiStore, sessionStore } from "@/shared/store";
import { ActiveSessionDock, GlobalAiDrawer, useFeature } from "@/shared/composites";
import { BoardVideoSidebar } from "@/features/board/presentation/components/livekit/board-video-sidebar";
import { TeacherPlansDialog } from "@/features/billing/presentation/components/teacher-plans-dialog";
import { CreateOrganizationModal } from "@/features/organization";
import { SettingsDialog, useSettingsDialog } from "@/features/settings";

function PersistentBoardAudioHost() {
  const session = activeSessionStore((state) => state.session);
  if (!session) return null;
  return (
    <BoardVideoSidebar
      key={session.boardId}
      boardId={session.boardId}
      displayName={session.displayName}
      canManageBoard={session.canManageBoard}
    />
  );
}

function MainLayoutContent() {
  const { pathname } = useLocation();
  const userType = sessionStore((state) => state.currentUser?.user.userType);
  const aiAccess = useFeature("ai.commandCenter");
  const { isSidebarOpen, setSidebarOpen } = useLayout();
  const isBoardFullscreen = boardUiStore((state) => state.isBoardFullscreen);
  const isCalendarPage = pathname.endsWith("/calendar");
  const isMessagesPage = pathname.startsWith("/messages");
  const isBoardPage = /^\/lessons\/[^/]+\/board$/.test(pathname);
  const isCommandCenterPage =
    pathname === "/" ||
    pathname === "/command-center" ||
    pathname.startsWith("/command-center");
  const hideChrome = isBoardFullscreen && isBoardPage;

  // Global hotkey: Cmd+, or Ctrl+, to toggle Settings dialog
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === ",") {
        e.preventDefault();
        useSettingsDialog.getState().openSettings();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <SidebarProvider
      open={isSidebarOpen}
      onOpenChange={setSidebarOpen}
      className="fixed inset-0 h-dvh w-full min-h-0! overflow-hidden"
    >
      <MainHeaderSlotProvider>
        {!hideChrome ? <MainSidebar /> : null}
        <SidebarInset
          className={
            hideChrome
              ? "h-dvh min-h-0 w-0 min-w-0 overflow-hidden m-0 rounded-none border-0"
              : "h-dvh min-h-0 w-0 min-w-0 overflow-hidden md:h-[calc(100dvh-1rem)]"
          }
        >
          {!hideChrome ? <MainHeader /> : null}
          <main
            className={`flex min-h-0 min-w-0 flex-1 flex-col ${
              isMessagesPage || isBoardPage || isCommandCenterPage
                ? "overflow-hidden p-0 m-0"
                : isCalendarPage
                  ? "overflow-hidden p-4 md:p-6"
                  : "overflow-auto"
            }`}
          >
            {isMessagesPage ||
            isBoardPage ||
            isCommandCenterPage ||
            isCalendarPage ? (
              <Outlet />
            ) : (
              <div className="flex min-h-full w-full flex-1 flex-col p-4 md:p-6">
                <Outlet />
              </div>
            )}
          </main>
        </SidebarInset>
        {/* Global Settings Dialog Modal */}
        <SettingsDialog />
        {/* Global Teacher Organization Plans Modal */}
        <TeacherPlansDialog />
        {/* Global Full-Screen Create Organization Modal */}
        <CreateOrganizationModal />
        {/* Global Teacher AI Assistant Drawer */}
        {userType !== "parent" && aiAccess.canView ? <GlobalAiDrawer /> : null}
        {/* Persistent LiveKit Audio Host & Minimized Active Call Dock */}
        <PersistentBoardAudioHost />
        <ActiveSessionDock />
      </MainHeaderSlotProvider>
    </SidebarProvider>
  );
}

export function MainLayout() {
  return (
    <LayoutProvider>
      <MainLayoutContent />
    </LayoutProvider>
  );
}
