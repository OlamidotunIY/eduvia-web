import { Check, Sparkles } from "lucide-react";
import type { MarketplaceOrganizationDetail } from "@/shared/domain";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/ui/accordion";
import { RichTextContent } from "@/shared/ui/rich-text-editor";

interface AcademySummaryAboutSectionProps {
  org: MarketplaceOrganizationDetail;
  aiSummaryBullets: string[];
}

export function AcademySummaryAboutSection({
  org,
  aiSummaryBullets,
}: AcademySummaryAboutSectionProps) {
  return (
    <>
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

      <section className="space-y-4">
        <h2 className="font-heading text-xl font-bold text-foreground">
          About this academy
        </h2>

        <RichTextContent
          content={org.description}
          className="text-sm leading-7 text-foreground/90 sm:text-[15px]"
          fallback={
            <p className="text-sm leading-7 text-foreground/90 sm:text-[15px]">
              Accredited online tutoring organization running structured live lessons, collaborative multi-mode whiteboards, curated homework tracking, and regular parent progress digests.
            </p>
          }
        />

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
    </>
  );
}
