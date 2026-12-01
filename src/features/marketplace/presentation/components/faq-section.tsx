import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/ui/accordion";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { Link } from "react-router-dom";

interface FaqEntry {
  id: string;
  question: string;
  answer: React.ReactNode;
}

const FAQ_ENTRIES: FaqEntry[] = [
  {
    id: "what-is-eduvia",
    question: "What is Eduvia?",
    answer: (
      <>
        Eduvia is an online tutoring marketplace where parents discover vetted
        academies across dozens of{" "}
        <Link
          to={APP_ROUTES.MARKETPLACE_SUBJECTS}
          className="underline underline-offset-2 text-foreground hover:text-emerald-700 dark:hover:text-emerald-400"
        >
          academic &amp; technical subjects
        </Link>
        , and independent educators apply to join established tutoring teams.
        No fragmented tools required—enroll learners, schedule classes, run
        live boards, and share parent progress reports in one workspace.
      </>
    ),
  },
  {
    id: "how-parents-enroll",
    question: "How do parents find the right academy and enroll a child?",
    answer:
      "Browse public academies from the homepage or Marketplace by subject, monthly tuition, or curriculum focus. Open any academy page to inspect its subjects and plans, then click Enroll Child to link or create your learner profile and subscribe cleanly.",
  },
  {
    id: "teacher-vs-founder",
    question:
      "How do independent teachers apply, or launch their own academy?",
    answer:
      "Educators browse hiring academies in Marketplace Mode and submit subject-specific teaching applications with tracking in My Applications. If you run your own tutoring organization, you can create an academy, enable public Marketplace listing, and switch smoothly between Marketplace Mode and your teaching Dashboard.",
  },
  {
    id: "student-safety",
    question: "Can students browse the public marketplace directly?",
    answer:
      "No. Student accounts are provisioned safely by parents or academy administrators. Students sign in through dedicated student sign-in straight into their scheduled classrooms, assignments, and live sessions.",
  },
  {
    id: "live-classroom-features",
    question:
      "Are live classrooms, interactive boards, and parent reports included?",
    answer:
      "Yes. Every scheduled lesson pairs meeting links with an interactive multi-mode classroom board (Teach, Classwork, Assignment, Review), inline grading, and teacher-approved parent progress digests.",
  },
  {
    id: "ai-tools",
    question: "How does Eduvia AI support teachers and students?",
    answer:
      "Eduvia AI helps teachers draft curriculum-aligned lesson guides, exercises, and formative checks while giving students safe, guided study explanations aligned to their current lesson topics.",
  },
];

export function FaqSection() {
  return (
    <section className="border-t border-border bg-background py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <h2 className="font-heading text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
              FAQs
            </h2>
          </div>

          <div className="lg:col-span-8">
            <Accordion defaultValue={["what-is-eduvia"]}>
              {FAQ_ENTRIES.map((item) => (
                <AccordionItem
                  key={item.id}
                  value={item.id}
                  className="border-border"
                >
                  <AccordionTrigger className="py-5 text-left text-[15px] font-semibold text-foreground hover:text-foreground/80 hover:no-underline sm:text-base cursor-pointer">
                    {item.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-sm leading-relaxed text-muted-foreground pb-5">
                    {item.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </div>
    </section>
  );
}
