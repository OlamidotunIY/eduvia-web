import { Home, Play } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { usePlatformSubjectsTaxonomyQuery } from "@/features/curriculum";
import {
  APP_ROUTES,
  subjectBrowseRoute,
} from "@/shared/constant/routes.constants";
import {
  resolveCategoryAndSubjectFromSlugs,
  toCategorySlug,
} from "@/shared/domain";
import { authStore, sessionStore } from "@/shared/store";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/shared/ui/breadcrumb";
import { stripRichTextToPlainText } from "@/shared/ui/rich-text-editor";
import { useMarketplaceOrganizationsQuery } from "../../application";
import {
  BrowseFiltersBar,
  BrowseResultsGrid,
  type MarketplaceBrowseFilters,
} from "../components/browse";

export function MarketplaceBrowsePage() {
  const navigate = useNavigate();
  const { categorySlug, subjectSlug } = useParams<{
    categorySlug?: string;
    subjectSlug?: string;
  }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const isAuthenticated = authStore((state) => state.isAuthenticated());
  const currentUser = sessionStore((state) => state.currentUser);
  const userType = currentUser?.user.userType;
  const isParent = Boolean(isAuthenticated && userType === "parent");
  const isTeacher = Boolean(isAuthenticated && userType === "teacher");
  const hasActiveOrg = Boolean(currentUser?.activeOrganization);

  const marketplaceQuery = useMarketplaceOrganizationsQuery();
  const taxonomyQuery = usePlatformSubjectsTaxonomyQuery();
  const organizations = useMemo(
    () => marketplaceQuery.data ?? [],
    [marketplaceQuery.data],
  );

  const queryParamQ = searchParams.get("q") ?? "";
  const initialHiring = searchParams.get("hiring") === "1";

  const [filters, setFilters] = useState<MarketplaceBrowseFilters>({
    maxMonthlyBudget: "all",
    billingInterval: "all",
    selectedCountry: "all",
    tuitionOnly: false,
    hiringOnly: initialHiring,
    sortBy: "recommended",
  });

  const resolvedRoute = useMemo(
    () =>
      resolveCategoryAndSubjectFromSlugs(
        taxonomyQuery.data,
        categorySlug,
        subjectSlug,
      ),
    [taxonomyQuery.data, categorySlug, subjectSlug],
  );

  const activeCategoryName = resolvedRoute.categoryGroup?.category ?? null;
  const activeSubjectObj = resolvedRoute.subject ?? null;
  const effectiveSubjectName = activeSubjectObj?.name ?? "";

  const availableCountries = useMemo(
    () =>
      Array.from(
        new Set(organizations.map((org) => org.country).filter(Boolean)),
      ).sort(),
    [organizations],
  );

  const filtered = useMemo(() => {
    const query = queryParamQ.trim();
    const list = organizations.filter((org) => {
      if (filters.hiringOnly && !org.isHiring()) return false;
      if (filters.tuitionOnly && !org.hasPlans()) return false;
      if (
        filters.selectedCountry !== "all" &&
        org.country !== filters.selectedCountry
      ) {
        return false;
      }
      if (filters.billingInterval !== "all") {
        const orgInterval = (
          org.startingPrice?.billingInterval ?? ""
        ).toLowerCase();
        if (orgInterval !== filters.billingInterval) return false;
      }
      if (filters.maxMonthlyBudget !== "all") {
        const cap = Number(filters.maxMonthlyBudget);
        const priceMinor = org.startingPrice?.amount;
        if (!Number.isFinite(priceMinor) || (priceMinor ?? 0) / 100 > cap) {
          return false;
        }
      }
      if (effectiveSubjectName) {
        const needle = effectiveSubjectName.toLowerCase();
        const hasSubject = org.subjects.some((s) =>
          s.name.toLowerCase().includes(needle),
        );
        const matchesDesc = stripRichTextToPlainText(org.description)
          .toLowerCase()
          .includes(needle);
        if (!hasSubject && !matchesDesc) return false;
      } else if (activeCategoryName && resolvedRoute.categoryGroup) {
        const categoryNames = resolvedRoute.categoryGroup.subjects.map((s) =>
          s.name.toLowerCase(),
        );
        const matchesAnySubject = org.subjects.some((s) =>
          categoryNames.some(
            (catName) =>
              s.name.toLowerCase().includes(catName) ||
              catName.includes(s.name.toLowerCase()),
          ),
        );
        const matchesDesc = categoryNames.some((catName) =>
          stripRichTextToPlainText(org.description).toLowerCase().includes(catName),
        );
        if (!matchesAnySubject && !matchesDesc) return false;
      }
      if (query && !org.matchesSearch(query)) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    if (filters.sortBy === "name_asc") {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else if (filters.sortBy === "students_desc") {
      sorted.sort((a, b) => b.studentCount - a.studentCount);
    } else if (filters.sortBy === "teachers_desc") {
      sorted.sort((a, b) => b.teacherCount - a.teacherCount);
    } else if (filters.sortBy === "price_asc") {
      sorted.sort((a, b) => {
        const pa = a.startingPrice?.amount ?? Number.MAX_SAFE_INTEGER;
        const pb = b.startingPrice?.amount ?? Number.MAX_SAFE_INTEGER;
        return pa - pb;
      });
    }
    return sorted;
  }, [
    organizations,
    filters,
    effectiveSubjectName,
    activeCategoryName,
    resolvedRoute.categoryGroup,
    queryParamQ,
  ]);

  const pageTitle = activeSubjectObj
    ? activeSubjectObj.name
    : activeCategoryName
      ? activeCategoryName
      : queryParamQ.trim()
        ? `Results for "${queryParamQ.trim()}"`
        : "All Subjects & Tutoring Academies";

  const pageDescription = activeSubjectObj?.description
    ? activeSubjectObj.description
    : activeCategoryName
      ? `Discover vetted tutoring academies offering live instruction across ${activeCategoryName}.`
      : "Explore academies by subject from the navigation bar, compare tuition plans, or apply to open teaching positions.";

  const hasFilters = Boolean(
    queryParamQ.trim() ||
      filters.hiringOnly ||
      filters.tuitionOnly ||
      filters.selectedCountry !== "all" ||
      filters.maxMonthlyBudget !== "all" ||
      filters.billingInterval !== "all",
  );

  const clearAllFilters = () => {
    setFilters({
      maxMonthlyBudget: "all",
      billingInterval: "all",
      selectedCountry: "all",
      tuitionOnly: false,
      hiringOnly: false,
      sortBy: "recommended",
    });
    const next = new URLSearchParams(searchParams);
    next.delete("q");
    next.delete("hiring");
    setSearchParams(next, { replace: true });
  };

  const clearSearchQuery = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("q");
    setSearchParams(next);
  };

  const audienceMode = isParent ? "parent" : isTeacher ? "teacher" : "auto";

  return (
    <div className="w-full bg-background text-foreground">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <Link
                to={APP_ROUTES.HOME}
                className="inline-flex items-center text-muted-foreground hover:text-foreground"
                aria-label="Home"
              >
                <Home className="size-3.5" />
              </Link>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              {activeCategoryName || activeSubjectObj ? (
                <Link
                  to={APP_ROUTES.MARKETPLACE_SUBJECTS}
                  className="transition-colors hover:text-foreground"
                >
                  Subjects
                </Link>
              ) : (
                <BreadcrumbPage className="text-foreground">
                  Subjects
                </BreadcrumbPage>
              )}
            </BreadcrumbItem>
            {activeCategoryName && (
              <>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  {activeSubjectObj ? (
                    <Link
                      to={subjectBrowseRoute(
                        toCategorySlug(activeCategoryName),
                      )}
                      className="transition-colors hover:text-foreground"
                    >
                      {activeCategoryName}
                    </Link>
                  ) : (
                    <BreadcrumbPage className="text-foreground">
                      {activeCategoryName}
                    </BreadcrumbPage>
                  )}
                </BreadcrumbItem>
                {activeSubjectObj && (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbPage className="text-foreground">
                        {activeSubjectObj.name}
                      </BreadcrumbPage>
                    </BreadcrumbItem>
                  </>
                )}
              </>
            )}
          </BreadcrumbList>
        </Breadcrumb>

        <div className="space-y-1.5">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {pageTitle}
          </h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <p className="max-w-3xl">{pageDescription}</p>
            <Link
              to={APP_ROUTES.PLATFORM}
              className="inline-flex items-center gap-1.5 font-semibold text-foreground hover:text-emerald-700 dark:hover:text-emerald-400 shrink-0"
            >
              <span className="grid size-4 place-items-center rounded-full bg-foreground text-background">
                <Play className="size-2.5 fill-current ml-0.5" />
              </span>
              <span>How Eduvia Works</span>
            </Link>
          </div>
        </div>

        <BrowseFiltersBar
          filters={filters}
          availableCountries={availableCountries}
          resultsCount={filtered.length}
          searchQuery={queryParamQ}
          hasFilters={hasFilters}
          onFiltersChange={setFilters}
          onClearSearchQuery={clearSearchQuery}
          onClearAllFilters={clearAllFilters}
        />

        <BrowseResultsGrid
          organizations={filtered}
          isLoading={marketplaceQuery.isLoading}
          audienceMode={audienceMode}
          hasFilters={hasFilters}
          activeSubjectName={activeSubjectObj?.name}
          activeCategoryName={activeCategoryName}
          isTeacher={isTeacher}
          hasActiveOrg={hasActiveOrg}
          activeOrganizationName={currentUser?.activeOrganization?.name}
          onClearAllFilters={clearAllFilters}
          onNavigate={(route) => navigate(route)}
        />
      </div>
    </div>
  );
}
