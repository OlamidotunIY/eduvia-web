import { ArrowRight, CheckCircle2, Layers } from "lucide-react";
import { Link } from "react-router-dom";
import catExamprepImg from "@/assets/marketplace/cat-examprep.jpg";
import catStemImg from "@/assets/marketplace/cat-stem.jpg";
import heroLearningImg from "@/assets/marketplace/hero-learning.jpg";
import showcaseParentsImg from "@/assets/marketplace/showcase-parents.jpg";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { buttonVariants } from "@/shared/ui/button";

const CAPABILITIES = [
  {
    category: "Teaching & Classrooms",
    name: "Class Scheduling & Live Video",
    summary:
      "Set up recurring group or 1-on-1 cohorts, let teachers manage weekly hours and exceptions, and provision Zoom or Google Meet links automatically.",
    points: [
      "Recurring term schedules with conflict-free slot selection",
      "Instant cover-teacher reassignment whenever an instructor is away",
      "Clear tracking from scheduled through completed, marked, and reported",
    ],
    image: heroLearningImg,
    alt: "Student connecting live with a tutor in a bright study room",
  },
  {
    category: "Interactive Classrooms",
    name: "Multi-Mode Collaborative Boards",
    summary:
      "Every lesson includes a structured whiteboard built for K-12 tutoring—not an unstructured blank canvas.",
    points: [
      "Switch smoothly across Teach, Classwork, Assignment, Review, and Locked modes",
      "Real-time writing, drawing, math graph sliders, and live cursors",
      "Built-in lesson plan sections, private teacher prompts, and notebook photo uploads",
    ],
    image: catStemImg,
    alt: "Tablet displaying math geometry graphics on an uncluttered desk",
  },
  {
    category: "Curriculum & Assessment",
    name: "Syllabus Alignment & Question Bank",
    summary:
      "Organize subjects around regional K-12 education frameworks and reuse academy-verified questions directly inside any live session.",
    points: [
      "Supports regional curricula across key stages, strands, topics, and objectives",
      "Multiple-choice auto-grading alongside written answers and handwritten uploads",
      "Automatic marking queues created the moment a lesson finishes",
    ],
    image: catExamprepImg,
    alt: "Student practicing structured syllabus questions on a digital tablet",
  },
  {
    category: "Families & Operations",
    name: "Mastery Reports, Staff Roles & Tuition Billing",
    summary:
      "Connect student mastery scores, teacher-approved parent summaries, custom staff permissions, and automated Stripe or PayPal tuition subscriptions.",
    points: [
      "Topic mastery updates from graded assessments with teacher override control",
      "Custom staff permission roles for Owners, Admins, Lead Teachers, and Assistants",
      "Public marketplace listing with tutor applications and parent plan enrollment",
    ],
    image: showcaseParentsImg,
    alt: "Parent and student reviewing weekly study progress together",
  },
];

export function PlatformShowcasePage() {
  return (
    <div className="w-full bg-background text-foreground">
      <section className="border-b border-border bg-muted/40 py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            <Layers className="size-3.5" />
            Eduvia Platform
          </div>
          <h1 className="max-w-3xl font-heading text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
            Every classroom, curriculum, and billing workflow in one workspace
          </h1>
          <p className="max-w-2xl text-base text-muted-foreground sm:text-lg leading-relaxed">
            See how Eduvia connects public discovery on the marketplace with
            live interactive boards, syllabus mastery, and parent reports.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              to={APP_ROUTES.MARKETPLACE_SUBJECTS}
              className={buttonVariants({
                size: "lg",
                className:
                  "rounded-md bg-emerald-700 px-6 text-sm font-semibold text-white hover:bg-emerald-800 gap-2",
              })}
            >
              <span>Browse Subjects</span>
              <ArrowRight className="size-4" />
            </Link>
            <Link
              to={`${APP_ROUTES.HOME}?auth=signup&mode=create_org&returnTo=${encodeURIComponent(APP_ROUTES.ONBOARDING_CREATE_ORGANIZATION)}`}
              className={buttonVariants({
                variant: "outline",
                size: "lg",
                className:
                  "rounded-md border-border bg-background px-6 text-sm font-semibold text-foreground hover:bg-muted",
              })}
            >
              Create an Academy
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-12">
        {CAPABILITIES.map((cap, index) => (
          <div
            key={cap.name}
            className="grid items-center gap-8 rounded-2xl border border-border bg-background p-6 sm:p-8 lg:grid-cols-12"
          >
            <div
              className={`lg:col-span-6 space-y-4 ${
                index % 2 === 1 ? "lg:order-2" : ""
              }`}
            >
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                {cap.category}
              </span>
              <h2 className="font-heading text-2xl font-bold text-foreground">
                {cap.name}
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {cap.summary}
              </p>
              <ul className="space-y-2.5 pt-1">
                {cap.points.map((pt) => (
                  <li
                    key={pt}
                    className="flex items-start gap-2.5 text-sm text-foreground/90"
                  >
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              className={`lg:col-span-6 ${
                index % 2 === 1 ? "lg:order-1" : ""
              }`}
            >
              <div className="overflow-hidden rounded-xl border border-border bg-muted aspect-[16/10]">
                <img
                  src={cap.image}
                  alt={cap.alt}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
