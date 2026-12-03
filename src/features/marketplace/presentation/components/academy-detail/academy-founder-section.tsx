import {
  ArrowRight,
  Award,
  Building2,
  Calendar,
  Clock,
  GraduationCap,
} from "lucide-react";
import { Link } from "react-router-dom";
import { teacherProfileRoute } from "@/shared/constant/routes.constants";
import type { MarketplaceOrganizationDetail } from "@/shared/domain";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";

interface AcademyFounderSectionProps {
  org: MarketplaceOrganizationDetail;
  onOpenContact: () => void;
}

export function AcademyFounderSection({
  org,
  onOpenContact,
}: AcademyFounderSectionProps) {
  return (
    <section className="space-y-4 border-t border-border pt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-xl font-bold text-foreground">
          Meet the Founder
        </h2>
        {org.founder && (
          <Link
            to={teacherProfileRoute(org.founder.userId)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
          >
            <span>View full educator profile</span>
            <ArrowRight className="size-4" />
          </Link>
        )}
      </div>

      {org.founder ? (
        <>
          <div className="flex flex-wrap items-center gap-4">
            {org.founder.avatarUrl ? (
              <img
                src={org.founder.avatarUrl}
                alt={org.founder.fullName}
                className="size-16 rounded-full border border-border object-cover"
              />
            ) : (
              <div className="grid size-16 place-items-center rounded-full bg-emerald-700 font-heading text-2xl font-bold text-white">
                {org.founder.fullName.charAt(0).toUpperCase()}
              </div>
            )}

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={teacherProfileRoute(org.founder.userId)}
                  className="text-base font-bold text-foreground hover:underline"
                >
                  {org.founder.fullName}
                </Link>
                <Badge
                  variant="secondary"
                  className="rounded bg-foreground px-2 py-0.5 text-[11px] font-semibold text-background"
                >
                  Academy Founder
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {org.founder.headline ||
                  org.founder.qualification ||
                  `Lead Educator at ${org.name}`}
              </p>
              <p className="text-xs text-muted-foreground">
                {[
                  org.founder.qualification || null,
                  org.founder.yearOfExperience > 0
                    ? `${org.founder.yearOfExperience}+ yrs teaching`
                    : null,
                  org.country,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={onOpenContact}
              className="h-10 rounded-md border-border px-4 text-sm font-semibold text-foreground hover:bg-muted/70"
            >
              Contact academy
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onOpenContact}
              className="h-10 gap-1.5 rounded-md border-border px-4 text-sm font-semibold text-foreground hover:bg-muted/70"
            >
              <Calendar className="size-4" />
              <span>Book a consultation</span>
            </Button>
          </div>

          <div className="space-y-5 rounded-lg border border-border p-5">
            <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  Lessons Delivered
                </p>
                <p className="mt-0.5 font-semibold text-foreground">
                  {org.founder.careerStats.completedLessonsCount}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Teaching Hours</p>
                <p className="mt-0.5 font-semibold text-foreground">
                  {org.founder.careerStats.teachingHours}h
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  Students Mentored
                </p>
                <p className="mt-0.5 font-semibold text-foreground">
                  {org.founder.careerStats.studentsTaughtCount}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  Reports Submitted
                </p>
                <p className="mt-0.5 font-semibold text-foreground">
                  {org.founder.careerStats.reportsSubmittedCount}
                </p>
              </div>
            </div>

            {org.founder.bio && (
              <div className="border-t border-border pt-4">
                <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
                  {org.founder.bio}
                </p>
              </div>
            )}

            {org.founder.accomplishments.length > 0 && (
              <div className="border-t border-border pt-4 space-y-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <Award className="size-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>Verified Credentials &amp; Milestones</span>
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {org.founder.accomplishments.slice(0, 4).map((item, index) => (
                    <div
                      key={`${item.title}-${index}`}
                      className="rounded-md border border-border/70 bg-muted/20 px-3 py-2 text-xs"
                    >
                      <p className="font-semibold text-foreground">
                        {item.title}
                      </p>
                      {(item.issuer || item.year) && (
                        <p className="mt-0.5 text-muted-foreground">
                          {[item.issuer, item.year].filter(Boolean).join(" · ")}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {org.founder.subjects.length > 0 && (
              <div className="border-t border-border pt-4 flex flex-wrap gap-1.5">
                {org.founder.subjects.map((sub) => (
                  <Badge key={sub} variant="secondary" className="text-xs">
                    {sub}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="space-y-4 rounded-lg border border-border p-5">
          <p className="text-sm text-muted-foreground">
            Reach out to the {org.name} teaching team to discuss placements,
            curriculum pace, and trial sessions.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={onOpenContact}
              className="h-10 rounded-md border-border px-4 text-sm font-semibold text-foreground hover:bg-muted/70"
            >
              Contact academy
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onOpenContact}
              className="h-10 gap-1.5 rounded-md border-border px-4 text-sm font-semibold text-foreground hover:bg-muted/70"
            >
              <Calendar className="size-4" />
              <span>Book a consultation</span>
            </Button>
          </div>
        </div>
      )}

      {org.teachers.length > 0 && (
        <div className="space-y-3 pt-4">
          <h3 className="flex items-center gap-2 text-base font-bold text-foreground">
            <GraduationCap className="size-4 text-emerald-700 dark:text-emerald-400" />
            <span>Educators at {org.name}</span>
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {org.teachers.slice(0, 6).map((teacher) => (
              <Link
                key={teacher.userId}
                to={teacherProfileRoute(teacher.userId)}
                className="flex items-start gap-3 rounded-lg border border-border p-3.5 transition-colors hover:bg-muted/40"
              >
                {teacher.avatarUrl ? (
                  <img
                    src={teacher.avatarUrl}
                    alt={teacher.fullName}
                    className="size-11 shrink-0 rounded-full border border-border object-cover"
                  />
                ) : (
                  <div className="grid size-11 shrink-0 place-items-center rounded-full bg-emerald-700 text-sm font-bold text-white">
                    {teacher.fullName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {teacher.fullName}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {teacher.headline ||
                      teacher.qualification ||
                      "Eduvia Verified Educator"}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3" />
                      {teacher.careerStats.completedLessonsCount} lessons
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="size-3" />
                      {teacher.careerStats.academiesCount} academy
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
