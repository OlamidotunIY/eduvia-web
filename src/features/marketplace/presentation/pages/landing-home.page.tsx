import { ArrowRight } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useHeroSearchVisibility } from "@/app/shell/marketplace/use-hero-search";
import heroLearningImg from "@/assets/marketplace/hero-learning.jpg";
import promoAcademyImg from "@/assets/marketplace/promo-academy.jpg";
import showcaseParentsImg from "@/assets/marketplace/showcase-parents.jpg";
import { AuthModal } from "@/features/authentication";
import { usePlatformSubjectsTaxonomyQuery } from "@/features/curriculum";
import { useMarketplaceOrganizationsQuery } from "@/features/organization";
import {
  APP_ROUTES,
  subjectBrowseRoute,
} from "@/shared/constant/routes.constants";
import { toCategorySlug } from "../utils/platform-subject-categories";
import { Button, buttonVariants } from "@/shared/ui/button";
import {
  AiPromoBanner,
  CategoryShowcaseSection,
  FaqSection,
  MarketplaceSearchBar,
  RoleExplorer,
  TestimonialsSection,
  TrendingAcademiesSection,
} from "../components";

const FALLBACK_QUICK_TOPICS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Python Programming",
  "English Language",
];

export function LandingHomePage() {
  const navigate = useNavigate();
  const { setHeroSearchVisible, setPastHero, setPastCategoryHeader } =
    useHeroSearchVisibility();
  const marketplaceQuery = useMarketplaceOrganizationsQuery();
  const taxonomyQuery = usePlatformSubjectsTaxonomyQuery();
  const organizations = useMemo(
    () => marketplaceQuery.data ?? [],
    [marketplaceQuery.data],
  );

  const popularHeroSubjects = useMemo(() => {
    const items = taxonomyQuery.data;
    if (!items || items.length === 0) {
      return FALLBACK_QUICK_TOPICS.map((name) => ({
        name,
        to: `${APP_ROUTES.MARKETPLACE_SUBJECTS}?q=${encodeURIComponent(name)}`,
      }));
    }
    const featured = items.filter((s) => s.featured);
    const pool = featured.length >= 5 ? featured : items;
    return pool.slice(0, 5).map((s) => ({
      name: s.name,
      to: subjectBrowseRoute(
        toCategorySlug(s.category),
        s.slug ?? toCategorySlug(s.name),
      ),
    }));
  }, [taxonomyQuery.data]);

  const heroSectionRef = useRef<HTMLElement | null>(null);
  const heroSearchRef = useRef<HTMLDivElement | null>(null);

  const [heroSearch, setHeroSearch] = useState("");
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useLayoutEffect(() => {
    setHeroSearchVisible(true);
    setPastHero(false);
    setPastCategoryHeader(false);
    return () => {
      setHeroSearchVisible(false);
      setPastHero(false);
      setPastCategoryHeader(false);
    };
  }, [setHeroSearchVisible, setPastHero, setPastCategoryHeader]);

  useEffect(() => {
    const searchEl = heroSearchRef.current;
    const heroEl = heroSectionRef.current;

    const searchObserver =
      searchEl &&
      new IntersectionObserver(
        ([entry]) => {
          setHeroSearchVisible(entry.isIntersecting);
        },
        { rootMargin: "-72px 0px 0px 0px", threshold: 0.1 },
      );

    const heroObserver =
      heroEl &&
      new IntersectionObserver(
        ([entry]) => {
          setPastHero(!entry.isIntersecting);
        },
        { rootMargin: "-72px 0px 0px 0px", threshold: 0.01 },
      );

    if (searchEl && searchObserver) {
      searchObserver.observe(searchEl);
    }
    if (heroEl && heroObserver) {
      heroObserver.observe(heroEl);
    }

    return () => {
      searchObserver?.disconnect();
      heroObserver?.disconnect();
    };
  }, [setHeroSearchVisible, setPastHero]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = heroSearch.trim();
    navigate(
      trimmed
        ? `${APP_ROUTES.MARKETPLACE_SUBJECTS}?q=${encodeURIComponent(trimmed)}`
        : APP_ROUTES.MARKETPLACE_SUBJECTS,
    );
  };

  return (
    <div className="w-full bg-background text-foreground">
      {/* 1. Edge-to-Edge Fiverr Hero Banner touching header directly (ZERO outer box padding / rounded container) */}
      <section
        ref={heroSectionRef}
        className="relative w-full overflow-hidden bg-slate-900 min-h-[470px] lg:min-h-[540px] flex items-center"
      >
        <img
          src={heroLearningImg}
          alt="Student connecting live with a tutor in a bright study room"
          className="absolute inset-0 h-full w-full object-cover object-center lg:object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/60 to-slate-950/20" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-6">
            <h1 className="font-heading text-3xl font-bold tracking-tight text-white sm:text-5xl leading-[1.1]">
              Find trusted tutoring academies for your child — or teach live
            </h1>
            <p className="max-w-xl text-sm sm:text-base text-slate-200 leading-relaxed">
              Explore verified K-12 academies with live interactive classrooms
              and transparent tuition plans, or apply to open educator roles.
            </p>

            {/* Unified Fiverr Rectangular Search Bar (watched by IntersectionObserver) */}
            <div ref={heroSearchRef} className="max-w-xl">
              <MarketplaceSearchBar
                value={heroSearch}
                onChange={setHeroSearch}
                onSubmit={handleHeroSearch}
                placeholder="What subject or academy are you looking for?"
                size="lg"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-200">
              <span className="font-semibold text-white">Popular:</span>
              {popularHeroSubjects.map((topic) => (
                <button
                  key={topic.name}
                  type="button"
                  onClick={() => navigate(topic.to)}
                  className="inline-flex items-center gap-1 rounded-md border border-white/30 bg-white/10 px-3 py-1 font-medium text-white backdrop-blur-xs hover:bg-white/20 transition-colors cursor-pointer"
                >
                  <span>{topic.name}</span>
                  <ArrowRight className="size-3" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Fiverr-Style Backend Category Tabs & 12-Card Visual Mosaic */}
      <CategoryShowcaseSection
        onCategoryHeaderPassedChange={setPastCategoryHeader}
      />

      {/* 3. Trending Tutoring Academies Carousel */}
      <TrendingAcademiesSection
        organizations={organizations}
        isLoading={marketplaceQuery.isLoading}
        onLaunchAcademy={() => setAuthModalOpen(true)}
      />

      {/* 4. Dark Editorial Eduvia AI Banner (Fiverr AI Experts Style) */}
      <AiPromoBanner />

      {/* 5. Role Showcase (Families, Teachers, Founders, Students) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 space-y-8">
        <div className="max-w-2xl space-y-2">
          <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            How Eduvia works for every role
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            Select your perspective to explore the marketplace and classroom
            experience.
          </p>
        </div>

        <RoleExplorer />
      </section>

      {/* 6. Dual Audience Banners (For Families vs Academy Founders) */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="grid overflow-hidden rounded-2xl border border-border bg-muted/40 sm:grid-cols-5">
            <div className="sm:col-span-2 aspect-[4/3] sm:aspect-auto bg-muted">
              <img
                src={showcaseParentsImg}
                alt="Parent and teenager reviewing tuition progress together"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-between p-6 sm:col-span-3 space-y-4">
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  For Parents &amp; Guardians
                </span>
                <h3 className="font-heading text-xl font-bold text-foreground">
                  Consistent tutoring with clear weekly progress
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Compare academies side by side, set up separate student logins,
                  and read teacher-approved reports after every session.
                </p>
              </div>
              <div>
                <Link
                  to={APP_ROUTES.MARKETPLACE_SUBJECTS}
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                    className:
                      "rounded-md border-border bg-background font-semibold text-foreground hover:bg-muted gap-1.5",
                  })}
                >
                  Explore Subjects
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>
          </div>

          <div className="grid overflow-hidden rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 sm:grid-cols-5">
            <div className="sm:col-span-2 aspect-[4/3] sm:aspect-auto bg-emerald-100 dark:bg-emerald-950">
              <img
                src={promoAcademyImg}
                alt="Educator hosting an academy class on tablet"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-between p-6 sm:col-span-3 space-y-4">
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  For Tutoring Founders &amp; Tutors
                </span>
                <h3 className="font-heading text-xl font-bold text-foreground">
                  Launch your academy or apply to teach
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Create your organization, enable public Marketplace listing,
                  recruit teachers, and run live classrooms with built-in billing.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  className="rounded-md bg-emerald-700 font-semibold text-white hover:bg-emerald-800 gap-1.5"
                  onClick={() => setAuthModalOpen(true)}
                >
                  Create an Academy
                  <ArrowRight className="size-3.5" />
                </Button>
                <Link
                  to={`${APP_ROUTES.MARKETPLACE_SUBJECTS}?hiring=true`}
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                    className:
                      "rounded-md border-emerald-800/30 dark:border-emerald-700/60 bg-background font-semibold text-emerald-900 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60",
                  })}
                >
                  Apply to Teach
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Testimonials Before FAQ */}
      <TestimonialsSection />

      {/* 8. Interactive FAQ Section */}
      <FaqSection />

      <AuthModal
        open={authModalOpen}
        onOpenChange={setAuthModalOpen}
        defaultTab="signup"
        returnTo={APP_ROUTES.ONBOARDING_CREATE_ORGANIZATION}
        preferredRole="teacher"
        flowMode="create_org"
        title="Launch your tutoring academy"
        description="Sign in or create an educator account to register your academy on Eduvia."
      />
    </div>
  );
}
