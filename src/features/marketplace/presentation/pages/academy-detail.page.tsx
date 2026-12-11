import { CheckCircle2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { AuthModal } from "@/features/authentication";
import { usePlatformSubjectsTaxonomyQuery } from "@/features/curriculum";
import {
  AddChildDialog,
  useParentChildrenQuery,
  useSubscribeParentMutation,
} from "@/features/parent-workspace";
import type {
  ReceiveTeacherApplicationDto,
  SubscribeParentDto,
} from "@/shared/api/generated";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { formatMinorCurrency } from "@/shared/lib/currency";
import { extractErrorMessage } from "@/shared/lib/errors";
import { authStore, sessionStore } from "@/shared/store";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  useApplyToOrganizationMutation,
  useMarketplaceOrganizationDetailQuery,
  useMarketplaceOrganizationsQuery,
} from "../../application";
import {
  AcademyCard,
  MarketplaceApplyDialog,
  resolveAcademyCover,
} from "../components";
import {
  AcademyBreadcrumbToolbar,
  AcademyContactDialog,
  AcademyDiscoveryAndReviews,
  AcademyEnrollDialog,
  AcademyFounderSection,
  AcademyHeroSection,
  AcademyPlansTable,
  AcademySidebarPlans,
  AcademySubjectsSection,
  AcademySummaryAboutSection,
} from "../components/academy-detail";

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
    description: "",
  });

  const [contactOpen, setContactOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const [applyDialogOpen, setApplyDialogOpen] = useState(false);
  const [applySuccess, setApplySuccess] = useState(false);

  const [enrollDialogOpen, setEnrollDialogOpen] = useState(false);
  const [enrollPlanId, setEnrollPlanId] = useState("");
  const [enrollChildId, setEnrollChildId] = useState("");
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
          ? `Tuition plans start at ${formatMinorCurrency(lowest.priceAmount, lowest.currency)} per ${lowest.billingInterval} (${lowest.lessonsPerInterval} lessons per ${lowest.billingInterval}). You can link your child profile and manage subscriptions directly from your Parent workspace.`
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
        `Tuition starts at ${formatMinorCurrency(lowest.priceAmount, lowest.currency)} / ${lowest.billingInterval} (${lowest.lessonsPerInterval} scheduled lessons).`,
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
    applyMutation.reset();
    setApplyDialogOpen(true);
  };

  const handleEnrollClick = (planId?: string) => {
    if (!isAuthenticated) {
      openBlockedAuthModal("parent");
      return;
    }
    const targetPlanId = planId || org?.plans[0]?.id || "";
    setEnrollPlanId(targetPlanId);
    setEnrollChildId((prev) => prev || children[0]?.id || "");
    subscribeMutation.reset();
    setEnrollDialogOpen(true);
  };

  const handleSubmitApplication = (
    organizationId: string,
    input: ReceiveTeacherApplicationDto,
  ) => {
    applyMutation.mutate(
      { organizationId, input },
      {
        onSuccess: () => {
          setApplyDialogOpen(false);
          setApplySuccess(true);
        },
      },
    );
  };

  const handleConfirmEnrollment = (
    payload: SubscribeParentDto,
    childFirstName?: string,
  ) => {
    if (!org) return;
    const plan = org.plans.find((p) => p.id === payload.planId);

    subscribeMutation.mutate(payload, {
      onSuccess: () => {
        setEnrollDialogOpen(false);
        setEnrollSuccessMessage(
          `${childFirstName ?? "Learner"} is now subscribed to ${plan?.name ?? org.name}. Check your Calendar and Billing tabs for upcoming details.`,
        );
      },
    });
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

  const heroCoverUrl = resolveAcademyCover(org.toMarketplaceOrganization());
  const subscribeError = subscribeMutation.error
    ? extractErrorMessage(
        subscribeMutation.error,
        "Could not complete tuition enrollment.",
      )
    : null;

  return (
    <div className="w-full bg-background text-foreground">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        <AcademyBreadcrumbToolbar
          orgName={org.name}
          isAuthenticated={isAuthenticated}
          primaryTaxonomySubject={primaryTaxonomySubject}
          copiedShare={copiedShare}
          onShareCopy={handleShareCopy}
        />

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

        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-12">
            <AcademyHeroSection org={org} heroCoverUrl={heroCoverUrl} />
            <AcademySummaryAboutSection
              org={org}
              aiSummaryBullets={aiSummaryBullets}
            />
            <AcademyFounderSection
              org={org}
              onOpenContact={() => setContactOpen(true)}
            />
            <AcademySubjectsSection org={org} heroCoverUrl={heroCoverUrl} />
            <AcademyPlansTable
              org={org}
              isTeacher={isTeacher}
              onSelectPlan={(planId) => handleEnrollClick(planId)}
            />
            <AcademyDiscoveryAndReviews
              orgName={org.name}
              recommendedOrganizations={recommendedOrganizations}
              faqs={organizationFaqs}
            />
          </div>

          <AcademySidebarPlans
            org={org}
            isParent={isParent}
            isTeacher={isTeacher}
            onEnroll={handleEnrollClick}
            onApply={handleApplyClick}
            onOpenContact={() => setContactOpen(true)}
          />
        </div>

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

      <AcademyContactDialog
        open={contactOpen}
        onOpenChange={setContactOpen}
        org={org}
        isTeacher={isTeacher}
        onEnrollShortcut={() => handleEnrollClick()}
      />

      <AuthModal
        open={authModalOpen}
        onOpenChange={setAuthModalOpen}
        returnTo={`${location.pathname}${location.search}`}
        preferredRole={authModalContext.preferredRole}
        title={authModalContext.title}
        description={authModalContext.description}
      />

      <MarketplaceApplyDialog
        open={applyDialogOpen}
        onOpenChange={setApplyDialogOpen}
        organization={org}
        isSubmitting={applyMutation.isPending}
        error={applyMutation.error}
        onSubmit={handleSubmitApplication}
      />

      <AcademyEnrollDialog
        open={enrollDialogOpen}
        onOpenChange={setEnrollDialogOpen}
        org={org}
        childrenList={children}
        initialPlanId={enrollPlanId}
        initialChildId={enrollChildId}
        isSubmitting={subscribeMutation.isPending}
        errorMessage={subscribeError}
        onOpenAddChild={() => setAddChildOpen(true)}
        onSubmit={handleConfirmEnrollment}
      />

      <AddChildDialog
        open={addChildOpen}
        onOpenChange={setAddChildOpen}
        onRegistered={(child) => setEnrollChildId(child.id)}
      />
    </div>
  );
}
