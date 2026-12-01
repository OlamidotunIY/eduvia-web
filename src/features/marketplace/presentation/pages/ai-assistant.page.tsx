import {
  Calculator,
  CheckCircle2,
  Mic,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import promoAcademyImg from "@/assets/marketplace/promo-academy.jpg";

const ASSISTANT_PILLARS = [
  {
    icon: ShieldCheck,
    badge: "Human-in-the-Loop",
    title: "Teachers review and approve every action",
    summary:
      "Eduvia's Smart Teaching Assistant never changes student records, attaches homework, or messages families automatically. Every draft waits for explicit teacher approval.",
    bullets: [
      "Side-by-side preview before modifying any lesson board or report",
      "Academy owners govern delegation policies per organization",
    ],
  },
  {
    icon: Calculator,
    badge: "STEM & Whiteboards",
    title: "Handwritten math & graph step analysis",
    summary:
      "Built for real tutoring boards—recognizing handwritten equations and checking algebraic working step by step during live classes.",
    bullets: [
      "Reads student handwritten steps straight from uploaded notebook images",
      "Supports linear, quadratic, and curve plotting exercises",
    ],
  },
  {
    icon: Search,
    badge: "Academy-Grounded",
    title: "Grounded in your academy's own guides",
    summary:
      "Index your organization's teaching guides, mark schemes, and syllabus materials so generated questions match your teaching standards.",
    bullets: [
      "Private knowledge base scoped strictly to your organization",
      "Aligned directly to regional K-12 curriculum nodes",
    ],
  },
  {
    icon: Mic,
    badge: "Hands-Free Prep",
    title: "Live voice dictation for rapid wrap-ups",
    summary:
      "Dictate lesson prep requests or post-lesson parent summaries directly between classes with real-time transcription.",
    bullets: [
      "Real-time voice streaming inside Command Center & Ask AI drawer",
      "Fast switching between typing and speaking",
    ],
  },
];

export function AiAssistantShowcasePage() {
  return (
    <div className="w-full bg-background text-foreground">
      <section className="border-b border-border bg-muted/40 py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <Sparkles className="size-3.5" />
              Smart Teaching Assistant
            </div>
            <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
              Less after-hours admin. Teachers always in control.
            </h1>
            <p className="text-base text-muted-foreground sm:text-lg leading-relaxed">
              Designed exclusively for academy educators inside Dashboard
              Mode—draft lesson reports, prepare syllabus-aligned practice
              sets, and check handwritten math without surrendering judgment.
            </p>
          </div>
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-border bg-muted shadow-sm aspect-[16/10]">
              <img
                src={promoAcademyImg}
                alt="Tutor preparing interactive materials with Eduvia Teaching Assistant"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-6 md:grid-cols-2">
          {ASSISTANT_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-border bg-background p-6 space-y-4"
              >
                <div className="flex items-center gap-2.5">
                  <div className="grid size-9 place-items-center rounded-lg bg-emerald-50 text-emerald-700 dark:text-emerald-400">
                    <Icon className="size-4" />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    {item.badge}
                  </span>
                </div>
                <h2 className="font-heading text-xl font-bold text-foreground">
                  {item.title}
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {item.summary}
                </p>
                <ul className="space-y-2 border-t border-border pt-3">
                  {item.bullets.map((bullet) => (
                    <li
                      key={bullet}
                      className="flex items-start gap-2 text-xs sm:text-sm text-foreground/90"
                    >
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
