import { Check, Heart, Home, Share2, Star } from "lucide-react";
import { Link } from "react-router-dom";
import type { PlatformSubjectTaxonomyItem } from "@/features/curriculum";
import {
  APP_ROUTES,
  subjectBrowseRoute,
} from "@/shared/constant/routes.constants";
import {
  toCategorySlug,
  type MarketplaceOrganizationDetail,
} from "@/shared/domain";
import { Badge } from "@/shared/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/shared/ui/breadcrumb";
import { Button } from "@/shared/ui/button";

interface AcademyBreadcrumbToolbarProps {
  orgName: string;
  isAuthenticated: boolean;
  primaryTaxonomySubject: PlatformSubjectTaxonomyItem | null;
  copiedShare: boolean;
  onShareCopy: () => void;
}

export function AcademyBreadcrumbToolbar({
  orgName,
  isAuthenticated,
  primaryTaxonomySubject,
  copiedShare,
  onShareCopy,
}: AcademyBreadcrumbToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <Link
              to={
                isAuthenticated
                  ? APP_ROUTES.MARKETPLACE_SUBJECTS
                  : APP_ROUTES.HOME
              }
              className="inline-flex items-center text-muted-foreground hover:text-foreground"
              aria-label="Home"
            >
              <Home className="size-3.5" />
            </Link>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          {primaryTaxonomySubject ? (
            <>
              <BreadcrumbItem>
                <Link
                  to={subjectBrowseRoute(
                    toCategorySlug(primaryTaxonomySubject.category),
                  )}
                  className="text-muted-foreground hover:text-foreground"
                >
                  {primaryTaxonomySubject.category}
                </Link>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <Link
                  to={subjectBrowseRoute(
                    toCategorySlug(primaryTaxonomySubject.category),
                    primaryTaxonomySubject.slug ??
                      toCategorySlug(primaryTaxonomySubject.name),
                  )}
                  className="text-muted-foreground hover:text-foreground"
                >
                  {primaryTaxonomySubject.name}
                </Link>
              </BreadcrumbItem>
            </>
          ) : (
            <BreadcrumbItem>
              <Link
                to={APP_ROUTES.MARKETPLACE_SUBJECTS}
                className="text-muted-foreground hover:text-foreground"
              >
                Subjects
              </Link>
            </BreadcrumbItem>
          )}
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="text-foreground">
              {orgName}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label="Save academy"
          className="border-border text-muted-foreground hover:text-foreground"
        >
          <Heart className="size-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label="Share academy"
          onClick={onShareCopy}
          className="border-border text-muted-foreground hover:text-foreground"
        >
          {copiedShare ? (
            <Check className="size-4 text-emerald-700 dark:text-emerald-400" />
          ) : (
            <Share2 className="size-4" />
          )}
        </Button>
      </div>
    </div>
  );
}

interface AcademyHeroSectionProps {
  org: MarketplaceOrganizationDetail;
  heroCoverUrl: string;
}

export function AcademyHeroSection({
  org,
  heroCoverUrl,
}: AcademyHeroSectionProps) {
  return (
    <section className="space-y-4">
      <h1 className="font-heading text-2xl font-bold leading-snug tracking-tight text-foreground sm:text-3xl">
        {org.name}
        {org.subjects.length > 0
          ? ` — Live Tutoring in ${org.subjects
              .slice(0, 3)
              .map((s) => s.name)
              .join(", ")}`
          : ""}
      </h1>

      <div className="flex flex-wrap items-center gap-3 text-sm">
        {org.logoUrl ? (
          <img
            src={org.logoUrl}
            alt={org.name}
            className="size-11 rounded-full border border-border object-cover"
          />
        ) : (
          <div className="grid size-11 place-items-center rounded-full bg-emerald-700 font-heading text-lg font-bold text-white">
            {org.name.charAt(0).toUpperCase()}
          </div>
        )}

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-foreground">{org.name}</span>
            <Badge
              variant="secondary"
              className="rounded bg-foreground px-2 py-0.5 text-[11px] font-semibold text-background"
            >
              Verified Academy
            </Badge>
            {org.acceptingTeachers && (
              <Badge
                variant="outline"
                className="border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300"
              >
                Hiring Tutors
              </Badge>
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1 font-bold text-foreground">
              <Star className="size-3.5 fill-slate-950 text-foreground" />
              {org.teacherCount} educators
            </span>
            <span>·</span>
            <span>{org.studentCount} active learners</span>
            <span>·</span>
            <span>{org.activeClassroomCount} live classrooms</span>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-muted">
        <div className="aspect-video w-full overflow-hidden">
          <img
            src={heroCoverUrl}
            alt={`${org.name} showcase`}
            className="h-full w-full object-cover"
          />
        </div>
      </div>
    </section>
  );
}
