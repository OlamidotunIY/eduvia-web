import { Navigate, type RouteObject } from "react-router-dom";
import { AuthGuard, CommandCenterGuard, RoleGuard } from "@/app/guard";
import { RoleLayout } from "@/app/shell";
import { CommandCenterPage } from "@/features/command-center";
import { PlaceholderPage } from "@/features/dashboard";
import {
  CalendarPage,
  ClassroomDetailPage,
  ClassroomsPage,
  LessonBoardPage,
  LessonDetailPage,
} from "@/features/classroom";
import {
  CurriculumDetailPage,
  CurriculumPage,
} from "@/features/curriculum";
import { SubjectsPage } from "@/features/subject";
import { AssessmentsPage } from "@/features/assessment";
import { QuestionDetailPage, QuestionsPage } from "@/features/question";
import { MessagesPage } from "@/features/messages";
import {
  AnalyticsPage,
  ApplicationsPage,
  OrganizationMarketplaceSettingsPage,
  RolesPermissionsPage,
  TeamMembersPage,
} from "@/features/organization";
import {
  StudentProgressHubPage,
  StudentProgressProfilePage,
} from "@/features/student-progress";
import {
  LessonReportsHubPage,
  LessonReportDetailPage,
} from "@/features/lesson-reports";
import {
  ChildrenProgressPage,
  MyChildrenPage,
  ParentBillingPage,
} from "@/features/parent-workspace";
import { OrganizationParentsPage } from "@/features/parent-invitations";
import { NotificationsPage } from "@/features/notifications";
import { APP_ROUTES } from "@/shared/constant/routes.constants";

export const workspaceRoutes: RouteObject[] = [
  {
    element: (
      <AuthGuard>
        <RoleGuard>
          <RoleLayout />
        </RoleGuard>
      </AuthGuard>
    ),
    children: [
      {
        path: APP_ROUTES.COMMAND_CENTER,
        element: (
          <CommandCenterGuard>
            <CommandCenterPage />
          </CommandCenterGuard>
        ),
      },
      {
        path: `${APP_ROUTES.COMMAND_CENTER}/:conversationId`,
        element: (
          <CommandCenterGuard>
            <CommandCenterPage />
          </CommandCenterGuard>
        ),
      },
      {
        path: "/dashboard",
        element: (
          <CommandCenterGuard>
            <Navigate to={APP_ROUTES.COMMAND_CENTER} replace />
          </CommandCenterGuard>
        ),
      },
      { path: APP_ROUTES.CLASSROOMS, element: <ClassroomsPage /> },
      {
        path: `${APP_ROUTES.CLASSROOMS}/:classroomId`,
        element: <ClassroomDetailPage />,
      },
      {
        path: `${APP_ROUTES.LESSONS}/:lessonId`,
        element: <LessonDetailPage />,
      },
      {
        path: `${APP_ROUTES.LESSONS}/:lessonId/board`,
        element: <LessonBoardPage />,
      },
      { path: APP_ROUTES.CALENDAR, element: <CalendarPage /> },
      { path: APP_ROUTES.CURRICULUM, element: <CurriculumPage /> },
      {
        path: `${APP_ROUTES.CURRICULUM}/:curriculumId`,
        element: <CurriculumDetailPage />,
      },
      { path: APP_ROUTES.SUBJECTS, element: <SubjectsPage /> },
      { path: APP_ROUTES.MEMBERS, element: <TeamMembersPage /> },
      { path: APP_ROUTES.PARENTS, element: <OrganizationParentsPage /> },
      { path: APP_ROUTES.ROLES, element: <RolesPermissionsPage /> },
      { path: APP_ROUTES.APPLICATIONS, element: <ApplicationsPage /> },
      {
        path: APP_ROUTES.ORGANIZATION_MARKETPLACE_SETTINGS,
        element: <OrganizationMarketplaceSettingsPage />,
      },
      { path: APP_ROUTES.ANALYTICS, element: <AnalyticsPage /> },
      { path: APP_ROUTES.STUDENT_PROGRESS, element: <StudentProgressHubPage /> },
      {
        path: `${APP_ROUTES.STUDENT_PROGRESS}/:studentId`,
        element: <StudentProgressProfilePage />,
      },
      { path: APP_ROUTES.LESSON_REPORTS, element: <LessonReportsHubPage /> },
      {
        path: `${APP_ROUTES.LESSON_REPORTS}/:reportId`,
        element: <LessonReportDetailPage />,
      },
      { path: APP_ROUTES.ASSESSMENTS, element: <AssessmentsPage /> },
      { path: APP_ROUTES.QUESTIONS, element: <QuestionsPage /> },
      {
        path: `${APP_ROUTES.QUESTIONS}/:questionId`,
        element: <QuestionDetailPage />,
      },
      { path: APP_ROUTES.MESSAGES, element: <MessagesPage /> },
      { path: `${APP_ROUTES.MESSAGES}/:conversationId`, element: <MessagesPage /> },
      { path: APP_ROUTES.NOTIFICATIONS, element: <NotificationsPage /> },
      { path: APP_ROUTES.CHILDREN, element: <MyChildrenPage /> },
      { path: APP_ROUTES.CHILDREN_PROGRESS, element: <ChildrenProgressPage /> },
      { path: APP_ROUTES.BILLING, element: <ParentBillingPage /> },
      { path: "*", element: <PlaceholderPage /> },
    ],
  },
];
