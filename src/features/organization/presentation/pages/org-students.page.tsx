/**
 * Purpose: Admin/Coordinator Students directory page listing all students affiliated with the active organization.
 * Responsibilities: Fetches GET /organizations/:organizationId/students, supports Table and rectangular Card views, search filtering, and links to each student's mastery graph.
 * Non-responsibilities: Does not mutate enrollments or create student accounts directly.
 * Collaborators: apiClient, DataTable, sessionStore, studentProgressRoute.
 */
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import {
  GraduationCap,
  LayoutGrid,
  LineChart,
  School,
  Table2,
  Users,
} from "lucide-react";
import { apiClient } from "@/shared/api";
import {
  DataTable,
  type DataTableFeatures,
} from "@/shared/composites/data-table";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { sessionStore } from "@/shared/store";
import { studentProgressRoute } from "@/shared/constant/routes.constants";

interface OrgStudentDirectoryItem {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  image: string | null;
  status: string;
  gradeLevel: string | null;
  countryCode: string | null;
  parentName: string | null;
  parentEmail: string | null;
  classroomCount: number;
  createdAt: string;
}

const columnHelper =
  createColumnHelper<DataTableFeatures, OrgStudentDirectoryItem>();

const columnLabels = {
  student: "Student",
  gradeLevel: "Grade / Region",
  parent: "Parent",
  classrooms: "Classrooms",
  status: "Status",
  actions: "Actions",
};

