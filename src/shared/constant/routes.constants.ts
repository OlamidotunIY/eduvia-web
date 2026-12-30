export const APP_ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  SIGNUP: "/signup",
  FORGOT_PASSWORD: "/forgot-password",
  ACADEMY_DETAIL: "/academies",
  TEACHER_PROFILE: "/teachers",
  MARKETPLACE_SUBJECTS: "/subjects",
  MY_APPLICATIONS: "/my-applications",

  AUTH_CALLBACK: "/auth/callback",
  CALLBACK: "/callback",
  TWO_FACTOR_AUTH: "/auth/2fa",
  VERIFY_EMAIL: "/auth/verify-email",
  SETUP_PASSWORD: "/auth/setup-password",
  ONBOARDING: "/onboarding",
  ONBOARDING_ORGANIZATION: "/onboarding/organization",
  ONBOARDING_CREATE_ORGANIZATION: "/onboarding/organization/create",
  ONBOARDING_MARKETPLACE: "/onboarding/marketplace",

  COMMAND_CENTER: "/command-center",
  DASHBOARD: "/command-center",
  CLASSROOMS: "/classrooms",
  LESSONS: "/lessons",
  CALENDAR: "/calendar",
  CURRICULUM: "/curriculum",
  SUBJECTS: "/organization/subjects",
  MEMBERS: "/organization/members",
  PARENTS: "/organization/parents",
  STUDENTS: "/organization/students",
  ROLES: "/organization/roles",
  APPLICATIONS: "/organization/applications",
  ANALYTICS: "/organization/analytics",
  ORGANIZATION_MARKETPLACE_SETTINGS: "/organization/marketplace-settings",
  STUDENT_PROGRESS: "/student-progress",
  LESSON_REPORTS: "/lesson-reports",
  QUESTIONS: "/questions",
  MESSAGES: "/messages",
  NOTIFICATIONS: "/notifications",
  CHILDREN: "/children",
  CHILDREN_PROGRESS: "/children/progress",
  BILLING: "/billing",
  PARENT_INVITE: "/invite/parent/:token",
  ORGANIZATION_INVITE: "/invite/organization/:token",
} as const;

export function academyDetailRoute(slugOrId: string): string {
  return `${APP_ROUTES.ACADEMY_DETAIL}/${encodeURIComponent(slugOrId)}`;
}

export function teacherProfileRoute(userId: string): string {
  return `${APP_ROUTES.TEACHER_PROFILE}/${encodeURIComponent(userId)}`;
}

export function subjectBrowseRoute(
  categorySlug?: string,
  subjectSlug?: string,
): string {
  if (categorySlug && subjectSlug) {
    return `${APP_ROUTES.MARKETPLACE_SUBJECTS}/${encodeURIComponent(categorySlug)}/${encodeURIComponent(subjectSlug)}`;
  }
  if (categorySlug) {
    return `${APP_ROUTES.MARKETPLACE_SUBJECTS}/${encodeURIComponent(categorySlug)}`;
  }
  return APP_ROUTES.MARKETPLACE_SUBJECTS;
}

export function classroomRoute(classroomId: string): string {
  return `${APP_ROUTES.CLASSROOMS}/${classroomId}`;
}

export function lessonRoute(lessonId: string): string {
  return `${APP_ROUTES.LESSONS}/${lessonId}`;
}

export function lessonBoardRoute(lessonId: string): string {
  return `${APP_ROUTES.LESSONS}/${lessonId}/board`;
}

export function curriculumDetailRoute(curriculumId: string): string {
  return `${APP_ROUTES.CURRICULUM}/${curriculumId}`;
}

export function questionRoute(questionId: string): string {
  return `${APP_ROUTES.QUESTIONS}/${questionId}`;
}

export function studentProgressRoute(studentId: string): string {
  return `${APP_ROUTES.STUDENT_PROGRESS}/${studentId}`;
}

export function lessonReportRoute(reportId: string): string {
  return `${APP_ROUTES.LESSON_REPORTS}/${reportId}`;
}

export function parentInviteRoute(token: string): string {
  return `/invite/parent/${encodeURIComponent(token)}`;
}

export function organizationInviteRoute(token: string): string {
  return `/invite/organization/${encodeURIComponent(token)}`;
}

export const ADMIN_ROUTES = {
  LOGIN: "/admin/login",
  DASHBOARD: "/admin/dashboard",
  SETTINGS: "/admin/settings",
} as const;
