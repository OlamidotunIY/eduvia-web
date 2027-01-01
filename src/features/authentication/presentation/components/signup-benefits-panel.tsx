import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/shared/ui/logo";

const INCLUDED_FEATURES = [
  {
    title: "Live interactive classrooms",
    description:
      "Teach with synced whiteboards, live math graphing, code studio, and LiveKit audio/video.",
  },
  {
    title: "AI lesson planning & reports",
    description:
      "Draft structured lesson guides, worked examples, and post-class parent feedback in seconds.",
  },
  {
    title: "Structured curriculum & question bank",
    description:
      "Organize courses, strands, and reusable assessments across every learning group.",
  },
  {
    title: "Academy & schedule operations",
    description:
      "Manage recurring timetables, enrollments, teacher applications, and attendance effortlessly.",
  },
  {
    title: "Parent visibility & progress tracking",
    description:
      "Keep families informed with clear milestones, session summaries, and billing updates.",
  },
] as const;

export function SignupBenefitsPanel() {
  const [expanded, setExpanded] = useState(true);

  return (
    <aside className="relative hidden flex-col justify-between overflow-hidden bg-zinc-950 px-6 py-10 text-zinc-50 sm:px-10 lg:flex lg:px-16 lg:py-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 size-96 rounded-full bg-emerald-600/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 size-80 rounded-full bg-emerald-500/10 blur-3xl"
      />

      <div className="relative hidden lg:block">
        <Logo size="lg" textColor="text-white" />
      </div>

      <div className="relative my-auto max-w-md py-4 lg:py-8">
        <h2 className="font-heading text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Create your free account
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-zinc-300 sm:text-base">
          Explore Eduvia&apos;s core tools for educators, academies, and
          families.
        </p>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-white hover:text-emerald-300 transition-colors cursor-pointer"
        >
          <span>See what&apos;s included</span>
          {expanded ? (
            <ChevronUp className="size-4" />
          ) : (
            <ChevronDown className="size-4" />
          )}
        </button>

        {expanded && (
          <ul className="mt-6 space-y-5">
            {INCLUDED_FEATURES.map((item) => (
              <li key={item.title} className="flex items-start gap-3">
                <Check className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                <div>
                  <p className="text-sm font-semibold text-white">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">
                    {item.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="relative hidden text-xs text-zinc-500 lg:block">
        Trusted by tutoring academies, independent teachers, and parents.
      </p>
    </aside>
  );
}
