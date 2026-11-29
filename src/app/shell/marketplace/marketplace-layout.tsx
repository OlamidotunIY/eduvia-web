import { useEffect, useLayoutEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { LayoutProvider } from "@/app/providers/layout-provider";
import { useTheme } from "@/app/providers/theme-provider";
import { MainHeaderSlotProvider } from "@/app/shell/main/header";
import { SettingsDialog } from "@/features/settings";
import { TeacherPlansDialog } from "@/features/billing/presentation/components/teacher-plans-dialog";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { HeroSearchProvider } from "./hero-search-context";
import { MarketplaceFooter } from "./marketplace-footer";
import { MarketplaceHeader } from "./marketplace-header";
import { useHeroSearchVisibility } from "./use-hero-search";

function MarketplaceShellInner() {
  const { pathname, search } = useLocation();
  const { setForcedTheme } = useTheme();
  const { setHeroSearchVisible, setPastHero } = useHeroSearchVisibility();

  useLayoutEffect(() => {
    setForcedTheme("light");
    return () => setForcedTheme(null);
  }, [setForcedTheme]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0 });
    if (pathname !== APP_ROUTES.HOME) {
      setHeroSearchVisible(false);
      setPastHero(false);
    }
  }, [pathname, search, setHeroSearchVisible, setPastHero]);

  const isFullViewportWorkspaceView =
    pathname.startsWith(APP_ROUTES.CALENDAR) ||
    pathname.startsWith(APP_ROUTES.MESSAGES);

  const isPaddedWorkspaceView =
    pathname.startsWith(APP_ROUTES.CHILDREN) ||
    pathname.startsWith(APP_ROUTES.BILLING) ||
    pathname.startsWith(APP_ROUTES.NOTIFICATIONS) ||
    pathname.startsWith(APP_ROUTES.MY_APPLICATIONS);

  return (
    <MainHeaderSlotProvider>
      <div
        className={
          isFullViewportWorkspaceView
            ? "flex h-svh min-h-0 flex-col overflow-hidden bg-white text-slate-900"
            : "flex min-h-screen flex-col bg-white text-slate-900"
        }
      >
        <MarketplaceHeader />

        <main
          className={
            isFullViewportWorkspaceView
              ? "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden p-4 md:p-6"
              : isPaddedWorkspaceView
                ? "mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-6 sm:px-6 lg:px-8"
                : "flex min-h-0 min-w-0 flex-1 flex-col"
          }
        >
          <Outlet />
        </main>

        {!isFullViewportWorkspaceView && <MarketplaceFooter />}

        <SettingsDialog />
        <TeacherPlansDialog />
      </div>
    </MainHeaderSlotProvider>
  );
}

export function MarketplaceLayout() {
  return (
    <LayoutProvider>
      <HeroSearchProvider>
        <MarketplaceShellInner />
      </HeroSearchProvider>
    </LayoutProvider>
  );
}
