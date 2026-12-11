import { CalendarClock, GraduationCap, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { academyDetailRoute } from "@/shared/constant/routes.constants";
import type { MarketplaceOrganization } from "@/shared/domain";
import { formatMinorCurrency } from "@/shared/lib/currency";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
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

function formatBillingInterval(interval: string): string {
  const normalized = interval.toLowerCase();
  if (normalized === "monthly") return "month";
  if (normalized === "quarterly") return "quarter";
  if (normalized === "annually" || normalized === "yearly") return "year";
  return interval;
}

/** Editorial showcase card for public marketplace academies with clean typographic hierarchy and accurate currency formatting. */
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
      ? `Live tutoring across ${organization.subjects
          .slice(0, 3)
          .map((s) => s.name)
          .join(", ")}.`
      : "Live interactive classrooms, structured feedback, and parent progress updates.");

  const formattedStartingPrice = organization.startingPrice
    ? formatMinorCurrency(
        organization.startingPrice.amount,
        organization.startingPrice.currency,
      )
    : null;

  const visibleSubjects = organization.subjects.slice(0, 2);
  const extraSubjectsCount = Math.max(
    0,
    organization.subjects.length - visibleSubjects.length,
  );
  const showHiringPill =
    organization.acceptingTeachers && ctaMode !== "parent";

  return (
    <Link
      to={academyDetailRoute(slugOrId)}
      className="group flex h-full flex-col rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-4"
    >
      {/* Clean 16:10 Rounded Cover Media */}
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-muted">
        <img
          src={coverSrc}
          alt={organization.name}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        {showHiringPill ? (
          <span className="absolute left-3 top-3 rounded-full bg-background/90 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-xs backdrop-blur-md">
            Hiring tutors
          </span>
        ) : null}
      </div>

      {/* Editorial Body */}
      <div className="flex flex-1 flex-col gap-2 pt-3.5">
        {/* Identity + Origin */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <Avatar size="sm" className="shrink-0">
              {organization.logoUrl ? (
                <AvatarImage
                  src={organization.logoUrl}
                  alt={`${organization.name} logo`}
                />
              ) : null}
              <AvatarFallback className="bg-emerald-600 text-[10px] font-bold text-white">
                {getInitials(organization.name)}
              </AvatarFallback>
            </Avatar>
            <h3 className="truncate font-heading text-[15px] font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
              {organization.name}
            </h3>
          </div>

          {organization.country ? (
            <span
              className="inline-flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground"
              title={countryName ?? organization.country}
            >
              <CountryFlag
                code={organization.country}
                name={countryName ?? organization.country}
              />
              <span className="font-medium">{organization.country}</span>
            </span>
          ) : null}
        </div>

        {/* Summary Description */}
        <p className="line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
          {summaryLine}
        </p>

        {/* Quiet Subjects & Scale Metadata */}
        {visibleSubjects.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {visibleSubjects.map((subject) => (
              <span
                key={subject.id}
                className="max-w-36 truncate rounded-md bg-muted/80 px-2 py-0.5 text-[11px] font-medium text-foreground/80"
              >
                {subject.name}
              </span>
            ))}
            {extraSubjectsCount > 0 ? (
              <span className="text-[11px] text-muted-foreground">
                +{extraSubjectsCount} more
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 pt-0.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Users className="size-3.5 text-muted-foreground/80" />
            <span>
              {organization.teacherCount}{" "}
              {organization.teacherCount === 1 ? "tutor" : "tutors"}
            </span>
          </span>
          <span className="inline-flex items-center gap-1">
            <GraduationCap className="size-3.5 text-muted-foreground/80" />
            <span>
              {organization.studentCount}{" "}
              {organization.studentCount === 1 ? "student" : "students"}
            </span>
          </span>
          {organization.startingPrice?.lessonsPerInterval ? (
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="size-3.5 text-muted-foreground/80" />
              <span>
                {organization.startingPrice.lessonsPerInterval} lessons/
                {formatBillingInterval(
                  organization.startingPrice.billingInterval,
                )}
              </span>
            </span>
          ) : null}
        </div>

        {/* Enrollment Price Anchor */}
        <div className="mt-auto flex items-baseline justify-between gap-2 pt-1.5">
          {formattedStartingPrice && organization.startingPrice ? (
            <p className="text-xs text-muted-foreground">
              <span>From </span>
              <span className="font-heading text-base font-bold tracking-tight text-foreground tabular-nums">
                {formattedStartingPrice}
              </span>
              <span>
                {" "}
                /{" "}
                {formatBillingInterval(
                  organization.startingPrice.billingInterval,
                )}
              </span>
            </p>
          ) : (
            <p className="text-xs font-medium text-foreground">
              Custom tuition plans
            </p>
          )}

          {organization.activePlansCount > 0 ? (
            <span className="shrink-0 text-xs text-muted-foreground">
              {organization.activePlansCount}{" "}
              {organization.activePlansCount === 1 ? "plan" : "plans"}
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
