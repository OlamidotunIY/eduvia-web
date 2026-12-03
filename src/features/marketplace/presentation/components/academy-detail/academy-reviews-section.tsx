import { Search, Star } from "lucide-react";
import type { MarketplaceOrganization } from "@/shared/domain";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/ui/accordion";
import { AcademyCard } from "../academy-card";

interface AcademyFaqItem {
  id: string;
  question: string;
  answer: string;
}

interface AcademyDiscoveryAndReviewsProps {
  orgName: string;
  recommendedOrganizations: MarketplaceOrganization[];
  faqs: AcademyFaqItem[];
}

export function AcademyDiscoveryAndReviews({
  orgName,
  recommendedOrganizations,
  faqs,
}: AcademyDiscoveryAndReviewsProps) {
  return (
    <>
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

      {faqs.length > 0 && (
        <section className="space-y-4 border-t border-border pt-8">
          <h2 className="font-heading text-xl font-bold text-foreground">FAQ</h2>
          <Accordion defaultValue={[faqs[0]!.id]}>
            {faqs.map((faq) => (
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
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-muted" />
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
            No parent reviews published yet for {orgName}.
          </span>
        </div>
      </section>
    </>
  );
}
