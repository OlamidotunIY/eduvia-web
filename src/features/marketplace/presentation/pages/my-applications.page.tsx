import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  FileCheck2,
  LayoutDashboard,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { refreshCurrentUser } from "@/features/authentication";
import { useMyTeacherApplicationsQuery } from "@/features/organization";
import {
  academyDetailRoute,
  APP_ROUTES,
} from "@/shared/constant/routes.constants";
import type { TeacherApplicationStatus } from "@/shared/domain";
import { sessionStore } from "@/shared/store";
import { Badge } from "@/shared/ui/badge";
import { Button, buttonVariants } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";

const STATUS_FILTERS: Array<{ id: "all" | TeacherApplicationStatus; label: string }> = [
  { id: "all", label: "All Applications" },
  { id: "pending_review", label: "Pending Review" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Declined" },
];

export function MyApplicationsPage() {
  const navigate = useNavigate();
  const currentUser = sessionStore((state) => state.currentUser);
  const applicationsQuery = useMyTeacherApplicationsQuery();
  const applications = useMemo(
    () => applicationsQuery.data ?? [],
    [applicationsQuery.data],
  );
  const [filter, setFilter] = useState<"all" | TeacherApplicationStatus>("all");

  const counts = useMemo(() => {
    return {
      total: applications.length,
      pending: applications.filter((a) => a.isPending()).length,
      approved: applications.filter((a) => a.isApproved()).length,
      rejected: applications.filter((a) => a.isRejected()).length,
    };
  }, [applications]);

  const filtered = useMemo(() => {
    if (filter === "all") return applications;
    if (filter === "rejected") {
      return applications.filter((a) => a.isRejected());
    }
    return applications.filter((a) => a.status === filter);
  }, [applications, filter]);

  const handleEnterDashboard = async () => {
    await refreshCurrentUser().catch(() => null);
    navigate(APP_ROUTES.DASHBOARD);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Educator Applications
          </p>
          <h1 className="mt-1 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            My Teaching Applications
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track the status of your applications to tutoring academies on
            Eduvia.
          </p>
        </div>

        <Link
          to={APP_ROUTES.MARKETPLACE_SUBJECTS}
          className={buttonVariants({ variant: "outline", size: "sm", className: "gap-1.5 text-xs" })}
        >
          <Compass className="size-3.5" />
          Browse More Academies
        </Link>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground">Total Submitted</span>
          <p className="mt-1 font-heading text-2xl font-bold">{counts.total}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground">Pending Review</span>
          <p className="mt-1 font-heading text-2xl font-bold text-amber-600 dark:text-amber-400">
            {counts.pending}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground">Approved</span>
          <p className="mt-1 font-heading text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {counts.approved}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground">Declined</span>
          <p className="mt-1 font-heading text-2xl font-bold text-muted-foreground">
            {counts.rejected}
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-border pb-3">
        {STATUS_FILTERS.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted/50 text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* List */}
      {applicationsQuery.isPending ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }, (_, idx) => (
            <Skeleton key={idx} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-14 text-center">
          <div className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary mb-3">
            <FileCheck2 className="size-6" />
          </div>
          <h2 className="font-heading text-lg font-bold text-foreground">
            {applications.length === 0
              ? "No applications submitted yet"
              : "No applications match this status"}
          </h2>
          <p className="mt-1 max-w-sm text-xs sm:text-sm text-muted-foreground">
            {applications.length === 0
              ? "Explore academies accepting teachers on the marketplace and submit your profile."
              : "Select another tab above to see your other applications."}
          </p>
          {applications.length === 0 && (
            <Button
              type="button"
              size="sm"
              className="mt-4"
              onClick={() => navigate(APP_ROUTES.MARKETPLACE_SUBJECTS)}
            >
              Find Hiring Academies
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((app) => (
            <Card key={app.id} className="rounded-2xl border-border/80 bg-card">
              <CardContent className="p-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      to={academyDetailRoute(app.orgSlug || app.orgId)}
                      className="font-heading text-base font-bold text-foreground hover:text-primary transition-colors"
                    >
                      {app.orgName}
                    </Link>

                    {app.isPending() && (
                      <Badge
                        variant="secondary"
                        className="gap-1 bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25"
                      >
                        <Clock className="size-3" />
                        Pending Review
                      </Badge>
                    )}
                    {app.isApproved() && (
                      <Badge
                        variant="secondary"
                        className="gap-1 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25"
                      >
                        <CheckCircle2 className="size-3" />
                        Approved
                      </Badge>
                    )}
                    {app.isRejected() && (
                      <Badge
                        variant="secondary"
                        className="gap-1 bg-destructive/10 text-destructive border border-destructive/25"
                      >
                        <XCircle className="size-3" />
                        Declined
                      </Badge>
                    )}
                  </div>

                  {app.appliedSubjectDetails.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {app.appliedSubjectDetails.map((subj) => (
                        <Badge
                          key={subj.id}
                          variant="outline"
                          className="text-[11px] font-normal"
                        >
                          {subj.name}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {app.qualifications && (
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      <strong className="text-foreground">Qualifications:</strong>{" "}
                      {app.qualifications}
                    </p>
                  )}

                  {app.rejectionReason && (
                    <p className="rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                      <strong>Feedback:</strong> {app.rejectionReason}
                    </p>
                  )}

                  <p className="text-[11px] text-muted-foreground">
                    Applied {new Date(app.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {app.isApproved() && currentUser?.activeOrganization && (
                    <Button
                      type="button"
                      size="sm"
                      className="gap-1.5 text-xs"
                      onClick={handleEnterDashboard}
                    >
                      <LayoutDashboard className="size-3.5" />
                      Switch to Dashboard
                    </Button>
                  )}

                  <Link
                    to={academyDetailRoute(app.orgSlug || app.orgId)}
                    className={buttonVariants({ variant: "outline", size: "sm", className: "gap-1 text-xs" })}
                  >
                    View Academy
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
