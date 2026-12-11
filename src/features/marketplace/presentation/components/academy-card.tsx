import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  CalendarClock,
  GraduationCap,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { academyDetailRoute } from "@/shared/constant/routes.constants";
import type { MarketplaceOrganization } from "@/shared/domain";
import { formatMinorCurrency } from "@/shared/lib/currency";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/shared/ui/card";
import { CountryFlag, getCountryName } from "@/shared/ui/country-flag";
import { stripRichTextToPlainText } from "@/shared/ui/rich-text-editor";
import { resolveAcademyCover } from "./academy-cover";

interface AcademyCardProps {
  organization: MarketplaceOrganization;
  ctaMode?: "parent" | "teacher" | "auto";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ED";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

/** Redesigned borderless showcase card for public marketplace academies with formatted enrollment currency. */
export function AcademyCard({
  organization,
  ctaMode = "auto",
}: AcademyCardProps) {
  const slugOrId = organization.slug || organization.id;
  const coverSrc = resolveAcademyCover(organization);
  const countryName = organization.country
    ? getCountryName(organization.country)
    : null;

  const summaryLine =
    stripRichTextToPlainText(organization.description) ||
    (organization.subjects.length > 0
      ? `Live interactive instruction across ${organization.subjects
          .slice(0, 3)
          .map((s) => s.name)
          .join(", ")}.`
      : "Live interactive classrooms, weekly assignments, and parent progress reports.");

  const formattedStartingPrice = organization.startingPrice
    ? formatMinorCurrency(
        organization.startingPrice.amount,
        organization.startingPrice.currency,
      )
    : null;

  const visibleSubjects = organization.subjects.slice(0, 3);
  const extraSubjectsCount = Math.max(
    0,
    organization.subjects.length - visibleSubjects.length,
  );
  const showHiringBadge =
    organization.acceptingTeachers && ctaMode !== "parent";

  return (
    <Link
      to={academyDetailRoute(slugOrId)}
      className="group block h-full focus:outline-none"
    >
      <Card
        size="sm"
        variant="borderless"
        interactive
        className="h-full justify-between gap-3 pt-0"
      >
        <div>
          {/* 16:9 Cover Showcase Image */}
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
            <img
              src={coverSrc}
              alt={organization.name}
              className="h-full w-full object-cover transition-transform duration-300 group-hover/card:scale-[1.03]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />

            <div className="absolute inset-x-3 top-2.5 flex items-center justify-between gap-2">
              {organization.country ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
                  <CountryFlag
                    code={organization.country}
                    name={countryName ?? organization.country}
                  />
                  <span>{countryName ?? organization.country}</span>
                </span>
              ) : (
                <span />
              )}

              {showHiringBadge ? (
                <Badge className="gap-1 rounded-full border-0 bg-emerald-600/95 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                  <Briefcase className="size-3" />
                  Hiring
                </Badge>
              ) : null}
            </div>
          </div>

          <CardHeader className="gap-2 pt-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <Avatar size="default" className="shrink-0">
                {organization.logoUrl ? (
                  <AvatarImage
                    src={organization.logoUrl}
                    alt={`${organization.name} logo`}
                  />
                ) : null}
                <AvatarFallback className="bg-emerald-600 text-xs font-bold text-white">
                  {getInitials(organization.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h3 className="truncate font-heading text-sm font-bold text-foreground transition-colors group-hover/card:text-primary">
                    {organization.name}
                  </h3>
                  <BadgeCheck
                    className="size-4 shrink-0 text-emerald-500"
                    aria-label="Verified academy"
                  />
                </div>
                {organization.activePlansCount > 0 ? (
                  <p className="text-[11px] text-muted-foreground">
                    {organization.activePlansCount}{" "}
                    {organization.activePlansCount === 1
                      ? "tuition plan"
                      : "tuition plans"}
                  </p>
                ) : null}
              </div>
            </div>
          </CardHeader>

          <CardContent className="gap-3 pt-1 text-xs">
            <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {summaryLine}
            </p>

            {/* Subjects Covered */}
            {visibleSubjects.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {visibleSubjects.map((subject) => (
                  <Badge
                    key={subject.id}
                    variant="secondary"
                    className="max-w-32 truncate rounded-md bg-background/60 px-2 py-0.5 text-[10px] font-normal text-foreground dark:bg-background/45"
                  >
                    {subject.name}
                  </Badge>
                ))}
                {extraSubjectsCount > 0 ? (
                  <span className="text-[10px] font-medium text-muted-foreground">
                    +{extraSubjectsCount} more
                  </span>
                ) : null}
              </div>
            ) : null}

            {/* Academy Quick Stats */}
            <div className="flex flex-wrap items-center gap-3 rounded-lg bg-background/60 px-2.5 py-2 text-[11px] text-muted-foreground dark:bg-background/45">
              <span className="inline-flex items-center gap-1">
                <Users className="size-3.5 text-primary/80" />
                <strong className="font-semibold text-foreground">
                  {organization.teacherCount}
                </strong>{" "}
                {organization.teacherCount === 1 ? "tutor" : "tutors"}
              </span>
              <span className="inline-flex items-center gap-1">
                <GraduationCap className="size-3.5 text-primary/80" />
                <strong className="font-semibold text-foreground">
                  {organization.studentCount}
                </strong>{" "}
                {organization.studentCount === 1 ? "student" : "students"}
              </span>
              {organization.startingPrice?.lessonsPerInterval ? (
                <span className="inline-flex items-center gap-1">
                  <CalendarClock className="size-3.5 text-primary/80" />
                  <span>
                    {organization.startingPrice.lessonsPerInterval} lessons/
                    {organization.startingPrice.billingInterval}
                  </span>
                </span>
              ) : null}
            </div>
          </CardContent>
        </div>

        <CardFooter className="justify-between border-t border-border/50 pt-3">
          <div>
            {formattedStartingPrice && organization.startingPrice ? (
              <>
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  From
                </p>
                <p className="font-heading text-base font-bold text-foreground">
                  {formattedStartingPrice}
                  <span className="text-xs font-normal text-muted-foreground">
                    {" "}
                    / {organization.startingPrice.billingInterval}
                  </span>
                </p>
              </>
            ) : (
              <>
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Tuition
                </p>
                <p className="text-xs font-semibold text-foreground">
                  Custom plans available
                </p>
              </>
            )}
          </div>

          <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
            <span>
              {ctaMode === "teacher" && organization.acceptingTeachers
                ? "Apply"
                : "Explore"}
            </span>
            <ArrowRight className="size-3.5 transition-transform group-hover/card:translate-x-0.5" />
          </span>
        </CardFooter>
      </Card>
    </Link>
  );
}
