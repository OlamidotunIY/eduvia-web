import { useLocation, useNavigate } from "react-router-dom";
import { Bell, HelpCircle, Sparkles } from "lucide-react";
import { SidebarTrigger } from "@/shared/ui/sidebar";
import { Separator } from "@/shared/ui/separator";
import { Button } from "@/shared/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { aiDrawerStore, sessionStore } from "@/shared/store";
import { useFeature } from "@/shared/composites/rbac";
import { useUnreadNotificationCountQuery } from "@/features/notifications";
import { useMainHeaderSlot } from "./main-header-slot";
import { GlobalBreadcrumbs } from "./global-breadcrumbs";

export function MainHeader() {
  const { setElement, setTailElement } = useMainHeaderSlot();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isMembersPage = pathname.startsWith("/organization/members");
  const isCommandCenterPage =
    pathname === "/" ||
    pathname === "/command-center" ||
    pathname.startsWith("/command-center");
  const { data: unreadCount = 0 } = useUnreadNotificationCountQuery();
  const userType = sessionStore((state) => state.currentUser?.user.userType);
  const toggleAiDrawer = aiDrawerStore((state) => state.toggle);
  const aiAccess = useFeature("ai.commandCenter");

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-border/80 bg-background/95 backdrop-blur-xs pr-4 md:pr-6 pl-0">
      <div className="flex h-full items-center min-w-0">
        <div className="flex h-full items-center px-3.5 shrink-0">
          <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
        </div>
        <Separator orientation="vertical" className="h-full" />
        <div className="flex h-full items-center px-3.5 min-w-0">
          <GlobalBreadcrumbs />
        </div>
      </div>

      <div ref={setElement} className="flex h-full flex-1 min-w-0 items-center justify-end px-3.5" />

      <div className="flex items-center gap-1.5 shrink-0 pl-2">
        {userType === "teacher" && (
          <Button
            type="button"
            variant="link"
            size="sm"
            className="h-8 px-2 text-xs font-medium text-foreground underline underline-offset-4 hover:text-primary"
            onClick={() => navigate(APP_ROUTES.MARKETPLACE_SUBJECTS)}
          >
            Marketplace
          </Button>
        )}

        {userType === "teacher" && aiAccess.canView && !isCommandCenterPage && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 rounded-lg px-2.5 text-xs font-medium"
            onClick={toggleAiDrawer}
          >
            <Sparkles className="size-3.5 text-primary" />
            <span className="hidden sm:inline">Ask AI</span>
          </Button>
        )}

        <Tooltip>
          <TooltipTrigger
            className="relative flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
            onClick={() => navigate(APP_ROUTES.NOTIFICATIONS)}
            aria-label="Notifications"
          >
            <Bell className="size-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex size-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-primary" />
              </span>
            )}
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p className="text-xs">
              {unreadCount > 0
                ? `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}`
                : "Notifications"}
            </p>
          </TooltipContent>
        </Tooltip>

        <div ref={setTailElement} className="flex items-center shrink-0" />

        {isMembersPage && (
          <Button
            variant="ghost"
            size="icon-xs"
            className="size-8 rounded-lg text-muted-foreground hover:text-foreground"
            title="Help & documentation"
          >
            <HelpCircle className="size-3.5" />
          </Button>
        )}
      </div>
    </header>
  );
}
