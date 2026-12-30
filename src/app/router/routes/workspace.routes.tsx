import { Navigate, type RouteObject } from "react-router-dom";
import { AuthGuard, CommandCenterGuard, RoleGuard } from "@/app/guard";
import { RoleLayout } from "@/app/shell";
import { FeatureRouteGuard } from "@/shared/composites/rbac";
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
import { QuestionDetailPage, QuestionsPage } from "@/features/question";
import { MessagesPage } from "@/features/messages";
import {
  AnalyticsPage,
  ApplicationsPage,
  OrganizationMarketplaceSettingsPage,
  OrganizationStudentsPage,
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
            <FeatureRouteGuard feature="ai.commandCenter">
              <CommandCenterPage />
            </FeatureRouteGuard>
          </CommandCenterGuard>
        ),
      },
      {
        path: `${APP_ROUTES.COMMAND_CENTER}/:conversationId`,
        element: (
          <CommandCenterGuard>
            <FeatureRouteGuard feature="ai.commandCenter">
              <CommandCenterPage />
            </FeatureRouteGuard>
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
      {
        path: APP_ROUTES.CLASSROOMS,
        element: (
          <FeatureRouteGuard feature="teaching.classrooms">
            <ClassroomsPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: `${APP_ROUTES.CLASSROOMS}/:classroomId`,
        element: (
          <FeatureRouteGuard feature="teaching.classrooms">
            <ClassroomDetailPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: `${APP_ROUTES.LESSONS}/:lessonId`,
        element: (
          <FeatureRouteGuard feature="teaching.lessons">
            <LessonDetailPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: `${APP_ROUTES.LESSONS}/:lessonId/board`,
        element: (
          <FeatureRouteGuard feature="teaching.lessons">
            <LessonBoardPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: APP_ROUTES.CALENDAR,
        element: (
          <FeatureRouteGuard feature="teaching.lessons">
            <CalendarPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: APP_ROUTES.CURRICULUM,
        element: (
          <FeatureRouteGuard feature="teaching.curriculum">
            <CurriculumPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: `${APP_ROUTES.CURRICULUM}/:curriculumId`,
        element: (
          <FeatureRouteGuard feature="teaching.curriculum">
            <CurriculumDetailPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: APP_ROUTES.SUBJECTS,
        element: (
          <FeatureRouteGuard feature="org.subjects">
            <SubjectsPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: APP_ROUTES.MEMBERS,
        element: (
          <FeatureRouteGuard feature="org.members">
            <TeamMembersPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: APP_ROUTES.PARENTS,
        element: (
          <FeatureRouteGuard feature="org.parents">
            <OrganizationParentsPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: APP_ROUTES.STUDENTS,
        element: (
          <FeatureRouteGuard feature="learners.progress">
            <OrganizationStudentsPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: APP_ROUTES.ROLES,
        element: (
          <FeatureRouteGuard feature="org.roles">
            <RolesPermissionsPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: APP_ROUTES.APPLICATIONS,
        element: (
          <FeatureRouteGuard feature="org.applications">
            <ApplicationsPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: APP_ROUTES.ORGANIZATION_MARKETPLACE_SETTINGS,
        element: (
          <FeatureRouteGuard feature="org.profileMarketplace">
            <OrganizationMarketplaceSettingsPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: APP_ROUTES.ANALYTICS,
        element: (
          <FeatureRouteGuard feature="org.analytics">
            <AnalyticsPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: APP_ROUTES.STUDENT_PROGRESS,
        element: (
          <FeatureRouteGuard feature="learners.progress">
            <StudentProgressHubPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: `${APP_ROUTES.STUDENT_PROGRESS}/:studentId`,
        element: (
          <FeatureRouteGuard feature="learners.progress">
            <StudentProgressProfilePage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: APP_ROUTES.LESSON_REPORTS,
        element: (
          <FeatureRouteGuard feature="teaching.reports">
            <LessonReportsHubPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: `${APP_ROUTES.LESSON_REPORTS}/:reportId`,
        element: (
          <FeatureRouteGuard feature="teaching.reports">
            <LessonReportDetailPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: APP_ROUTES.QUESTIONS,
        element: (
          <FeatureRouteGuard feature="teaching.questions">
            <QuestionsPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: `${APP_ROUTES.QUESTIONS}/:questionId`,
        element: (
          <FeatureRouteGuard feature="teaching.questions">
            <QuestionDetailPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: APP_ROUTES.MESSAGES,
        element: (
          <FeatureRouteGuard feature="communication.messages">
            <MessagesPage />
          </FeatureRouteGuard>
        ),
      },
      {
        path: `${APP_ROUTES.MESSAGES}/:conversationId`,
        element: (
          <FeatureRouteGuard feature="communication.messages">
            <MessagesPage />
          </FeatureRouteGuard>
        ),
      },
      { path: APP_ROUTES.NOTIFICATIONS, element: <NotificationsPage /> },
      { path: APP_ROUTES.CHILDREN, element: <MyChildrenPage /> },
      { path: APP_ROUTES.CHILDREN_PROGRESS, element: <ChildrenProgressPage /> },
      { path: APP_ROUTES.BILLING, element: <ParentBillingPage /> },
      { path: "*", element: <PlaceholderPage /> },
    ],
  },
];