export function OrganizationStudentsPage() {
  const navigate = useNavigate();
  const orgId = sessionStore((s) => s.currentUser?.activeOrganization?.id);
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [cardSearch, setCardSearch] = useState("");

  const studentsQuery = useQuery({
    queryKey: ["org-students", orgId],
    enabled: Boolean(orgId),
    queryFn: async () => {
      const res = await apiClient.get<OrgStudentDirectoryItem[]>(
        `/organizations/${orgId}/students`,
      );
      return Array.isArray(res.data) ? res.data : [];
    },
  });

  const students = studentsQuery.data ?? [];
  const enrolledInClasses = students.filter((s) => s.classroomCount > 0).length;
  const linkedToParents = students.filter((s) => Boolean(s.parentEmail)).length;

  const filteredCards = useMemo(() => {
    const q = cardSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) => {
      const fullName = `${s.firstName} ${s.lastName}`.toLowerCase();
      return (
        fullName.includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.parentName?.toLowerCase().includes(q) ?? false) ||
        (s.parentEmail?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [students, cardSearch]);

  const columns = useMemo(
    () => [
      columnHelper.accessor("firstName", {
        id: "student",
        header: "Student",
        cell: (info) => {
          const row = info.row.original;
          const initials = `${row.firstName?.[0] ?? ""}${
            row.lastName?.[0] ?? ""
          }`.toUpperCase();
          return (
            <div className="flex items-center gap-3">
              <Avatar className="size-9 rounded-full border border-primary/20 shrink-0">
                {row.image ? <AvatarImage src={row.image} alt={row.firstName} /> : null}
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                  {initials || "S"}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-semibold text-foreground truncate">
                  {`${row.firstName} ${row.lastName}`.trim() || row.email}
                </span>
                <span className="text-xs text-muted-foreground truncate">
                  {row.email}
                </span>
              </div>
            </div>
          );
        },
      }),
      columnHelper.accessor("gradeLevel", {
        id: "gradeLevel",
        header: "Grade / Region",
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              {row.gradeLevel ? (
                <Badge variant="secondary" className="text-xs font-medium">
                  {row.gradeLevel}
                </Badge>
              ) : (
                <span className="text-xs text-muted-foreground">—</span>
              )}
              {row.countryCode ? (
                <Badge variant="outline" className="text-xs font-medium">
                  {row.countryCode}
                </Badge>
              ) : null}
            </div>
          );
        },
      }),
      columnHelper.display({
        id: "parent",
        header: "Parent",
        cell: (info) => {
          const row = info.row.original;
          if (!row.parentName && !row.parentEmail) {
            return <span className="text-xs text-muted-foreground">—</span>;
          }
          return (
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-medium text-foreground truncate">
                {row.parentName ?? "Linked parent"}
              </span>
              {row.parentEmail ? (
                <span className="text-[11px] text-muted-foreground truncate">
                  {row.parentEmail}
                </span>
              ) : null}
            </div>
          );
        },
      }),
      columnHelper.accessor("classroomCount", {
        id: "classrooms",
        header: "Classrooms",
        cell: (info) => (
          <span className="text-xs font-semibold text-foreground">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor("status", {
        id: "status",
        header: "Status",
        cell: (info) => {
          const status = info.getValue();
          return (
            <Badge
              variant={status === "active" ? "default" : "secondary"}
              className="capitalize text-xs"
            >
              {status}
            </Badge>
          );
        },
      }),
      columnHelper.display({
        id: "actions",
        header: "Actions",
        cell: (info) => {
          const row = info.row.original;
          return (
            <div
              className="flex items-center gap-1.5"
              onClick={(e) => e.stopPropagation()}
            >
              <Button
                variant="outline"
                size="xs"
                className="h-8 gap-1 text-xs font-medium"
                onClick={() => navigate(studentProgressRoute(row.id))}
              >
                <LineChart className="size-3.5" />
                <span>Progress</span>
              </Button>
            </div>
          );
        },
      }),
    ],
    [navigate],
  );

  return (
    <section className="flex min-h-0 w-full flex-1 flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            Organization Directory
          </p>
          <h1 className="mt-1 font-heading text-3xl md:text-4xl font-bold tracking-tight text-foreground">
            Students
          </h1>
          <p className="mt-1.5 max-w-2xl text-xs md:text-sm text-muted-foreground">
            View every learner linked to your organization through parent
            invitations, subscriptions, or active classroom enrollments.
          </p>
        </div>

        <div className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-1">
          <Button
            type="button"
            variant={viewMode === "table" ? "default" : "ghost"}
            size="sm"
            className="h-8 gap-1.5 px-3 text-xs"
            onClick={() => setViewMode("table")}
          >
            <Table2 className="size-3.5" />
            <span>Table</span>
          </Button>
          <Button
            type="button"
            variant={viewMode === "cards" ? "default" : "ghost"}
            size="sm"
            className="h-8 gap-1.5 px-3 text-xs"
            onClick={() => setViewMode("cards")}
          >
            <LayoutGrid className="size-3.5" />
            <span>Cards</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="min-w-0 rounded-xl border border-border bg-gradient-to-b from-card to-muted/20 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Total Students
            </span>
            <GraduationCap className="size-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground font-heading">
            {students.length}
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-border bg-gradient-to-b from-card to-muted/20 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              In Active Classrooms
            </span>
            <School className="size-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground font-heading">
            {enrolledInClasses}
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-border bg-gradient-to-b from-card to-muted/20 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Linked to Parents
            </span>
            <Users className="size-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground font-heading">
            {linkedToParents}
          </p>
        </div>
      </div>

      {viewMode === "table" ? (
        <DataTable
          columns={columns}
          data={students}
          isLoading={studentsQuery.isLoading}
          columnLabels={columnLabels}
          searchKey="student"
          searchPlaceholder="Search students by name..."
          onRowClick={(row) => navigate(studentProgressRoute(row.id))}
          emptyHeading="No students yet"
          emptyDescription="Once parents accept invitations or learners enroll, they will appear here automatically."
          emptyIcon={GraduationCap}
        />
      ) : (
        <div className="flex flex-col gap-4">
          <Input
            value={cardSearch}
            onChange={(e) => setCardSearch(e.target.value)}
            placeholder="Search students by name, email, or parent..."
            className="max-w-sm"
          />
          {studentsQuery.isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-44 animate-pulse rounded-xl border border-border bg-muted/30"
                />
              ))}
            </div>
          ) : filteredCards.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card py-16 text-center">
              <GraduationCap className="size-8 text-muted-foreground" />
              <p className="mt-3 text-sm font-semibold text-foreground">
                No matching students
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Try adjusting your search or invite a parent from the Parents page.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCards.map((student) => {
                const initials = `${student.firstName?.[0] ?? ""}${
                  student.lastName?.[0] ?? ""
                }`.toUpperCase();
                return (
                  <div
                    key={student.id}
                    onClick={() => navigate(studentProgressRoute(student.id))}
                    className="flex cursor-pointer flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-xs transition-colors hover:border-primary/40"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar className="size-10 rounded-full border border-primary/20 shrink-0">
                          {student.image ? (
                            <AvatarImage src={student.image} alt={student.firstName} />
                          ) : null}
                          <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                            {initials || "S"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">
                            {`${student.firstName} ${student.lastName}`.trim() ||
                              student.email}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {student.email}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant={student.status === "active" ? "default" : "secondary"}
                        className="capitalize text-[11px] shrink-0"
                      >
                        {student.status}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      {student.gradeLevel ? (
                        <Badge variant="secondary" className="text-xs">
                          {student.gradeLevel}
                        </Badge>
                      ) : null}
                      {student.countryCode ? (
                        <Badge variant="outline" className="text-xs">
                          {student.countryCode}
                        </Badge>
                      ) : null}
                      <span className="ml-auto font-medium text-foreground">
                        {student.classroomCount}{" "}
                        {student.classroomCount === 1 ? "classroom" : "classrooms"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-t border-border pt-3">
                      <span className="text-xs text-muted-foreground truncate">
                        {student.parentName
                          ? `Parent: ${student.parentName}`
                          : "No parent linked"}
                      </span>
                      <Button
                        variant="outline"
                        size="xs"
                        className="h-7 gap-1 text-xs shrink-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(studentProgressRoute(student.id));
                        }}
                      >
                        <LineChart className="size-3" />
                        <span>Progress</span>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
