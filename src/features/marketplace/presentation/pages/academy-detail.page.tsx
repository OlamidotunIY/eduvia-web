import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Globe2,
  GraduationCap,
  Heart,
  Home,
  Search,
  Send,
  Share2,
  Sparkles,
  Star,
  UserPlus,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { AuthModal } from "@/features/authentication";
import { usePlatformSubjectsTaxonomyQuery } from "@/features/curriculum";
import {
  MarketplaceApplyDialog,
  useApplyToOrganizationMutation,
  useMarketplaceOrganizationDetailQuery,
  useMarketplaceOrganizationsQuery,
} from "@/features/organization";
import {
  AddChildDialog,
  useParentChildrenQuery,
  useSubscribeParentMutation,
} from "@/features/parent-workspace";
import {
  APP_ROUTES,
  subjectBrowseRoute,
  teacherProfileRoute,
} from "@/shared/constant/routes.constants";
import type { ApplyToOrganizationInput } from "@/shared/domain";
import { authStore, sessionStore } from "@/shared/store";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/ui/accordion";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Skeleton } from "@/shared/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { AcademyCard, resolveAcademyCover } from "../components/academy-card";
import { toCategorySlug } from "../utils/platform-subject-categories";

export function AcademyDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  const detailQuery = useMarketplaceOrganizationDetailQuery(slug);
  const allMarketplaceQuery = useMarketplaceOrganizationsQuery();
  const taxonomyQuery = usePlatformSubjectsTaxonomyQuery();
  const applyMutation = useApplyToOrganizationMutation();
  const subscribeMutation = useSubscribeParentMutation();

  const isAuthenticated = authStore((state) => state.isAuthenticated());
  const currentUser = sessionStore((state) => state.currentUser);
  const userType = currentUser?.user.userType;
  const isParent = Boolean(isAuthenticated && userType === "parent");
  const isTeacher = Boolean(isAuthenticated && userType === "teacher");

  const childrenQuery = useParentChildrenQuery();
  const children = isParent ? (childrenQuery.data ?? []) : [];

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalContext, setAuthModalContext] = useState<{
    preferredRole: "teacher" | "parent" | null;
    title: string;
    description: string;
  }>({
    preferredRole: null,
    title: "Sign in to continue",
    description: "Authenticate to complete this action on Eduvia.",
  });

  const [activePortfolioSubjectId, setActivePortfolioSubjectId] = useState<
    string | null
  >(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const [applyDialogOpen, setApplyDialogOpen] = useState(false);
  const [applySuccess, setApplySuccess] = useState(false);

  const [enrollDialogOpen, setEnrollDialogOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [selectedChildId, setSelectedChildId] = useState("");
  const [paymentProvider, setPaymentProvider] = useState<"stripe" | "paypal">(
    "stripe",
  );
  const [discountCode, setDiscountCode] = useState("");
  const [addChildOpen, setAddChildOpen] = useState(false);
  const [enrollSuccessMessage, setEnrollSuccessMessage] = useState<
    string | null
  >(null);

  const org = detailQuery.data;

  const recommendedOrganizations = useMemo(() => {
    const others = (allMarketplaceQuery.data ?? []).filter(
      (item) => item.id !== org?.id,
    );
    return others.slice(0, 3);
  }, [allMarketplaceQuery.data, org?.id]);

  const alsoViewedOrganizations = useMemo(() => {
    const others = (allMarketplaceQuery.data ?? []).filter(
      (item) => item.id !== org?.id,
    );
    return others.slice(0, 4);
  }, [allMarketplaceQuery.data, org?.id]);

  const primaryTaxonomySubject = useMemo(() => {
    if (!org || org.subjects.length === 0) return null;
    const allSubjects = taxonomyQuery.data ?? [];
    const firstOrgSub = org.subjects[0]!.name.toLowerCase();
    return (
      allSubjects.find((s) => s.name.toLowerCase() === firstOrgSub) ??
      allSubjects.find((s) => firstOrgSub.includes(s.name.toLowerCase())) ??
      null
    );
  }, [org, taxonomyQuery.data]);

  const organizationFaqs = useMemo(() => {
    if (!org) return [];
    if (org.marketplaceFaqs.length > 0) {
      return org.marketplaceFaqs.map((faq, idx) => ({
        id: `custom-faq-${idx}`,
        question: faq.question,
        answer: faq.answer,
      }));
    }
    const lowest = org.lowestPlan();
    const subjectNames = org.subjects.map((s) => s.name).join(", ");
    return [
      {
        id: "org-faq-subjects",
        question: `Which subjects does ${org.name} teach live?`,
        answer:
          org.subjects.length > 0
            ? `${org.name} currently runs structured instruction in ${subjectNames} with live interactive classroom boards and weekly assignments.`
            : `${org.name} configures live K-12 cohorts and custom tutoring tracks across core academic subjects.`,
      },
      {
        id: "org-faq-tuition",
        question: "How does monthly or recurring tuition billing work?",
        answer: lowest
          ? `Tuition plans start at ${lowest.currency} ${lowest.priceAmount.toLocaleString()} per ${lowest.billingInterval} (${lowest.lessonsPerInterval} lessons per ${lowest.billingInterval}). You can link your child profile and manage subscriptions directly from your Parent workspace.`
          : `You can contact ${org.name} directly to confirm available cohorts and tailored family tuition arrangements.`,
      },
      {
        id: "org-faq-reports",
        question: "Will parents receive progress updates after lessons?",
        answer:
          "Yes. Teachers record attendance, board work, and structured lesson reports inside Eduvia so parents can review mastery milestones after scheduled sessions.",
      },
      ...(org.acceptingTeachers
        ? [
            {
              id: "org-faq-hiring",
              question: `How can qualified educators apply to teach at ${org.name}?`,
              answer:
                "Click Apply to Teach on this page, select the subjects you qualify to instruct, and attach your teaching experience. Applications are reviewed directly by the academy team.",
            },
          ]
        : []),
    ];
  }, [org]);

  const aiSummaryBullets = useMemo(() => {
    if (!org) return [];
    const bullets: string[] = [];
    const lowest = org.lowestPlan();
    if (org.subjects.length > 0) {
      bullets.push(
        `Covers ${org.subjects.length} active subject${org.subjects.length === 1 ? "" : "s"} including ${org.subjects
          .slice(0, 4)
          .map((s) => s.name)
          .join(", ")}.`,
      );
    } else {
      bullets.push(
        `Runs structured live online tutoring classrooms hosted by ${org.name} (${org.country}).`,
      );
    }
    if (lowest) {
      bullets.push(
        `Tuition starts at ${lowest.currency} ${lowest.priceAmount.toLocaleString()} / ${lowest.billingInterval} (${lowest.lessonsPerInterval} scheduled lessons).`,
      );
    }
    bullets.push(
      `Operates ${org.activeClassroomCount} active classroom${org.activeClassroomCount === 1 ? "" : "s"} with ${org.teacherCount} verified educator${org.teacherCount === 1 ? "" : "s"} and ${org.studentCount} enrolled learner${org.studentCount === 1 ? "" : "s"}.`,
    );
    if (org.acceptingTeachers) {
      const hiringSubjectNames = org.subjects
        .filter((s) => org.acceptingTeachersFor.includes(s.id))
        .map((s) => s.name);
      bullets.push(
        hiringSubjectNames.length > 0
          ? `Currently recruiting educators for ${hiringSubjectNames.join(", ")}.`
          : "Currently accepting applications from qualified tutors.",
      );
    }
    return bullets;
  }, [org]);

  const openBlockedAuthModal = (intentType: "teacher" | "parent") => {
    setAuthModalContext(
      intentType === "teacher"
        ? {
            preferredRole: "teacher",
            title: "Sign in to apply as a teacher",
            description:
              "Create or sign in to your Eduvia account, and we will bring you right back to submit your application.",
          }
        : {
            preferredRole: "parent",
            title: "Sign in to enroll your child",
            description:
              "Create or sign in to your parent account, and we will return you straight to this academy to finish enrollment.",
          },
    );
    setAuthModalOpen(true);
  };

  const handleApplyClick = () => {
    if (!isAuthenticated) {
      openBlockedAuthModal("teacher");
      return;
    }
    if (isParent) return;
    applyMutation.reset();
    setApplyDialogOpen(true);
  };

  const handleEnrollClick = (planId?: string) => {
    if (!isAuthenticated) {
      openBlockedAuthModal("parent");
      return;
    }
    if (isTeacher) return;
    const defaultPlanId = planId ?? org?.plans[0]?.id ?? "";
    setSelectedPlanId(defaultPlanId);
    if (!selectedChildId && children[0]) {
      setSelectedChildId(children[0].id);
    }
    subscribeMutation.reset();
    setEnrollDialogOpen(true);
  };

  const handleSubmitApplication = (
    organizationId: string,
    input: ApplyToOrganizationInput,
  ) => {
    applyMutation.mutate(
      { organizationId, ...input },
      {
        onSuccess: () => {
          setApplyDialogOpen(false);
          setApplySuccess(true);
        },
      },
    );
  };

  const handleConfirmEnrollment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!org || !selectedPlanId || !selectedChildId) return;

    const child = children.find((c) => c.id === selectedChildId);
    const plan = org.plans.find((p) => p.id === selectedPlanId);

    subscribeMutation.mutate(
      {
        orgId: org.id,
        planId: selectedPlanId,
        studentId: selectedChildId,
        provider: paymentProvider,
        providerSubscriptionId: `web_${paymentProvider}_${Date.now()}`,
        discountCode: discountCode.trim() || undefined,
      },
      {
        onSuccess: () => {
          setEnrollDialogOpen(false);
          setEnrollSuccessMessage(
            `${child?.firstName ?? "Learner"} is now subscribed to ${plan?.name ?? org.name}. Check your Calendar and Billing tabs for upcoming details.`,
          );
        },
      },
    );
  };

  const handleShareCopy = () => {
    if (typeof window !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(window.location.href);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    }
  };

  if (detailQuery.isPending) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6 bg-background">
        <Skeleton className="h-5 w-60" />
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-5">
            <Skeleton className="h-9 w-3/4" />
            <Skeleton className="aspect-video w-full rounded-lg" />
            <Skeleton className="h-40 w-full rounded-lg" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-80 w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (detailQuery.error || !org) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center justify-center px-4 py-20 text-center bg-background">
        <h1 className="font-heading text-2xl font-bold text-foreground">
          Academy not available
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This organization has not been published to the Eduvia Marketplace or
          could not be found.
        </p>
        <Button
          type="button"
          variant="outline"
          className="mt-5 border-border"
          onClick={() => navigate(APP_ROUTES.MARKETPLACE_SUBJECTS)}
        >
          Back to Subjects
        </Button>
      </div>
    );
  }

  const orgEntityForApply = org.toMarketplaceOrganization();
  const heroCoverUrl = resolveAcademyCover(orgEntityForApply);
  const sidebarPlans = org.plans.slice(0, 3);
  const selectedPortfolioSubject =
    org.subjects.find((s) => s.id === activePortfolioSubjectId) ??
    org.subjects[0] ??
    null;

  const applyError =
    applyMutation.error instanceof Error
      ? applyMutation.error.message
      : applyMutation.error
        ? "Could not submit your application."
        : null;
  const subscribeError =
    subscribeMutation.error instanceof Error
      ? subscribeMutation.error.message
      : subscribeMutation.error
        ? "Could not complete tuition enrollment."
        : null;

  return (
    <div className="w-full bg-background text-foreground">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Top Breadcrumbs & Share Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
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
              {primaryTaxonomySubject ? (
                <>
                  <BreadcrumbItem>
                    <Link
                      to={subjectBrowseRoute(
                        toCategorySlug(primaryTaxonomySubject.category),
                      )}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      {primaryTaxonomySubject.category}
                    </Link>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <Link
                      to={subjectBrowseRoute(
                        toCategorySlug(primaryTaxonomySubject.category),
                        primaryTaxonomySubject.slug ??
                          toCategorySlug(primaryTaxonomySubject.name),
                      )}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      {primaryTaxonomySubject.name}
                    </Link>
                  </BreadcrumbItem>
                </>
              ) : (
                <BreadcrumbItem>
                  <Link
                    to={APP_ROUTES.MARKETPLACE_SUBJECTS}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    Subjects
                  </Link>
                </BreadcrumbItem>
              )}
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage className="text-foreground">
                  {org.name}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Save academy"
              className="border-border text-muted-foreground hover:text-foreground"
            >
              <Heart className="size-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Share academy"
              onClick={handleShareCopy}
              className="border-border text-muted-foreground hover:text-foreground"
            >
              {copiedShare ? (
                <Check className="size-4 text-emerald-700 dark:text-emerald-400" />
              ) : (
                <Share2 className="size-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Action Status Alerts */}
        {applySuccess && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/35 p-4 text-sm text-emerald-900 dark:text-emerald-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
              <span>
                Application submitted to <strong>{org.name}</strong>. Track its
                status under My Applications.
              </span>
            </div>
            <Link
              to={APP_ROUTES.MY_APPLICATIONS}
              className="font-semibold text-emerald-800 dark:text-emerald-300 underline"
            >
              View My Applications
            </Link>
          </div>
        )}

        {enrollSuccessMessage && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/35 p-4 text-sm text-emerald-900 dark:text-emerald-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
              <span>{enrollSuccessMessage}</span>
            </div>
            <Link
              to={APP_ROUTES.BILLING}
              className="font-semibold text-emerald-800 dark:text-emerald-300 underline"
            >
              View Billing
            </Link>
          </div>
        )}

        {/* Main 2-Column Fiverr Gig/Organization Layout */}
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          {/* LEFT 8 COLUMNS — Borderless editorial canvas matching Fiverr Gig detail */}
          <div className="lg:col-span-8 space-y-12">
            {/* Title + Compact Identity Header */}
            <section className="space-y-4">
              <h1 className="font-heading text-2xl font-bold leading-snug tracking-tight text-foreground sm:text-3xl">
                {org.name}
                {org.subjects.length > 0
                  ? ` — Live Tutoring in ${org.subjects
                      .slice(0, 3)
                      .map((s) => s.name)
                      .join(", ")}`
                  : ""}
              </h1>

              <div className="flex flex-wrap items-center gap-3 text-sm">
                {org.logoUrl ? (
                  <img
                    src={org.logoUrl}
                    alt={org.name}
                    className="size-11 rounded-full border border-border object-cover"
                  />
                ) : (
                  <div className="grid size-11 place-items-center rounded-full bg-emerald-700 font-heading text-lg font-bold text-white">
                    {org.name.charAt(0).toUpperCase()}
                  </div>
                )}

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-foreground">{org.name}</span>
                    <Badge
                      variant="secondary"
                      className="rounded bg-foreground px-2 py-0.5 text-[11px] font-semibold text-background"
                    >
                      Verified Academy
                    </Badge>
                    {org.acceptingTeachers && (
                      <Badge
                        variant="outline"
                        className="border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300"
                      >
                        Hiring Tutors
                      </Badge>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1 font-bold text-foreground">
                      <Star className="size-3.5 fill-slate-950 text-foreground" />
                      {org.teacherCount} educators
                    </span>
                    <span>·</span>
                    <span>{org.studentCount} active learners</span>
                    <span>·</span>
                    <span>{org.activeClassroomCount} live classrooms</span>
                  </div>
                </div>
              </div>

              {/* Clean 16:9 Showcase Cover Image */}
              <div className="overflow-hidden rounded-lg border border-border bg-muted">
                <div className="aspect-video w-full overflow-hidden">
                  <img
                    src={heroCoverUrl}
                    alt={`${org.name} showcase`}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </section>

            {/* Collapsible AI Academy Summary Box (Fiverr Gig Summary style) */}
            <section className="rounded-lg border border-border bg-background px-5">
              <Accordion defaultValue={["ai-summary"]}>
                <AccordionItem value="ai-summary" className="border-b-0">
                  <AccordionTrigger className="py-4 text-sm font-bold text-foreground hover:no-underline cursor-pointer">
                    <span className="inline-flex items-center gap-2">
                      <Sparkles className="size-4 text-emerald-700 dark:text-emerald-400" />
                      <span>AI Academy Summary</span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="pb-5">
                    <ul className="space-y-2 text-sm text-foreground/90 list-disc pl-5">
                      {aiSummaryBullets.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </section>

            {/* About this Academy (Clean borderless prose matching Screenshot 4) */}
            <section className="space-y-4">
              <h2 className="font-heading text-xl font-bold text-foreground">
                About this academy
              </h2>

              <p className="whitespace-pre-line text-sm leading-7 text-foreground/90 sm:text-[15px]">
                {org.description ||
                  "Accredited online tutoring organization running structured live lessons, collaborative multi-mode whiteboards, curated homework tracking, and regular parent progress digests."}
              </p>

              {org.subjects.length > 0 && (
                <div className="pt-3 space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    WHAT THIS ACADEMY TEACHES
                  </h3>
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {org.subjects.map((subject) => {
                      const isHiringSub = org.acceptingTeachersFor.includes(
                        subject.id,
                      );
                      return (
                        <li
                          key={subject.id}
                          className="flex items-start gap-2 text-sm text-foreground/90"
                        >
                          <Check className="mt-1 size-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                          <span>
                            <strong>{subject.name}</strong>
                            {isHiringSub && (
                              <span className="ml-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                (Hiring)
                              </span>
                            )}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </section>

            {/* Meet the Founder / Lead Educator + Portable Track Record */}
            <section className="space-y-4 border-t border-border pt-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-heading text-xl font-bold text-foreground">
                  Meet the Founder
                </h2>
                {org.founder && (
                  <Link
                    to={teacherProfileRoute(org.founder.userId)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                  >
                    <span>View full educator profile</span>
                    <ArrowRight className="size-4" />
                  </Link>
                )}
              </div>

              {org.founder ? (
                <>
                  <div className="flex flex-wrap items-center gap-4">
                    {org.founder.avatarUrl ? (
                      <img
                        src={org.founder.avatarUrl}
                        alt={org.founder.fullName}
                        className="size-16 rounded-full border border-border object-cover"
                      />
                    ) : (
                      <div className="grid size-16 place-items-center rounded-full bg-emerald-700 font-heading text-2xl font-bold text-white">
                        {org.founder.fullName.charAt(0).toUpperCase()}
                      </div>
                    )}

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={teacherProfileRoute(org.founder.userId)}
                          className="text-base font-bold text-foreground hover:underline"
                        >
                          {org.founder.fullName}
                        </Link>
                        <Badge
                          variant="secondary"
                          className="rounded bg-foreground px-2 py-0.5 text-[11px] font-semibold text-background"
                        >
                          Academy Founder
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {org.founder.headline ||
                          org.founder.qualification ||
                          `Lead Educator at ${org.name}`}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {[
                          org.founder.qualification || null,
                          org.founder.yearOfExperience > 0
                            ? `${org.founder.yearOfExperience}+ yrs teaching`
                            : null,
                          org.country,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setContactOpen(true)}
                      className="h-10 rounded-md border-border px-4 text-sm font-semibold text-foreground hover:bg-muted/70"
                    >
                      Contact academy
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setContactOpen(true)}
                      className="h-10 gap-1.5 rounded-md border-border px-4 text-sm font-semibold text-foreground hover:bg-muted/70"
                    >
                      <Calendar className="size-4" />
                      <span>Book a consultation</span>
                    </Button>
                  </div>

                  <div className="space-y-5 rounded-lg border border-border p-5">
                    <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Lessons Delivered
                        </p>
                        <p className="mt-0.5 font-semibold text-foreground">
                          {org.founder.careerStats.completedLessonsCount}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Teaching Hours
                        </p>
                        <p className="mt-0.5 font-semibold text-foreground">
                          {org.founder.careerStats.teachingHours}h
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Students Mentored
                        </p>
                        <p className="mt-0.5 font-semibold text-foreground">
                          {org.founder.careerStats.studentsTaughtCount}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Reports Submitted
                        </p>
                        <p className="mt-0.5 font-semibold text-foreground">
                          {org.founder.careerStats.reportsSubmittedCount}
                        </p>
                      </div>
                    </div>

                    {org.founder.bio && (
                      <div className="border-t border-border pt-4">
                        <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
                          {org.founder.bio}
                        </p>
                      </div>
                    )}

                    {org.founder.accomplishments.length > 0 && (
                      <div className="border-t border-border pt-4 space-y-2">
                        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          <Award className="size-3.5 text-emerald-700 dark:text-emerald-400" />
                          <span>Verified Credentials &amp; Milestones</span>
                        </p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {org.founder.accomplishments.slice(0, 4).map((item, index) => (
                            <div
                              key={`${item.title}-${index}`}
                              className="rounded-md border border-border/70 bg-muted/20 px-3 py-2 text-xs"
                            >
                              <p className="font-semibold text-foreground">
                                {item.title}
                              </p>
                              {(item.issuer || item.year) && (
                                <p className="mt-0.5 text-muted-foreground">
                                  {[item.issuer, item.year]
                                    .filter(Boolean)
                                    .join(" · ")}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {org.founder.subjects.length > 0 && (
                      <div className="border-t border-border pt-4 flex flex-wrap gap-1.5">
                        {org.founder.subjects.map((sub) => (
                          <Badge key={sub} variant="secondary" className="text-xs">
                            {sub}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="space-y-4 rounded-lg border border-border p-5">
                  <p className="text-sm text-muted-foreground">
                    Reach out to the {org.name} teaching team to discuss placements, curriculum pace, and trial sessions.
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setContactOpen(true)}
                      className="h-10 rounded-md border-border px-4 text-sm font-semibold text-foreground hover:bg-muted/70"
                    >
                      Contact academy
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setContactOpen(true)}
                      className="h-10 gap-1.5 rounded-md border-border px-4 text-sm font-semibold text-foreground hover:bg-muted/70"
                    >
                      <Calendar className="size-4" />
                      <span>Book a consultation</span>
                    </Button>
                  </div>
                </div>
              )}

              {/* Educators affiliated with this academy */}
              {org.teachers.length > 0 && (
                <div className="space-y-3 pt-4">
                  <h3 className="flex items-center gap-2 text-base font-bold text-foreground">
                    <GraduationCap className="size-4 text-emerald-700 dark:text-emerald-400" />
                    <span>Educators at {org.name}</span>
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {org.teachers.slice(0, 6).map((teacher) => (
                      <Link
                        key={teacher.userId}
                        to={teacherProfileRoute(teacher.userId)}
                        className="flex items-start gap-3 rounded-lg border border-border p-3.5 transition-colors hover:bg-muted/40"
                      >
                        {teacher.avatarUrl ? (
                          <img
                            src={teacher.avatarUrl}
                            alt={teacher.fullName}
                            className="size-11 shrink-0 rounded-full border border-border object-cover"
                          />
                        ) : (
                          <div className="grid size-11 shrink-0 place-items-center rounded-full bg-emerald-700 text-sm font-bold text-white">
                            {teacher.fullName.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {teacher.fullName}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {teacher.headline ||
                              teacher.qualification ||
                              "Eduvia Verified Educator"}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="size-3" />
                              {teacher.careerStats.completedLessonsCount} lessons
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Building2 className="size-3" />
                              {teacher.careerStats.academiesCount} academy
                            </span>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Academy Subject Programs / Portfolio Switcher (Screenshot 6) */}
            {org.subjects.length > 0 && (
              <section className="space-y-4 border-t border-border pt-8">
                <h2 className="font-heading text-xl font-bold text-foreground">
                  Academy Subjects &amp; Curriculum Focus
                </h2>

                <div className="rounded-lg border border-border p-5">
                  <div className="grid gap-6 md:grid-cols-12 items-center">
                    <div className="md:col-span-6 overflow-hidden rounded-lg bg-muted aspect-video">
                      <img
                        src={heroCoverUrl}
                        alt={selectedPortfolioSubject?.name ?? org.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="md:col-span-6 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          Active Track
                        </Badge>
                        {selectedPortfolioSubject &&
                          org.acceptingTeachersFor.includes(
                            selectedPortfolioSubject.id,
                          ) && (
                            <Badge className="bg-emerald-700 text-white text-xs">
                              Hiring Educators
                            </Badge>
                          )}
                      </div>
                      <h3 className="font-heading text-lg font-bold text-foreground">
                        {selectedPortfolioSubject?.name}
                      </h3>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {selectedPortfolioSubject?.description ||
                          `Structured live lessons, whiteboard classwork, and mastery checks led by verified instructors at ${org.name}.`}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {org.subjects.map((subject) => {
                    const selected =
                      selectedPortfolioSubject?.id === subject.id;
                    return (
                      <button
                        key={subject.id}
                        type="button"
                        onClick={() => setActivePortfolioSubjectId(subject.id)}
                        className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                          selected
                            ? "border-foreground bg-foreground text-background"
                            : "border-border bg-background text-foreground/90 hover:border-ring"
                        }`}
                      >
                        <BookOpen className="mr-1.5 inline size-3.5" />
                        {subject.name}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Compare Tuition Plans Table (Screenshot 2 Compare packages) */}
            {org.plans.length > 0 && (
              <section className="space-y-4 border-t border-border pt-8">
                <h2 className="font-heading text-xl font-bold text-foreground">
                  Compare tuition plans
                </h2>

                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/40">
                        <th className="p-4 font-semibold text-muted-foreground">
                          Plan Details
                        </th>
                        {org.plans.slice(0, 3).map((plan) => (
                          <th key={plan.id} className="p-4 align-top">
                            <p className="font-heading text-lg font-bold text-foreground">
                              {plan.currency} {plan.priceAmount.toLocaleString()}
                              <span className="text-xs font-normal text-muted-foreground">
                                /{plan.billingInterval}
                              </span>
                            </p>
                            <p className="mt-1 font-semibold text-foreground">
                              {plan.name}
                            </p>
                            <p className="mt-0.5 text-xs font-normal text-muted-foreground line-clamp-2">
                              {plan.description || plan.subjectName}
                            </p>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <td className="p-4 text-muted-foreground">Subject Covered</td>
                        {org.plans.slice(0, 3).map((plan) => (
                          <td
                            key={plan.id}
                            className="p-4 font-medium text-foreground"
                          >
                            {plan.subjectName}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="p-4 text-muted-foreground">
                          Lessons Included
                        </td>
                        {org.plans.slice(0, 3).map((plan) => (
                          <td
                            key={plan.id}
                            className="p-4 font-medium text-foreground"
                          >
                            {plan.lessonsPerInterval} / {plan.billingInterval}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="p-4 text-muted-foreground">
                          Live Whiteboard &amp; Reports
                        </td>
                        {org.plans.slice(0, 3).map((plan) => (
                          <td key={plan.id} className="p-4">
                            <Check className="size-4 text-emerald-700 dark:text-emerald-400" />
                          </td>
                        ))}
                      </tr>
                      {!isTeacher && (
                        <tr>
                          <td className="p-4 font-semibold text-muted-foreground">
                            Total Tuition
                          </td>
                          {org.plans.slice(0, 3).map((plan) => (
                            <td key={plan.id} className="p-4">
                              <Button
                                type="button"
                                size="sm"
                                className="w-full rounded-md bg-foreground text-xs font-semibold text-background hover:bg-foreground/90"
                                onClick={() => handleEnrollClick(plan.id)}
                              >
                                Select &amp; Enroll
                              </Button>
                            </td>
                          ))}
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Recommended Academies Section (Screenshot 2 / 8) */}
            {recommendedOrganizations.length > 0 && (
              <section className="space-y-4 border-t border-border pt-8">
                <h2 className="font-heading text-xl font-bold text-foreground">
                  Recommended for you
                </h2>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {recommendedOrganizations.map((item) => (
                    <AcademyCard key={item.id} organization={item} />
                  ))}
                </div>
              </section>
            )}

            {/* Organization-Specific FAQ (Shadcn Accordion — Screenshot 7) */}
            {organizationFaqs.length > 0 && (
              <section className="space-y-4 border-t border-border pt-8">
                <h2 className="font-heading text-xl font-bold text-foreground">
                  FAQ
                </h2>
                <Accordion defaultValue={[organizationFaqs[0]!.id]}>
                  {organizationFaqs.map((faq) => (
                    <AccordionItem
                      key={faq.id}
                      value={faq.id}
                      className="border-border"
                    >
                      <AccordionTrigger className="py-4 text-left text-sm font-semibold text-foreground hover:no-underline cursor-pointer">
                        {faq.question}
                      </AccordionTrigger>
                      <AccordionContent className="text-sm leading-relaxed text-muted-foreground pb-4">
                        {faq.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </section>
            )}

            {/* Parent & Student Reviews Section (Screenshot 7 layout) */}
            <section className="space-y-5 border-t border-border pt-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-heading text-xl font-bold text-foreground">
                  Reviews
                </h2>
                <div className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                  <Star className="size-4 fill-slate-950 text-foreground" />
                  <span>Verified Academy</span>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-12 items-start">
                <div className="md:col-span-6 space-y-2">
                  {[5, 4, 3, 2, 1].map((stars) => (
                    <div
                      key={stars}
                      className="flex items-center gap-3 text-xs text-muted-foreground"
                    >
                      <span className="w-12 font-semibold text-foreground/90">
                        {stars} Star{stars > 1 ? "s" : ""}
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200" />
                      <span className="w-8 text-right">(0)</span>
                    </div>
                  ))}
                </div>

                <div className="md:col-span-6 space-y-2 text-xs text-muted-foreground">
                  <p className="font-semibold text-foreground">
                    Verified Parent Reviews
                  </p>
                  <div className="flex items-center justify-between">
                    <span>Lesson communication</span>
                    <span className="text-muted-foreground">Pending reviews</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Curriculum structure</span>
                    <span className="text-muted-foreground">Pending reviews</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Progress reporting</span>
                    <span className="text-muted-foreground">Pending reviews</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <div className="flex max-w-xs flex-1 items-center overflow-hidden rounded-md border border-border">
                  <input
                    type="text"
                    readOnly
                    value=""
                    placeholder="Search reviews"
                    className="h-9 flex-1 bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
                  />
                  <span className="grid h-9 w-9 place-items-center bg-foreground text-background">
                    <Search className="size-3.5" />
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">
                  No parent reviews published yet for {org.name}.
                </span>
              </div>
            </section>
          </div>

          {/* RIGHT 4 COLUMNS — Sticky Plan Tabs Box (Screenshot 3 right sidebar) */}
          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-28">
            <div className="overflow-hidden rounded-lg border border-border bg-background">
              {sidebarPlans.length > 0 && !isTeacher ? (
                <Tabs defaultValue={sidebarPlans[0]!.id} className="w-full gap-0">
                  <TabsList
                    variant="line"
                    className="grid w-full grid-cols-3 border-b border-border bg-muted/40 p-0 h-12"
                    style={{
                      gridTemplateColumns: `repeat(${sidebarPlans.length}, minmax(0, 1fr))`,
                    }}
                  >
                    {sidebarPlans.map((plan, idx) => (
                      <TabsTrigger
                        key={plan.id}
                        value={plan.id}
                        className="h-12 rounded-none border-r last:border-r-0 border-border text-xs sm:text-sm font-bold text-muted-foreground data-active:bg-background data-active:text-foreground after:bg-foreground after:bottom-0!"
                      >
                        {sidebarPlans.length <= 3
                          ? plan.name.length <= 12
                            ? plan.name
                            : idx === 0
                              ? "Basic"
                              : idx === 1
                                ? "Standard"
                                : "Premium"
                          : `Plan ${idx + 1}`}
                      </TabsTrigger>
                    ))}
                  </TabsList>

                  {sidebarPlans.map((plan) => (
                    <TabsContent key={plan.id} value={plan.id} className="p-6 space-y-5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-heading text-2xl font-bold text-foreground">
                          {plan.currency} {plan.priceAmount.toLocaleString()}
                        </span>
                        <span className="text-xs font-medium text-muted-foreground">
                          / {plan.billingInterval}
                        </span>
                      </div>

                      <div>
                        <p className="text-sm font-bold text-foreground">
                          {plan.name}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {plan.description ||
                            `${plan.lessonsPerInterval} live interactive ${plan.subjectName} lessons per ${plan.billingInterval}.`}
                        </p>
                      </div>

                      <ul className="space-y-2 text-xs text-foreground/90">
                        <li className="flex items-center gap-2">
                          <Check className="size-4 shrink-0 text-foreground" />
                          <span>
                            {plan.lessonsPerInterval} live lessons /{" "}
                            {plan.billingInterval}
                          </span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="size-4 shrink-0 text-foreground" />
                          <span>Subject: {plan.subjectName}</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="size-4 shrink-0 text-foreground" />
                          <span>Interactive board &amp; parent digest</span>
                        </li>
                      </ul>

                      <div className="space-y-2.5 pt-1">
                        <Button
                          type="button"
                          size="lg"
                          className="h-11 w-full gap-2 rounded-md bg-foreground text-sm font-semibold text-background hover:bg-foreground/90"
                          onClick={() => handleEnrollClick(plan.id)}
                        >
                          <span>Continue &amp; Enroll</span>
                          <ArrowRight className="size-4" />
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="lg"
                          className="h-10 w-full rounded-md border-border text-sm font-semibold text-foreground hover:bg-muted/70"
                          onClick={() => setContactOpen(true)}
                        >
                          Contact academy
                        </Button>
                      </div>
                    </TabsContent>
                  ))}
                </Tabs>
              ) : (
                <div className="p-6 space-y-5">
                  <div className="space-y-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      {isTeacher ? "Educator Hiring" : "Academy Inquiry"}
                    </span>
                    <h3 className="font-heading text-lg font-bold text-foreground">
                      {org.acceptingTeachers
                        ? "Apply to teach with this academy"
                        : "Live K-12 Academy"}
                    </h3>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {org.acceptingTeachers
                        ? `Submit your teaching subjects and qualifications directly to ${org.name}.`
                        : "Browse subjects taught or reach out to schedule a consultation."}
                    </p>
                  </div>

                  {org.acceptingTeachers ? (
                    <Button
                      type="button"
                      size="lg"
                      className="h-11 w-full gap-2 rounded-md bg-foreground text-sm font-semibold text-background hover:bg-foreground/90"
                      onClick={handleApplyClick}
                    >
                      <Send className="size-4" />
                      <span>Apply to Teach</span>
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="lg"
                      variant="outline"
                      className="h-11 w-full rounded-md border-slate-900 text-sm font-semibold text-foreground"
                      onClick={() => setContactOpen(true)}
                    >
                      Contact academy
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Secondary Teacher / Consultation Card matching Fiverr's lower right card */}
            {!isParent && org.acceptingTeachers && !isTeacher && (
              <div className="rounded-lg border border-border bg-background p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                  <Briefcase className="size-4 text-emerald-700 dark:text-emerald-400" />
                  <span>Are you a qualified tutor?</span>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {org.name} is actively recruiting teachers across{" "}
                  {org.acceptingTeachersFor.length > 0
                    ? `${org.acceptingTeachersFor.length} subject${org.acceptingTeachersFor.length === 1 ? "" : "s"}`
                    : "selected subjects"}
                  .
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleApplyClick}
                  className="w-full rounded-md border-slate-900 text-xs font-semibold text-foreground hover:bg-muted/70"
                >
                  Apply to Teach Here
                </Button>
              </div>
            )}
          </aside>
        </div>

        {/* Bottom Cross-Discovery: People who viewed this academy also viewed (Screenshot 8) */}
        {alsoViewedOrganizations.length > 0 && (
          <section className="space-y-5 border-t border-border pt-10 pb-8">
            <h2 className="font-heading text-xl font-bold text-foreground">
              People who viewed this academy also viewed
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {alsoViewedOrganizations.map((item) => (
                <AcademyCard key={item.id} organization={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Contact / Consultation Info Dialog */}
      <Dialog open={contactOpen} onOpenChange={setContactOpen}>
        <DialogContent className="sm:max-w-md bg-background text-foreground">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-bold">
              Connect with {org.name}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Reach out to the academy administrator or open an enrollment /
              teacher conversation.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2 text-sm">
            <div className="rounded-lg border border-border bg-muted/40 p-3.5 space-y-1">
              <p className="text-xs font-semibold text-muted-foreground">
                Country &amp; Hours
              </p>
              <p className="font-medium text-foreground flex items-center gap-1.5">
                <Globe2 className="size-4 text-emerald-700 dark:text-emerald-400" />
                {org.country} ({org.timezone})
              </p>
            </div>
            {org.websiteUrl && (
              <a
                href={org.websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-lg border border-border px-3.5 py-2.5 font-medium text-emerald-700 dark:text-emerald-400 hover:bg-muted/70"
              >
                <span>Academy Website</span>
                <ExternalLink className="size-4" />
              </a>
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setContactOpen(false)}
            >
              Close
            </Button>
            {!isTeacher && org.plans.length > 0 && (
              <Button
                type="button"
                size="sm"
                className="bg-foreground text-background hover:bg-foreground/90"
                onClick={() => {
                  setContactOpen(false);
                  handleEnrollClick();
                }}
              >
                Enroll a Child
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Inline Auth Modal when Guest clicks Apply or Enroll (returns directly back here!) */}
      <AuthModal
        open={authModalOpen}
        onOpenChange={setAuthModalOpen}
        returnTo={`${location.pathname}${location.search}`}
        preferredRole={authModalContext.preferredRole}
        title={authModalContext.title}
        description={authModalContext.description}
      />

      {/* Teacher Apply Dialog */}
      <MarketplaceApplyDialog
        open={applyDialogOpen}
        onOpenChange={setApplyDialogOpen}
        organization={orgEntityForApply}
        isSubmitting={applyMutation.isPending}
        errorMessage={applyError}
        onSubmit={handleSubmitApplication}
      />

      {/* Parent Enroll Child Dialog */}
      <Dialog
        open={enrollDialogOpen}
        onOpenChange={(open) => setEnrollDialogOpen(open)}
      >
        <DialogContent className="sm:max-w-lg bg-background text-foreground">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-bold">
              Enroll a Child at {org.name}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Choose the child profile and tuition plan to activate your
              recurring subscription.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmEnrollment} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-medium">Child Profile</Label>
                <button
                  type="button"
                  onClick={() => setAddChildOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  <UserPlus className="size-3.5" />
                  Register New Child
                </button>
              </div>

              {children.length > 0 ? (
                <Select
                  value={selectedChildId}
                  onValueChange={(val) => val && setSelectedChildId(val)}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Choose a child" />
                  </SelectTrigger>
                  <SelectContent>
                    {children.map((child) => (
                      <SelectItem
                        key={child.id}
                        value={child.id}
                        className="text-xs"
                      >
                        {child.firstName} {child.lastName} ({child.gradeLevel})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="rounded-xl border border-dashed border-border p-4 text-center space-y-2">
                  <Users className="mx-auto size-5 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">
                    You have not registered a child profile yet.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs"
                    onClick={() => setAddChildOpen(true)}
                  >
                    Register First Child
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Tuition Plan</Label>
              <Select
                value={selectedPlanId}
                onValueChange={(val) => val && setSelectedPlanId(val)}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Select a tuition plan" />
                </SelectTrigger>
                <SelectContent>
                  {org.plans.map((plan) => (
                    <SelectItem
                      key={plan.id}
                      value={plan.id}
                      className="text-xs"
                    >
                      {plan.name} — {plan.currency}{" "}
                      {plan.priceAmount.toLocaleString()}/
                      {plan.billingInterval}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium flex items-center gap-1">
                  <CreditCard className="size-3.5" /> Payment Provider
                </Label>
                <Select
                  value={paymentProvider}
                  onValueChange={(val) =>
                    val && setPaymentProvider(val as "stripe" | "paypal")
                  }
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="stripe" className="text-xs">
                      Stripe
                    </SelectItem>
                    <SelectItem value="paypal" className="text-xs">
                      PayPal
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="enroll-discount" className="text-xs font-medium">
                  Discount Code (Optional)
                </Label>
                <Input
                  id="enroll-discount"
                  value={discountCode}
                  onChange={(e) => setDiscountCode(e.target.value)}
                  placeholder="e.g. SIBLING10"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            {subscribeError && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {subscribeError}
              </div>
            )}

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEnrollDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                className="bg-foreground text-background hover:bg-foreground/90"
                disabled={
                  !selectedChildId ||
                  !selectedPlanId ||
                  subscribeMutation.isPending
                }
              >
                {subscribeMutation.isPending
                  ? "Activating..."
                  : "Confirm Enrollment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Register Child shortcut inside Enrollment */}
      <AddChildDialog
        open={addChildOpen}
        onOpenChange={setAddChildOpen}
        onRegistered={(child) => setSelectedChildId(child.id)}
      />
    </div>
  );
}
