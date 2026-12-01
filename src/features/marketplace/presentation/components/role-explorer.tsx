import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import catExamprepImg from "@/assets/marketplace/cat-examprep.jpg";
import heroLearningImg from "@/assets/marketplace/hero-learning.jpg";
import promoAcademyImg from "@/assets/marketplace/promo-academy.jpg";
import showcaseParentsImg from "@/assets/marketplace/showcase-parents.jpg";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { buttonVariants } from "@/shared/ui/button";

const ROLES = [
  {
    id: "parents",
    label: "Parents & Families",
    eyebrow: "For Families",
    headline: "Find structured tutoring — and follow every milestone",
    description:
      "Compare verified K-12 academies by subject and tuition plan, enroll children in minutes, and read clear teacher-approved lesson summaries after every class.",
    points: [
      "Browse public academies by subject, curriculum, and transparent tuition pricing",
      "Manage each child under a dedicated learner profile with live schedules",
      "Review mastery progress and direct teacher messages in one clean family portal",
    ],
    ctaLabel: "Explore Subjects",
    ctaTo: APP_ROUTES.MARKETPLACE_SUBJECTS,
    image: showcaseParentsImg,
    imageAlt: "Parent and teenager reviewing study progress together at home",
  },
  {
    id: "teachers",
    label: "Independent Teachers",
    eyebrow: "For Educators",
    headline: "Apply to established academies and teach on purpose-built tools",
    description:
      "Skip marketing from scratch. Browse academies actively hiring tutors, submit your subjects and qualifications, and teach inside live interactive boards.",
    points: [
      "Discover hiring academies filtered by subject expertise and teaching format",
      "Track application status clearly from pending review to approval",
      "Teach live with structured boards, auto-grading questions, and report drafts",
    ],
    ctaLabel: "View Teaching Openings",
    ctaTo: `${APP_ROUTES.MARKETPLACE_SUBJECTS}?hiring=true`,
    image: promoAcademyImg,
    imageAlt: "Educator preparing an online tutoring session on tablet",
  },
  {
    id: "admins",
    label: "Academy Founders",
    eyebrow: "For Organizations",
    headline: "Launch your public storefront and run operations in one workspace",
    description:
      "Publish a verified academy listing on Eduvia Marketplace, recruit vetted tutors, assign staff permission roles, and collect recurring parent tuition.",
    points: [
      "Go live on Eduvia Marketplace with customizable subjects, plans, and bio",
      "Switch smoothly between your public Marketplace storefront and Dashboard Mode",
      "Track cohorts, staff workloads, and monthly tuition billing in real time",
    ],
    ctaLabel: "Create an Academy",
    ctaTo: `${APP_ROUTES.HOME}?auth=signup&mode=create_org&returnTo=${encodeURIComponent(APP_ROUTES.ONBOARDING_CREATE_ORGANIZATION)}`,
    image: heroLearningImg,
    imageAlt: "Student engaging with an academy tutor live in a bright room",
  },
  {
    id: "students",
    label: "K-12 Students",
    eyebrow: "For Learners",
    headline: "Log in straight to your timetable, live boards, and assignments",
    description:
      "No marketplace distractions. Students use dedicated credentials provisioned by their parent or academy to enter scheduled live classrooms immediately.",
    points: [
      "Direct Student Sign In portal focused strictly on today’s lessons",
      "Collaborate step by step with tutors on live interactive math and STEM boards",
      "Upload written notebook photos for instant teacher feedback",
    ],
    ctaLabel: "Student Sign In",
    ctaTo: `${APP_ROUTES.HOME}?auth=login&mode=student`,
    image: catExamprepImg,
    imageAlt: "Organized high school student studying with tablet and flashcards",
  },
] as const;

export function RoleExplorer() {
  const [activeId, setActiveId] = useState<(typeof ROLES)[number]["id"]>("parents");
  const activeRole = ROLES.find((r) => r.id === activeId) ?? ROLES[0];

  return (
    <div className="space-y-8">
      {/* Clean Underline Tabs */}
      <div
        role="tablist"
        aria-label="Choose your role on Eduvia"
        className="flex items-center gap-2 overflow-x-auto border-b border-border pb-px no-scrollbar"
      >
        {ROLES.map((role) => {
          const active = role.id === activeId;
          return (
            <button
              key={role.id}
              type="button"
              role="tab"
              id={`role-tab-${role.id}`}
              aria-controls={`role-panel-${role.id}`}
              aria-selected={active}
              onClick={() => setActiveId(role.id)}
              className={`relative shrink-0 px-4 py-3 text-sm font-semibold transition-colors cursor-pointer ${
                active
                  ? "text-emerald-800 dark:text-emerald-400 border-b-2 border-emerald-700 dark:border-emerald-400"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {role.label}
            </button>
          );
        })}
      </div>

      {/* Editorial 2-Column Content Split */}
      <div
        role="tabpanel"
        id={`role-panel-${activeRole.id}`}
        aria-labelledby={`role-tab-${activeRole.id}`}
        className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12"
      >
        <div className="lg:col-span-6 space-y-5">
          <span className="inline-block text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            {activeRole.eyebrow}
          </span>
          <h3 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl leading-snug">
            {activeRole.headline}
          </h3>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            {activeRole.description}
          </p>
          <ul className="space-y-3 pt-1">
            {activeRole.points.map((pt) => (
              <li
                key={pt}
                className="flex items-start gap-2.5 text-sm text-foreground/90"
              >
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
          <div className="pt-2">
            <Link
              to={activeRole.ctaTo}
              className={buttonVariants({
                size: "lg",
                className:
                  "rounded-md bg-emerald-700 px-6 text-sm font-semibold text-white hover:bg-emerald-800 gap-2",
              })}
            >
              <span>{activeRole.ctaLabel}</span>
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-border bg-muted shadow-sm aspect-[16/10]">
            <img
              src={activeRole.image}
              alt={activeRole.imageAlt}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
