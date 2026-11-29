import { apiClient } from "@/shared/api";
import type {
  CreateClassroomDto,
  ScheduleLessonDto,
  RescheduleLessonDto,
} from "@/shared/api/generated";

export const classroomApi = {
  list: (organizationId: string) =>
    apiClient
      .get<unknown>(`/organizations/${organizationId}/classrooms`)
      .then((response) => response.data),

  get: (organizationId: string, classroomId: string) =>
    apiClient
      .get<unknown>(
        `/organizations/${organizationId}/classrooms/${classroomId}`,
      )
      .then((response) => response.data),

  listStudents: (organizationId: string, classroomId: string) =>
    apiClient
      .get<unknown>(
        `/organizations/${organizationId}/classrooms/${classroomId}/students`,
      )
      .then((response) => response.data),

  listLessons: (
    organizationId: string,
    classroomId: string,
    range?: { fromDate?: string; toDate?: string },
  ) =>
    apiClient
      .get<unknown>(
        `/organizations/${organizationId}/classrooms/${classroomId}/lessons`,
        {
          params: range,
        },
      )
      .then((response) => response.data),

  listOrganizationLessons: (
    organizationId: string,
    range: { fromDate: string; toDate: string },
  ) =>
    apiClient
      .get<unknown>(`/organizations/${organizationId}/lessons`, {
        params: range,
      })
      .then((response) => response.data),

  getLesson: (organizationId: string, lessonId: string) =>
    apiClient
      .get<unknown>(`/organizations/${organizationId}/lessons/${lessonId}`)
      .then((response) => response.data),

  startLesson: (organizationId: string, lessonId: string) =>
    apiClient
      .post(`/organizations/${organizationId}/lessons/${lessonId}/start`)
      .then(() => undefined),

  completeLesson: (organizationId: string, lessonId: string) =>
    apiClient
      .post(`/organizations/${organizationId}/lessons/${lessonId}/complete`)
      .then(() => undefined),

  cancelLesson: (organizationId: string, lessonId: string, reason: string) =>
    apiClient
      .post(`/organizations/${organizationId}/lessons/${lessonId}/cancel`, {
        reason,
      })
      .then(() => undefined),

  markStudentNoShow: (organizationId: string, lessonId: string) =>
    apiClient
      .post(
        `/organizations/${organizationId}/lessons/${lessonId}/student-no-show`,
      )
      .then(() => undefined),

  markTeacherNoShow: (organizationId: string, lessonId: string) =>
    apiClient
      .post(
        `/organizations/${organizationId}/lessons/${lessonId}/teacher-no-show`,
      )
      .then(() => undefined),

  assignCoverTeacher: (
    organizationId: string,
    lessonId: string,
    coverTeacherId: string,
  ) =>
    apiClient
      .post(
        `/organizations/${organizationId}/lessons/${lessonId}/cover-teacher`,
        { coverTeacherId },
      )
      .then(() => undefined),

  listSubjects: (organizationId: string) =>
    apiClient
      .get<unknown>(`/organizations/${organizationId}/subjects`, {
        params: { activeOnly: "true" },
      })
      .then((response) => response.data),

  create: (organizationId: string, input: CreateClassroomDto) =>
    apiClient
      .post(`/organizations/${organizationId}/classrooms`, input)
      .then(() => undefined),

  pause: (organizationId: string, classroomId: string) =>
    apiClient
      .post(`/organizations/${organizationId}/classrooms/${classroomId}/pause`)
      .then(() => undefined),

  close: (organizationId: string, classroomId: string) =>
    apiClient
      .post(`/organizations/${organizationId}/classrooms/${classroomId}/close`)
      .then(() => undefined),

  delete: (organizationId: string, classroomId: string) =>
    apiClient
      .delete(`/organizations/${organizationId}/classrooms/${classroomId}`)
      .then(() => undefined),

  scheduleLesson: (
    organizationId: string,
    classroomId: string,
    input: ScheduleLessonDto,
  ) =>
    apiClient
      .post(
        `/organizations/${organizationId}/classrooms/${classroomId}/schedule-lesson`,
        input,
      )
      .then(() => undefined),

  rescheduleLesson: (
    organizationId: string,
    lessonId: string,
    input: RescheduleLessonDto,
  ) =>
    apiClient
      .patch(
        `/organizations/${organizationId}/lessons/${lessonId}/reschedule`,
        input,
      )
      .then(() => undefined),

  listLearnerCandidates: (organizationId: string, classroomId: string) =>
    apiClient
      .get<unknown>(
        `/organizations/${organizationId}/classrooms/${classroomId}/learner-candidates`,
      )
      .then((response) => response.data),

  addLearner: (
    organizationId: string,
    classroomId: string,
    studentId: string,
  ) =>
    apiClient
      .post(
        `/organizations/${organizationId}/classrooms/${classroomId}/students`,
        { studentId },
      )
      .then(() => undefined),
};
