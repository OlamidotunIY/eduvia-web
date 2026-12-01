import {
  Bell,
  Building2,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileCheck2,
  LineChart,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { authRepository, AuthModal } from "@/features/authentication";
import { usePlatformSubjectsTaxonomyQuery } from "@/features/curriculum";
import { MarketplaceSearchBar } from "@/features/marketplace/presentation/components/marketplace-search-bar";
import {
  buildCategoryMegaGroups,
  groupPlatformSubjectsByCategory,
  toCategorySlug,
} from "@/features/marketplace/presentation/utils/platform-subject-categories";
import { useUnreadNotificationCountQuery } from "@/features/notifications";
import { useSettingsDialog } from "@/features/settings";
import {
  APP_ROUTES,
  subjectBrowseRoute,
} from "@/shared/constant/routes.constants";
import { authStore, sessionStore } from "@/shared/store";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Logo } from "@/shared/ui/logo";
import { useHeroSearchVisibility } from "./use-hero-search";

export function MarketplaceHeader() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentUser = sessionStore((state) => state.currentUser);
  const isAuthenticated = authStore((state) => state.isAuthenticated());
  const { isHeroSearchVisible, isPastCategoryHeader } =
    useHeroSearchVisibility();

  const [searchValue, setSearchValue] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const subBarRef = useRef<HTMLDivElement | null>(null);
  const [authModalState, setAuthModalState] = useState<{
    open: boolean;
    tab: "login" | "signup";
    returnTo?: string;
    preferredRole?: "teacher" | "parent" | null;
    flowMode?: "default" | "create_org";
    title?: string;
    description?: string;
  }>({
    open: false,
    tab: "login",
  });

  useEffect(() => {
    if (isAuthenticated) return;
    const authParam = searchParams.get("auth");
    if (authParam !== "login" && authParam !== "signup") return;

    const modeParam = searchParams.get("mode");
    const roleParam = searchParams.get("role");
    const returnToParam = searchParams.get("returnTo") ?? undefined;
    const isCreateOrg = modeParam === "create_org";
    const isStudent = modeParam === "student";

    setAuthModalState({
      open: true,
      tab: authParam === "signup" ? "signup" : "login",
      returnTo: returnToParam,
      preferredRole:
        roleParam === "teacher" || roleParam === "parent" ? roleParam : null,
      flowMode: isCreateOrg ? "create_org" : "default",
      title: isCreateOrg
        ? "Create your tutoring academy"
        : isStudent
          ? "Student Sign In"
          : undefined,
      description: isCreateOrg
        ? "Sign up to launch your academy workspace and publish to Eduvia."
        : isStudent
          ? "Sign in using the student credentials provided by your parent or academy."
          : undefined,
    });
  }, [isAuthenticated, searchParams]);

  const unreadQuery = useUnreadNotificationCountQuery(isAuthenticated);
  const unreadCount = isAuthenticated ? (unreadQuery.data ?? 0) : 0;

  const taxonomyQuery = usePlatformSubjectsTaxonomyQuery();
  const categoryGroups = useMemo(
    () => groupPlatformSubjectsByCategory(taxonomyQuery.data),
    [taxonomyQuery.data],
  );

  const hoveredCategoryGroup = useMemo(
    () =>
      categoryGroups.find((group) => group.category === hoveredCategory) ?? null,
    [categoryGroups, hoveredCategory],
  );

  const hoveredMegaColumns = useMemo(() => {
    if (!hoveredCategoryGroup) return [];
    return buildCategoryMegaGroups(
      hoveredCategoryGroup.category,
      hoveredCategoryGroup.subjects,
    );
  }, [hoveredCategoryGroup]);

  const userType = currentUser?.user.userType;
  const isParent = Boolean(isAuthenticated && userType === "parent");
  const isTeacher = Boolean(isAuthenticated && userType === "teacher");
  const hasActiveOrg = Boolean(currentUser?.activeOrganization);
  const isLandingRoute = location.pathname === APP_ROUTES.HOME;

  // Fiverr pattern: hide header search while hero search is in viewport on landing page; show everywhere else / after scroll
  const showHeaderSearch = !(isLandingRoute && isHeroSearchVisible);
  // Persistent Category sub-header across all pages (appears on / once scrolled past Category header pills)
  const showCategorySubHeader = !isLandingRoute || isPastCategoryHeader;

  const logoDestination = isAuthenticated
    ? isParent || isTeacher
      ? APP_ROUTES.MARKETPLACE_SUBJECTS
      : APP_ROUTES.DASHBOARD
    : APP_ROUTES.HOME;

  const displayName =
    [currentUser?.user.firstName, currentUser?.user.lastName]
      .filter(Boolean)
      .join(" ") || "Eduvia user";
  const initials =
    [currentUser?.user.firstName, currentUser?.user.lastName]
      .filter(Boolean)
      .map((part) => part?.charAt(0).toUpperCase())
      .join("") || "ED";

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchValue.trim();
    navigate(
      trimmed
        ? `${APP_ROUTES.MARKETPLACE_SUBJECTS}?q=${encodeURIComponent(trimmed)}`
        : APP_ROUTES.MARKETPLACE_SUBJECTS,
    );
    setMobileMenuOpen(false);
  };

  const handleSignOut = async () => {
    try {
      await authRepository.logout();
    } finally {
      authStore.getState().clear();
      sessionStore.getState().clearCurrentUser();
      navigate(APP_ROUTES.HOME, { replace: true });
    }
  };

  const scrollSubjects = (direction: "left" | "right") => {
    const node = subBarRef.current;
    if (!node) return;
    node.scrollBy({
      left: direction === "left" ? -260 : 260,
      behavior: "smooth",
    });
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-border bg-background">
        {/* Single Main Header */}
        <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          <Link to={logoDestination} className="shrink-0">
            <Logo size="md" />
          </Link>

          {/* Search bar: wide and responsive across desktop, tablet, and mobile */}
          {showHeaderSearch && (
            <div className="hidden sm:block flex-1 min-w-0 max-w-2xl lg:max-w-3xl animate-in fade-in duration-150">
              <MarketplaceSearchBar
                value={searchValue}
                onChange={setSearchValue}
                onSubmit={handleSearchSubmit}
                placeholder="Search academies, subjects, or curricula..."
                size="md"
              />
            </div>
          )}

          <nav className="ml-auto flex shrink-0 items-center gap-2 lg:gap-2.5">
            {!isAuthenticated ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="hidden lg:inline-flex h-9 rounded-md px-3 text-sm font-medium text-foreground/90 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/40 hover:text-emerald-800 dark:hover:text-emerald-300"
                  onClick={() =>
                    setAuthModalState({
                      open: true,
                      tab: "signup",
                      flowMode: "create_org",
                      returnTo: APP_ROUTES.ONBOARDING_CREATE_ORGANIZATION,
                      title: "Create your tutoring academy",
                      description:
                        "Sign up to launch your academy workspace and publish to Eduvia.",
                    })
                  }
                >
                  Create an Academy
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="hidden lg:inline-flex h-9 rounded-md px-3 text-sm font-medium text-foreground/90 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/40 hover:text-emerald-800 dark:hover:text-emerald-300"
                  onClick={() =>
                    setAuthModalState({
                      open: true,
                      tab: "signup",
                      preferredRole: "teacher",
                      returnTo: APP_ROUTES.MARKETPLACE_SUBJECTS,
                      title: "Teach on Eduvia",
                      description:
                        "Create your educator profile to apply to academies or run live classes.",
                    })
                  }
                >
                  Teach on Eduvia
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="hidden sm:inline-flex h-9 rounded-md border-emerald-700 dark:border-emerald-500 px-4 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-800 dark:hover:text-emerald-300"
                  onClick={() =>
                    setAuthModalState({
                      open: true,
                      tab: "login",
                    })
                  }
                >
                  Sign in
                </Button>

                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  className="hidden sm:inline-flex h-9 rounded-md bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800"
                  onClick={() =>
                    setAuthModalState({
                      open: true,
                      tab: "signup",
                    })
                  }
                >
                  Join
                </Button>
              </>
            ) : (
              <>
                {/* Notifications */}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="relative size-9 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                  onClick={() => navigate(APP_ROUTES.NOTIFICATIONS)}
                  aria-label="Notifications"
                >
                  <Bell className="size-4" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 flex size-2">
                      <span className="relative inline-flex size-2 rounded-full bg-emerald-600" />
                    </span>
                  )}
                </Button>

                {/* User Menu */}
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <button
                        type="button"
                        className="flex items-center gap-2 rounded-full border border-border bg-background py-1 pl-1 pr-2.5 hover:bg-muted/70 transition-colors cursor-pointer"
                      >
                        <Avatar className="size-7 rounded-full">
                          <AvatarImage
                            src={currentUser?.user.image ?? undefined}
                            alt={displayName}
                          />
                          <AvatarFallback className="bg-emerald-700 text-white text-[11px] font-bold">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <ChevronDown className="size-3.5 text-muted-foreground" />
                      </button>
                    }
                  />
                  <DropdownMenuContent
                    align="end"
                    className="w-60 border-border bg-background text-foreground shadow-lg"
                  >
                    <DropdownMenuGroup>
                      <DropdownMenuLabel className="font-normal">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-sm font-semibold text-foreground truncate">
                            {displayName}
                          </span>
                          <span className="text-xs text-muted-foreground truncate">
                            {currentUser?.user.email}
                          </span>
                        </div>
                      </DropdownMenuLabel>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator className="bg-slate-200" />

                    {isTeacher && hasActiveOrg && (
                      <DropdownMenuItem
                        className="cursor-pointer font-semibold text-emerald-700 dark:text-emerald-400"
                        onClick={() => navigate(APP_ROUTES.DASHBOARD)}
                      >
                        <span>Switch to Dashboard</span>
                      </DropdownMenuItem>
                    )}

                    {isTeacher && !hasActiveOrg && (
                      <DropdownMenuItem
                        className="cursor-pointer font-semibold text-emerald-700 dark:text-emerald-400"
                        onClick={() =>
                          navigate(APP_ROUTES.ONBOARDING_CREATE_ORGANIZATION)
                        }
                      >
                        <Building2 className="size-4" />
                        <span>Create Academy</span>
                      </DropdownMenuItem>
                    )}

                    {isTeacher && (
                      <DropdownMenuItem
                        className="cursor-pointer"
                        onClick={() => navigate(APP_ROUTES.MY_APPLICATIONS)}
                      >
                        <FileCheck2 className="size-4" />
                        <span>My Applications</span>
                      </DropdownMenuItem>
                    )}

                    {isParent && (
                      <DropdownMenuGroup>
                        <DropdownMenuItem
                          className="cursor-pointer"
                          onClick={() => navigate(APP_ROUTES.CHILDREN)}
                        >
                          <Users className="size-4" />
                          <span>My Children</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="cursor-pointer"
                          onClick={() => navigate(APP_ROUTES.CALENDAR)}
                        >
                          <Calendar className="size-4" />
                          <span>Calendar</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="cursor-pointer"
                          onClick={() => navigate(APP_ROUTES.MESSAGES)}
                        >
                          <MessageSquare className="size-4" />
                          <span>Messages</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="cursor-pointer"
                          onClick={() => navigate(APP_ROUTES.CHILDREN_PROGRESS)}
                        >
                          <LineChart className="size-4" />
                          <span>Progress &amp; Reports</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="cursor-pointer"
                          onClick={() => navigate(APP_ROUTES.BILLING)}
                        >
                          <CreditCard className="size-4" />
                          <span>Tuition &amp; Billing</span>
                        </DropdownMenuItem>
                      </DropdownMenuGroup>
                    )}

                    <DropdownMenuItem
                      className="cursor-pointer"
                      onClick={() =>
                        useSettingsDialog.getState().openSettings()
                      }
                    >
                      <Settings className="size-4" />
                      <span>Settings</span>
                    </DropdownMenuItem>

                    <DropdownMenuSeparator className="bg-slate-200" />
                    <DropdownMenuItem
                      variant="destructive"
                      className="cursor-pointer"
                      onClick={handleSignOut}
                    >
                      <LogOut className="size-4" />
                      <span>Sign out</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            )}

            {!isAuthenticated && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="lg:hidden size-9 text-foreground/90"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              >
                {mobileMenuOpen ? (
                  <X className="size-5" />
                ) : (
                  <Menu className="size-5" />
                )}
              </Button>
            )}
          </nav>
        </div>

        {/* Mobile full-width responsive search strip */}
        {showHeaderSearch && (
          <div className="sm:hidden border-t border-border bg-background px-4 py-2.5">
            <MarketplaceSearchBar
              value={searchValue}
              onChange={setSearchValue}
              onSubmit={handleSearchSubmit}
              placeholder="Search academies, subjects, or curricula..."
              size="md"
            />
          </div>
        )}

        {/* Fiverr-style Category Sub-Navigation + Grouped Full-Width Hover Mega-Dropdown */}
        {showCategorySubHeader && (
          <div
            className="relative border-t border-border bg-background animate-in fade-in duration-150"
            onMouseLeave={() => setHoveredCategory(null)}
          >
            <div className="mx-auto flex h-11 max-w-7xl items-center px-4 sm:px-6 lg:px-8">
              <button
                type="button"
                aria-label="Scroll categories left"
                onClick={() => scrollSubjects("left")}
                className="mr-1 grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <ChevronLeft className="size-4" />
              </button>

              <div
                ref={subBarRef}
                className="flex flex-1 items-center gap-6 overflow-x-auto scroll-smooth no-scrollbar px-1"
              >
                {categoryGroups.map((group) => {
                  const isHovered = hoveredCategory === group.category;
                  const catSlug = toCategorySlug(group.category);
                  return (
                    <Link
                      key={group.category}
                      to={subjectBrowseRoute(catSlug)}
                      onMouseEnter={() => setHoveredCategory(group.category)}
                      onFocus={() => setHoveredCategory(group.category)}
                      onClick={() => setHoveredCategory(null)}
                      className={`shrink-0 whitespace-nowrap border-b-2 py-2.5 text-sm font-medium transition-colors ${
                        isHovered
                          ? "border-emerald-700 text-foreground"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {group.category}
                    </Link>
                  );
                })}
              </div>

              <button
                type="button"
                aria-label="Scroll categories right"
                onClick={() => scrollSubjects("right")}
                className="ml-1 grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>

            {/* Fiverr Grouped Multi-Column Catalog Hover Dropdown */}
            {hoveredCategoryGroup && (
              <div className="absolute left-0 right-0 top-full z-50 border-t border-b border-border bg-background shadow-xl">
                <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
                  <div className="columns-1 gap-8 space-y-6 sm:columns-2 lg:columns-4">
                    {hoveredMegaColumns.map((group) => (
                      <div
                        key={group.title}
                        className="break-inside-avoid space-y-2.5"
                      >
                        <h4 className="text-sm font-bold text-foreground">
                          {group.title}
                        </h4>
                        <ul className="space-y-2">
                          {group.items.map((item) => {
                            const baseRoute = subjectBrowseRoute(
                              item.categorySlug,
                              item.subjectSlug,
                            );
                            const href = item.query
                              ? `${baseRoute}?q=${encodeURIComponent(item.query)}`
                              : baseRoute;
                            return (
                              <li key={`${group.title}-${item.label}`}>
                                <Link
                                  to={href}
                                  onClick={() => setHoveredCategory(null)}
                                  className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
                                >
                                  <span>{item.label}</span>
                                  {item.badge && (
                                    <Badge
                                      variant="outline"
                                      className="h-4 border-pink-200 bg-pink-50/50 px-1.5 text-[9px] font-semibold uppercase tracking-wide text-pink-600"
                                    >
                                      {item.badge}
                                    </Badge>
                                  )}
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Mobile / Tablet Drawer (Unauthenticated Visitors) */}
        {!isAuthenticated && mobileMenuOpen && (
          <div className="lg:hidden border-t border-border bg-background px-4 py-4 space-y-4">
            <MarketplaceSearchBar
              value={searchValue}
              onChange={setSearchValue}
              onSubmit={handleSearchSubmit}
              placeholder="Search tutoring academies or subjects..."
              size="md"
            />

            <div className="flex flex-col gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  className="justify-start px-3 text-sm font-medium text-foreground/90"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAuthModalState({
                      open: true,
                      tab: "signup",
                      flowMode: "create_org",
                      returnTo: APP_ROUTES.ONBOARDING_CREATE_ORGANIZATION,
                      title: "Create your tutoring academy",
                      description:
                        "Sign up to launch your academy workspace and publish to Eduvia.",
                    });
                  }}
                >
                  Create an Academy
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="justify-start px-3 text-sm font-medium text-foreground/90"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAuthModalState({
                      open: true,
                      tab: "signup",
                      preferredRole: "teacher",
                      returnTo: APP_ROUTES.MARKETPLACE_SUBJECTS,
                      title: "Teach on Eduvia",
                      description:
                        "Create your educator profile to apply to academies or run live classes.",
                    });
                  }}
                >
                  Teach on Eduvia
                </Button>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    className="border-emerald-700 text-emerald-700 dark:text-emerald-400"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setAuthModalState({ open: true, tab: "login" });
                    }}
                  >
                    Sign in
                  </Button>
                  <Button
                    type="button"
                    className="bg-emerald-700 text-white hover:bg-emerald-800"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setAuthModalState({ open: true, tab: "signup" });
                    }}
                  >
                    Join
                  </Button>
                </div>
              </div>
          </div>
        )}
      </header>

      <AuthModal
        open={authModalState.open}
        onOpenChange={(open) => {
          setAuthModalState((prev) => ({ ...prev, open }));
          if (!open && searchParams.has("auth")) {
            const next = new URLSearchParams(searchParams);
            next.delete("auth");
            next.delete("mode");
            next.delete("role");
            next.delete("returnTo");
            setSearchParams(next, { replace: true });
          }
        }}
        defaultTab={authModalState.tab}
        returnTo={authModalState.returnTo}
        preferredRole={authModalState.preferredRole}
        flowMode={authModalState.flowMode}
        title={authModalState.title}
        description={authModalState.description}
      />
    </>
  );
}
