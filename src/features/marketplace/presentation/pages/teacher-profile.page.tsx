import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  Calendar,
  Clock,
  FileCheck2,
  GraduationCap,
  Home,
  Loader2,
  Star,
  Users,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMarketplaceTeacherProfileQuery } from "@/features/organization";
import { useSettingsDialog } from "@/features/settings";
import {
  APP_ROUTES,
  academyDetailRoute,
} from "@/shared/constant/routes.constants";
import { sessionStore } from "@/shared/store";
import { Badge } from "@/shared/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/shared/ui/breadcrumb";
import { Button } from "@/shared/ui/button";

export function TeacherProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const currentUser = sessionStore((s) => s.currentUser);
  const openSettings = useSettingsDialog((s) => s.openSettings);

  const isOwnProfile = Boolean(userId && currentUser?.user?.id === userId);

  const teacherQuery = useMarketplaceTeacherProfileQuery(userId);

  if (teacherQuery.isLoading) {
    return (
      <div className="mx-auto flex max-w-5xl items-center justify-center gap-2 px-4 py-24 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-emerald-700" />
        <span>Loading educator profile…</span>
      </div>
    );
  }

  if (teacherQuery.isError || !teacherQuery.data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <h1 className="font-heading text-2xl font-bold text-foreground">
          Educator profile not found
        </h1>
        <p className="text-sm text-muted-foreground">
          This educator profile is unavailable or no longer public.
        </p>
        <Button variant="outline" onClick={() => navigate(APP_ROUTES.MARKETPLACE_SUBJECTS)}>
          <ArrowLeft className="size-4 mr-2" />
          Back to Marketplace
        </Button>
      </div>
    );
  }

  const teacher = teacherQuery.data;
  const memberSinceLabel = new Date(teacher.memberSince).toLocaleDateString(
    undefined,
    { month: "short", year: "numeric" },
  );

  return (
    <div className="bg-background text-foreground">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
        {/* Breadcrumb */}
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <Link
                to={APP_ROUTES.MARKETPLACE_SUBJECTS}
                className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
              >
                <Home className="size-3.5" />
                <span>Subjects</span>
              </Link>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{teacher.fullName}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        {/* Hero Identity Card */}
        <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-start sm:justify-between sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            {teacher.avatarUrl ? (
              <img
                src={teacher.avatarUrl}
                alt={teacher.fullName}
                className="size-24 shrink-0 rounded-full border border-border object-cover"
              />
            ) : (
              <div className="grid size-24 shrink-0 place-items-center rounded-full bg-emerald-700 font-heading text-3xl font-bold text-white">
                {teacher.fullName.charAt(0).toUpperCase()}
              </div>
            )}

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                  {teacher.fullName}
                </h1>
                <Badge
                  variant="secondary"
                  className="bg-emerald-700/10 text-emerald-700 dark:text-emerald-400 border border-emerald-700/20"
                >
                  Verified Educator
                </Badge>
              </div>

              <p className="text-base font-medium text-muted-foreground">
                {teacher.headline || teacher.qualification || "Eduvia Educator"}
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                {teacher.qualification && (
                  <span className="inline-flex items-center gap-1.5">
                    <GraduationCap className="size-3.5 text-emerald-700 dark:text-emerald-400" />
                    {teacher.qualification}
                  </span>
                )}
                {teacher.yearOfExperience > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="size-3.5" />
                    {teacher.yearOfExperience}+ years experience
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="size-3.5" />
                  Joined {memberSinceLabel}
                </span>
              </div>

              {teacher.subjects.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {teacher.subjects.map((subject) => (
                    <Badge key={subject} variant="secondary" className="text-xs">
                      {subject}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          {isOwnProfile && (
            <Button
              type="button"
              variant="outline"
              onClick={() => openSettings("teacher-profile")}
              className="shrink-0"
            >
              Edit Portfolio
            </Button>
          )}
        </section>

        {/* Verified Portable Career Track Record */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-xl font-bold text-foreground">
                Verified Eduvia Track Record
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Cumulative teaching milestones earned across every academy and cohort on Eduvia.
              </p>
            </div>
            {teacher.careerStats.averageRating !== null && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm font-semibold">
                <Star className="size-4 fill-amber-400 text-amber-400" />
                <span>{teacher.careerStats.averageRating.toFixed(1)}</span>
                <span className="text-xs text-muted-foreground font-normal">
                  avg rating
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            <div className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <BookOpen className="size-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>Lessons Delivered</span>
              </div>
              <p className="mt-2 font-heading text-2xl font-bold text-foreground">
                {teacher.careerStats.completedLessonsCount}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="size-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>Teaching Hours</span>
              </div>
              <p className="mt-2 font-heading text-2xl font-bold text-foreground">
                {teacher.careerStats.teachingHours}h
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Users className="size-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>Students Mentored</span>
              </div>
              <p className="mt-2 font-heading text-2xl font-bold text-foreground">
                {teacher.careerStats.studentsTaughtCount}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <FileCheck2 className="size-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>Reports Filed</span>
              </div>
              <p className="mt-2 font-heading text-2xl font-bold text-foreground">
                {teacher.careerStats.reportsSubmittedCount}
              </p>
            </div>

            <div className="col-span-2 rounded-xl border border-border bg-card p-4 sm:col-span-1">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Building2 className="size-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>Academies</span>
              </div>
              <p className="mt-2 font-heading text-2xl font-bold text-foreground">
                {teacher.careerStats.academiesCount}
              </p>
            </div>
          </div>
        </section>

        {/* Two-column Bio + Accomplishments */}
        <div className="grid gap-8 md:grid-cols-12">
          <section className="space-y-3 md:col-span-7">
            <h2 className="font-heading text-xl font-bold text-foreground">
              About {teacher.firstName}
            </h2>
            <div className="rounded-xl border border-border bg-card p-5">
              {teacher.bio ? (
                <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
                  {teacher.bio}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {teacher.fullName} teaches on Eduvia with personalized live sessions and structured parent progress reporting.
                </p>
              )}
            </div>
          </section>

          <section className="space-y-3 md:col-span-5">
            <h2 className="flex items-center gap-2 font-heading text-xl font-bold text-foreground">
              <Award className="size-5 text-emerald-700 dark:text-emerald-400" />
              <span>Certifications &amp; Milestones</span>
            </h2>
            <div className="rounded-xl border border-border bg-card p-5 space-y-3">
              {teacher.accomplishments.length > 0 ? (
                teacher.accomplishments.map((item, idx) => (
                  <div
                    key={`${item.title}-${idx}`}
                    className="rounded-lg border border-border/70 bg-muted/20 p-3"
                  >
                    <p className="text-sm font-semibold text-foreground">
                      {item.title}
                    </p>
                    {(item.issuer || item.year) && (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {[item.issuer, item.year].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-xs text-muted-foreground">
                  No additional credentials listed yet.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Affiliated Academies */}
        <section className="space-y-4 border-t border-border pt-8">
          <div>
            <h2 className="font-heading text-xl font-bold text-foreground">
              Affiliated Academies
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Public Eduvia academies where {teacher.firstName} leads or teaches.
            </p>
          </div>

          {teacher.affiliations.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {teacher.affiliations.map((academy) => (
                <Link
                  key={academy.id}
                  to={academyDetailRoute(academy.slug || academy.id)}
                  className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-emerald-700/50 hover:bg-muted/30"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {academy.logoUrl ? (
                      <img
                        src={academy.logoUrl}
                        alt={academy.name}
                        className="size-11 shrink-0 rounded-full border border-border object-cover"
                      />
                    ) : (
                      <div className="grid size-11 shrink-0 place-items-center rounded-full bg-emerald-700 text-sm font-bold text-white">
                        {academy.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground group-hover:underline">
                        {academy.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {academy.role} · {academy.country}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
              {teacher.firstName} is currently an independent educator exploring academy partnerships on Eduvia.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
