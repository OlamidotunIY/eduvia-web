import { CheckCircle2, Users } from "lucide-react";
import { RoleExplorer } from "../components";

const ROLE_SUMMARIES = [
  {
    id: "parents",
    badge: "For Parents & Families",
    title: "Complete visibility into tuition, schedules, and child growth",
    description:
      "Manage everything inside Marketplace Mode: browse academies, enroll each child under separate learner accounts, monitor upcoming lessons, and read teacher-approved reports.",
    points: [
      "Separate student accounts per child managed from one parent login",
      "Discover vetted academies and activate recurring tuition subscriptions",
      "Track topic mastery, attendance logs, and direct teacher replies",
    ],
  },
  {
    id: "students",
    badge: "For K-12 Students",
    title: "Focused live classrooms and interactive boards",
    description:
      "Students sign directly into Dashboard Mode—seeing only their timetable, Zoom or Google Meet links, interactive learning boards, and teacher threads.",
    points: [
      "One-click lesson entry directly from Calendar",
      "Real-time whiteboard drawing, graph plotting, and notebook photo uploads",
      "Personal mastery progress across enrolled subjects",
    ],
  },
  {
    id: "teachers",
    badge: "For Teachers & Assistants",
    title: "Apply on the marketplace, teach live, and skip busywork",
    description:
      "Educators discover hiring academies in Marketplace Mode. Once approved by an organization, switch smoothly into Dashboard Mode for classrooms, boards, and prep.",
    points: [
      "Apply to vetted organizations with subject selection and credentials",
      "Switch whiteboards across Teach, Classwork, Assignment, Review, and Locked modes",
      "Mark written answers inline and review drafted parent lesson summaries",
    ],
  },
  {
    id: "admins",
    badge: "For Academy Owners & Admins",
    title: "Team permissions, tutor hiring, and tuition revenue",
    description:
      "Launch an academy, publish your marketplace listing, review teacher applications, configure custom staff roles, and collect tuition via Stripe or PayPal.",
    points: [
      "Publish a verified storefront on the public Eduvia Marketplace",
      "Assign built-in or custom permission roles for staff members",
      "Monitor retention watchlists, lesson completion, and enrollment funnels",
    ],
  },
];

export function WhoItsForPage() {
  return (
    <div className="w-full bg-background text-foreground">
      <section className="border-b border-border bg-muted/40 py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            <Users className="size-3.5" />
            Built for Every Role
          </div>
          <h1 className="max-w-3xl font-heading text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
            How Families, Students, Teachers, and Academy Owners work together
          </h1>
          <p className="max-w-2xl text-base text-muted-foreground sm:text-lg leading-relaxed">
            Each role opens the right experience automatically—Marketplace Mode
            for discovery and family management, Dashboard Mode for live
            teaching and learning.
          </p>
        </div>
      </section>

      <section className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <RoleExplorer />

          <div className="grid gap-6 md:grid-cols-2">
            {ROLE_SUMMARIES.map((role) => (
              <article
                key={role.id}
                id={role.id}
                className="rounded-2xl border border-border bg-background p-6 space-y-4"
              >
                <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  {role.badge}
                </span>
                <h2 className="font-heading text-xl font-bold text-foreground">
                  {role.title}
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {role.description}
                </p>
                <ul className="space-y-2">
                  {role.points.map((pt) => (
                    <li
                      key={pt}
                      className="flex items-start gap-2 text-xs sm:text-sm text-foreground/90"
                    >
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
