import { Compass, Home, Play, Settings, X } from "lucide-react";
import { useMemo, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { usePlatformSubjectsTaxonomyQuery } from "@/features/curriculum";
import { useMarketplaceOrganizationsQuery } from "@/features/organization";
import {
  APP_ROUTES,
  subjectBrowseRoute,
} from "@/shared/constant/routes.constants";
import { authStore, sessionStore } from "@/shared/store";
import { Badge } from "@/shared/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/shared/ui/breadcrumb";
import { Button } from "@/shared/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Skeleton } from "@/shared/ui/skeleton";
import { Switch } from "@/shared/ui/switch";
import { AcademyCard } from "../components";
import {
  resolveCategoryAndSubjectFromSlugs,
  toCategorySlug,
} from "../utils/platform-subject-categories";

type SortKey =
  | "recommended"
  | "students_desc"
  | "teachers_desc"
  | "price_asc"
  | "name_asc";

const SORT_LABELS: Record<SortKey, string> = {
  recommended: "Best match",
  students_desc: "Most students",
  teachers_desc: "Most tutors",
  price_asc: "Price: Low to high",
  name_asc: "Name (A–Z)",
};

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

  const taxonomyQuery = usePlatformSubjectsTaxonomyQuery();
  const marketplaceQuery = useMarketplaceOrganizationsQuery();
  const organizations = useMemo(
    () => marketplaceQuery.data ?? [],
    [marketplaceQuery.data],
  );

  const resolvedRoute = useMemo(
    () =>
      resolveCategoryAndSubjectFromSlugs(
        taxonomyQuery.data,
        categorySlug,
        subjectSlug,
      ),
    [taxonomyQuery.data, categorySlug, subjectSlug],
  );

  const queryParamQ = searchParams.get("q") ?? "";
  const initialHiring = searchParams.get("hiring") === "true";

  const [selectedCountry, setSelectedCountry] = useState("all");
  const [maxMonthlyBudget, setMaxMonthlyBudget] = useState<string>("all");
  const [billingCycle, setBillingCycle] = useState<string>("all");
  const [hiringOnly, setHiringOnly] = useState(initialHiring);
  const [tuitionOnly, setTuitionOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("recommended");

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
    const query = queryParamQ.trim().toLowerCase();
    const list = organizations.filter((org) => {
      if (hiringOnly && !org.acceptingTeachers) return false;
      if (tuitionOnly && !org.hasTuitionPlans()) return false;
      if (selectedCountry !== "all" && org.country !== selectedCountry) {
        return false;
      }
      if (billingCycle !== "all") {
        const orgCycle = (org.startingPrice?.billingCycle ?? "").toLowerCase();
        if (orgCycle !== billingCycle) return false;
      }
      if (maxMonthlyBudget !== "all") {
        const cap = Number(maxMonthlyBudget);
        const price = org.startingPrice?.amount;
        if (!Number.isFinite(price) || (price ?? 0) > cap) return false;
      }
      if (effectiveSubjectName) {
        const needle = effectiveSubjectName.toLowerCase();
        const hasSubject = org.subjects.some((s) =>
          s.name.toLowerCase().includes(needle),
        );
        const matchesDesc = (org.description ?? "")
          .toLowerCase()
          .includes(needle);
        if (!hasSubject && !matchesDesc) return false;
      } else if (activeCategoryName && resolvedRoute.categoryGroup) {
        const categoryNames = resolvedRoute.categoryGroup.subjects.map((s) =>
          s.name.toLowerCase(),
        );
        const matchesAnySubject = org.subjects.some((s) =>
          categoryNames.some((n) => s.name.toLowerCase().includes(n)),
        );
        if (!matchesAnySubject && org.subjects.length > 0) return false;
      }

      if (query) {
        const hay = [
          org.name,
          org.description ?? "",
          org.country,
          ...org.subjects.map((s) => s.name),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === "name_asc") {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "students_desc") {
      sorted.sort((a, b) => b.studentCount - a.studentCount);
    } else if (sortBy === "teachers_desc") {
      sorted.sort((a, b) => b.teacherCount - a.teacherCount);
    } else if (sortBy === "price_asc") {
      sorted.sort((a, b) => {
        const pa = a.startingPrice?.amount ?? Number.MAX_SAFE_INTEGER;
        const pb = b.startingPrice?.amount ?? Number.MAX_SAFE_INTEGER;
        return pa - pb;
      });
    }
    return sorted;
  }, [
    organizations,
    hiringOnly,
    tuitionOnly,
    selectedCountry,
    billingCycle,
    maxMonthlyBudget,
    effectiveSubjectName,
    activeCategoryName,
    resolvedRoute.categoryGroup,
    queryParamQ,
    sortBy,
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
      hiringOnly ||
      tuitionOnly ||
      selectedCountry !== "all" ||
      maxMonthlyBudget !== "all" ||
      billingCycle !== "all",
  );

  const clearAllFilters = () => {
    setHiringOnly(false);
    setTuitionOnly(false);
    setSelectedCountry("all");
    setMaxMonthlyBudget("all");
    setBillingCycle("all");
    setSortBy("recommended");
    const next = new URLSearchParams(searchParams);
    next.delete("q");
    next.delete("hiring");
    setSearchParams(next, { replace: true });
  };

  const audienceMode = isParent ? "parent" : isTeacher ? "teacher" : "auto";

  return (
    <div className="w-full bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* 1. Breadcrumbs */}
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <Link
                to={
                  isAuthenticated
                    ? APP_ROUTES.MARKETPLACE_SUBJECTS
                    : APP_ROUTES.HOME
                }
                className="inline-flex items-center text-muted-foreground hover:text-foreground"
                aria-label="Home"
              >
                <Home className="size-3.5" />
              </Link>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              {activeCategoryName ? (
                <Link
                  to={APP_ROUTES.MARKETPLACE_SUBJECTS}
                  className="text-muted-foreground hover:text-foreground"
                >
                  Subjects
                </Link>
              ) : (
                <BreadcrumbPage className="text-foreground">
                  All Subjects
                </BreadcrumbPage>
              )}
            </BreadcrumbItem>

            {activeCategoryName && (
              <>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  {activeSubjectObj ? (
                    <Link
                      to={subjectBrowseRoute(toCategorySlug(activeCategoryName))}
                      className="text-muted-foreground hover:text-foreground"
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

        {/* 2. Clean Category / Subject Heading & Description */}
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

        {/* 3. Compact Filter Bar (No Category/Subject dropdowns — use Sub-Nav to switch subjects) */}
        <div className="flex flex-col gap-3 border-b border-border pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <Select
              value={maxMonthlyBudget}
              onValueChange={(value) => setMaxMonthlyBudget(value ?? "all")}
            >
              <SelectTrigger className="h-9 min-w-[130px] rounded-md border-border bg-background px-3 text-xs font-semibold text-foreground hover:border-ring">
                <SelectValue>
                  {maxMonthlyBudget === "all"
                    ? "Budget"
                    : `Up to ${Number(maxMonthlyBudget).toLocaleString()}`}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any Tuition</SelectItem>
                <SelectItem value="25000">Up to 25,000</SelectItem>
                <SelectItem value="50000">Up to 50,000</SelectItem>
                <SelectItem value="100000">Up to 100,000</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={billingCycle}
              onValueChange={(value) => setBillingCycle(value ?? "all")}
            >
              <SelectTrigger className="h-9 min-w-[140px] rounded-md border-border bg-background px-3 text-xs font-semibold text-foreground hover:border-ring">
                <SelectValue>
                  {billingCycle === "all"
                    ? "Billing Cycle"
                    : billingCycle.charAt(0).toUpperCase() +
                      billingCycle.slice(1)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any Billing Cycle</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="term">Per Term</SelectItem>
                <SelectItem value="annual">Annual</SelectItem>
              </SelectContent>
            </Select>

            {availableCountries.length > 0 && (
              <Select
                value={selectedCountry}
                onValueChange={(value) => setSelectedCountry(value ?? "all")}
              >
                <SelectTrigger className="h-9 min-w-[125px] rounded-md border-border bg-background px-3 text-xs font-semibold text-foreground hover:border-ring">
                  <SelectValue>
                    {selectedCountry === "all" ? "Country" : selectedCountry}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Countries</SelectItem>
                  {availableCountries.map((country) => (
                    <SelectItem key={country} value={country}>
                      {country}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-foreground/90 cursor-pointer">
              <Switch
                checked={tuitionOnly}
                onCheckedChange={setTuitionOnly}
                aria-label="Tuition plans available"
              />
              <span>Tuition plans</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-foreground/90 cursor-pointer">
              <Switch
                checked={hiringOnly}
                onCheckedChange={setHiringOnly}
                aria-label="Hiring teachers"
              />
              <span>Hiring teachers</span>
            </label>
          </div>
        </div>

        {/* Active Query Chip + Results Count & Sort Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">
              {filtered.length}{" "}
              {filtered.length === 1 ? "result" : "results"}
            </span>
            {queryParamQ.trim() && (
              <Badge
                variant="outline"
                className="gap-1 border-border bg-muted/40 text-xs text-foreground/90"
              >
                Search: &ldquo;{queryParamQ.trim()}&rdquo;
                <button
                  type="button"
                  onClick={() => {
                    const next = new URLSearchParams(searchParams);
                    next.delete("q");
                    setSearchParams(next);
                  }}
                  aria-label="Clear search term"
                  className="cursor-pointer"
                >
                  <X className="size-3" />
                </button>
              </Badge>
            )}
            {hasFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground">Sort by:</span>
            <Select
              value={sortBy}
              onValueChange={(value) => {
                if (value) setSortBy(value as SortKey);
              }}
            >
              <SelectTrigger className="h-8 border-0 bg-transparent px-1.5 text-xs font-bold text-foreground shadow-none focus:ring-0">
                <SelectValue>{SORT_LABELS[sortBy]}</SelectValue>
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="recommended">Best match</SelectItem>
                <SelectItem value="students_desc">Most students</SelectItem>
                <SelectItem value="teachers_desc">Most tutors</SelectItem>
                <SelectItem value="price_asc">Price: Low to high</SelectItem>
                <SelectItem value="name_asc">Name (A–Z)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* 4. Clean 4-Column Fiverr Listing Grid */}
        {marketplaceQuery.isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
              <div key={idx} className="space-y-3">
                <Skeleton className="aspect-[16/10] w-full rounded-lg" />
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-4 pb-8">
            {filtered.map((org) => (
              <AcademyCard
                key={org.id}
                organization={org}
                ctaMode={audienceMode}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-muted/40 px-6 py-16 text-center space-y-4">
            <div className="mx-auto grid size-12 place-items-center rounded-full bg-emerald-100 text-emerald-700 dark:text-emerald-400">
              <Compass className="size-6" />
            </div>
            <div className="space-y-2">
              <h2 className="font-heading text-xl font-bold text-foreground">
                {hasFilters
                  ? "No academies match these filters yet"
                  : activeSubjectObj || activeCategoryName
                    ? `No public academies listed for ${activeSubjectObj?.name ?? activeCategoryName} yet`
                    : "No public academies listed yet"}
              </h2>
              <p className="mx-auto max-w-md text-sm text-muted-foreground">
                {hasFilters
                  ? "Try clearing or relaxing one of your active filters."
                  : isTeacher && hasActiveOrg
                    ? `Complete the Marketplace Setup for ${currentUser?.activeOrganization?.name} to publish your academy here.`
                    : "Explore other subjects from the top bar or check back as new academies go live."}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-1">
              {hasFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={clearAllFilters}
                  className="border-border bg-background text-foreground"
                >
                  Clear filters
                </Button>
              ) : activeSubjectObj || activeCategoryName ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate(APP_ROUTES.MARKETPLACE_SUBJECTS)}
                  className="border-border bg-background text-foreground"
                >
                  Explore all subjects
                </Button>
              ) : (
                isTeacher &&
                hasActiveOrg && (
                  <Button
                    type="button"
                    className="gap-2 bg-emerald-700 text-white hover:bg-emerald-800"
                    onClick={() =>
                      navigate(APP_ROUTES.ORGANIZATION_MARKETPLACE_SETTINGS)
                    }
                  >
                    <Settings className="size-4" />
                    <span>Open Marketplace Setup</span>
                  </Button>
                )
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
