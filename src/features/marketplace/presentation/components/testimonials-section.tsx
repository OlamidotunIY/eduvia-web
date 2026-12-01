import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { subjectBrowseRoute } from "@/shared/constant/routes.constants";

interface TestimonialItem {
  id: string;
  body: React.ReactNode;
  authorName: string;
  authorInitials: string;
  authorRole: string;
  avatarTone: string;
  linkLabel: string;
  to: string;
}

const TESTIMONIALS: TestimonialItem[] = [
  {
    id: "parent-math",
    body: (
      <>
        Eduvia gave our family{" "}
        <strong className="font-semibold text-foreground">
          clear weekly lesson summaries
        </strong>{" "}
        instead of guesswork. Comparing academies by subject and tuition made
        enrolling both of my children effortless.
      </>
    ),
    authorName: "Amaka O.",
    authorInitials: "AO",
    authorRole: "Parent of Grade 8 & 10 learners",
    avatarTone: "bg-emerald-700 text-white",
    linkLabel: "Explore Mathematics subjects",
    to: subjectBrowseRoute("mathematics-and-quantitative"),
  },
  {
    id: "tutor-stem",
    body: (
      <>
        Joining an academy on Eduvia was{" "}
        <strong className="font-semibold text-foreground">
          a game-changer for my teaching schedule
        </strong>
        . I applied directly by subject and started hosting live whiteboard
        classes the same week.
      </>
    ),
    authorName: "Daniel K.",
    authorInitials: "DK",
    authorRole: "Physics & Python Tutor",
    avatarTone: "bg-slate-800 text-white dark:bg-slate-700",
    linkLabel: "Explore Coding & Tech subjects",
    to: subjectBrowseRoute("computing-and-programming"),
  },
  {
    id: "founder-academy",
    body: (
      <>
        Eduvia helps our team stay{" "}
        <strong className="font-semibold text-foreground">
          organized across cohorts, billing, and tutor hiring
        </strong>
        . Parents can see real topic mastery right after every live class.
      </>
    ),
    authorName: "Tunde A.",
    authorInitials: "TA",
    authorRole: "Founder, Apex STEM Scholars",
    avatarTone: "bg-teal-700 text-white",
    linkLabel: "Explore Science academies",
    to: subjectBrowseRoute("sciences"),
  },
  {
    id: "student-prep",
    body: (
      <>
        The interactive boards and{" "}
        <strong className="font-semibold text-foreground">
          notebook photo feedback
        </strong>{" "}
        helped me fix mistakes immediately between weekly tutoring sessions.
      </>
    ),
    authorName: "Nadia M.",
    authorInitials: "NM",
    authorRole: "High school Chemistry & Literature student",
    avatarTone: "bg-indigo-700 text-white",
    linkLabel: "Explore Languages & Literature",
    to: subjectBrowseRoute("languages-and-literature"),
  },
];

function QuoteMarkIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 28 20"
      className="h-5 w-7 text-muted-foreground/35 fill-current"
    >
      <path d="M6.4 0C2.9 0 0 2.9 0 6.4c0 3.3 2.5 5.9 5.7 6.3-.3 2.3-1.7 4.2-4 5.4l1.3 1.9C6.8 18.1 9.6 14.3 9.6 8.4V6.4C9.6 2.9 6.7 0 6.4 0zm15.2 0c-3.5 0-6.4 2.9-6.4 6.4 0 3.3 2.5 5.9 5.7 6.3-.3 2.3-1.7 4.2-4 5.4l1.3 1.9c3.8-1.9 6.6-5.7 6.6-11.6V6.4C24.8 2.9 21.9 0 21.6 0z" />
    </svg>
  );
}

export function TestimonialsSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-[26px]">
        Trusted by families, tutors, and academy founders
      </h2>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {TESTIMONIALS.map((item) => (
          <article
            key={item.id}
            className="flex flex-col justify-between rounded-xl border border-border bg-card p-6 transition-shadow hover:shadow-sm"
          >
            <div className="space-y-4">
              <QuoteMarkIcon />
              <p className="text-sm leading-relaxed text-foreground/90">
                {item.body}
              </p>
            </div>

            <div className="mt-7 space-y-4">
              <div className="flex items-center gap-3">
                <div
                  className={`grid size-10 shrink-0 place-items-center rounded-full text-xs font-bold ${item.avatarTone}`}
                >
                  {item.authorInitials}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {item.authorName}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {item.authorRole}
                  </p>
                </div>
              </div>

              <Link
                to={item.to}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors"
              >
                <span>{item.linkLabel}</span>
                <ChevronRight className="size-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
