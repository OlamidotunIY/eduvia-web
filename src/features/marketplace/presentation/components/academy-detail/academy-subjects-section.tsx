import { BookOpen } from "lucide-react";
import { useState } from "react";
import type { MarketplaceOrganizationDetail } from "@/shared/domain";
import { Badge } from "@/shared/ui/badge";

interface AcademySubjectsSectionProps {
  org: MarketplaceOrganizationDetail;
  heroCoverUrl: string;
}

export function AcademySubjectsSection({
  org,
  heroCoverUrl,
}: AcademySubjectsSectionProps) {
  const [activeSubjectId, setActiveSubjectId] = useState<string | null>(null);

  if (org.subjects.length === 0) return null;

  const selectedPortfolioSubject =
    org.subjects.find((s) => s.id === activeSubjectId) ??
    org.subjects[0] ??
    null;

  return (
    <section className="space-y-4 border-t border-border pt-8">
      <h2 className="font-heading text-xl font-bold text-foreground">
        Academy Subjects &amp; Curriculum Focus
      </h2>

      <div className="rounded-lg border border-border p-5">
        <div className="grid gap-6 md:grid-cols-12 items-center">
          <div className="md:col-span-6 overflow-hidden rounded-lg bg-muted aspect-video">
            <img
              src={heroCoverUrl}
              alt={selectedPortfolioSubject?.name ?? org.name}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="md:col-span-6 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="text-xs">
                Active Track
              </Badge>
              {selectedPortfolioSubject &&
                org.acceptingTeachersFor.includes(
                  selectedPortfolioSubject.id,
                ) && (
                  <Badge className="bg-emerald-700 text-white text-xs">
                    Hiring Educators
                  </Badge>
                )}
            </div>
            <h3 className="font-heading text-lg font-bold text-foreground">
              {selectedPortfolioSubject?.name}
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {selectedPortfolioSubject?.description ||
                `Structured live lessons, whiteboard classwork, and mastery checks led by verified instructors at ${org.name}.`}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {org.subjects.map((subject) => {
          const selected = selectedPortfolioSubject?.id === subject.id;
          return (
            <button
              key={subject.id}
              type="button"
              onClick={() => setActiveSubjectId(subject.id)}
              className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                selected
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-background text-foreground/90 hover:border-ring"
              }`}
            >
              <BookOpen className="mr-1.5 inline size-3.5" />
              {subject.name}
            </button>
          );
        })}
      </div>
    </section>
  );
}
