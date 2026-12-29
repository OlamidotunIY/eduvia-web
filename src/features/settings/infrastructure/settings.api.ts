import { apiClient } from '@/shared/api';
import type {
  SetTeacherAvailabilityDto,
  UpdatePolicyDto,
} from '@/shared/api/generated';

export interface OrganizationSettingsResponseDto {
  defaultLessonDurationMins?: number;
  lessonBufferMins?: number;
  aiLessonNoteDrafting?: boolean;
  autoRecordLiveLessons?: boolean;
  instantStudentBooking?: boolean;
  catalog?: {
    lessonDurations?: CatalogOption[];
    bufferTimes?: CatalogOption[];
  };
}

export interface UpdateOrganizationSettingsDto {
  defaultLessonDurationMins?: number;
  lessonBufferMins?: number;
  aiLessonNoteDrafting?: boolean;
  autoRecordLiveLessons?: boolean;
  instantStudentBooking?: boolean;
}

export interface OrganizationPolicyResponseDto {
  minimumBookingNoticeHours?: number;
  cancellationWindowHours?: number;
  noShowWaitMinutes?: number;
  autoRescheduleOnNoShow?: boolean;
  lessonPlanRequired?: boolean;
  reportRequiredWithinHours?: number;
}

export interface CatalogOption {
  value: string;
  label: string;
}

export interface UserSettingsPayload {
  userId: string;
  timezone: string;
  twoFactorEnabled: boolean;
  phoneNumber: string | null;
  locale: string;
  appearance: {
    theme?: 'light' | 'dark' | 'system';
    compactMode?: boolean;
    reducedMotion?: boolean;
  };
  notifications: {
    email?: boolean;
    push?: boolean;
    sms?: boolean;
    lessonReminders?: boolean;
    messageAlerts?: boolean;
    weeklyDigest?: boolean;
  };
  learningBoard: {
    defaultSurface?: 'whiteboard' | 'blackboard' | 'notebook';
    showGrid?: boolean;
    penWidth?: number;
    smartInk?: boolean;
  };
  audioVideo: {
    camera?: string;
    microphone?: string;
    speakers?: string;
    noiseSuppression?: boolean;
    echoCancellation?: boolean;
    autoGain?: boolean;
  };
  teaching: {
    defaultDuration?: string;
    bufferTime?: string;
    instantBooking?: boolean;
    aiReportDrafts?: boolean;
    payoutSchedule?: string;
    bankAccount?: string | null;
    bookingPolicy?: {
      maxLessonsPerDay?: number;
      maxAdvanceBookingDays?: number;
      personalBufferMins?: number;
      requireManualConfirmation?: boolean;
      bookingInstructions?: string;
    };
  };
  family: {
    requireApproval?: boolean;
    primaryCurriculum?: string;
    recordSessions?: boolean;
    simplifiedLogin?: boolean;
    digestDay?: string;
  };
  paymentMethods: {
    autopayEnabled?: boolean;
    defaultCurrency?: string;
    savedMethods?: Array<{
      id: string;
      brand: string;
      last4: string;
      expiryMonth: string;
      expiryYear: string;
      isDefault: boolean;
      cardholderName: string;
    }>;
  };
  catalog?: {
    timezones: CatalogOption[];
    languages: CatalogOption[];
    currencies: CatalogOption[];
    autoSaveIntervals: CatalogOption[];
    smoothingLevels: CatalogOption[];
    lessonDurations: CatalogOption[];
    bufferTimes: CatalogOption[];
    payoutSchedules: CatalogOption[];
    curriculums: CatalogOption[];
    digestDays: CatalogOption[];
    aiTones: CatalogOption[];
  };
}

export interface AuthSessionSummary {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export interface TeacherAccomplishmentItem {
  title: string;
  issuer?: string | null;
  year?: string | null;
}

export interface TeacherCareerStats {
  completedLessonsCount: number;
  teachingHours: number;
  studentsTaughtCount: number;
  academiesCount: number;
  reportsSubmittedCount: number;
  averageRating: number | null;
}

export interface TeacherAffiliatedAcademy {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  country: string;
  role: string;
}

export interface TeacherPortfolioPayload {
  userId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  avatarUrl: string | null;
  headline: string | null;
  bio: string | null;
  qualification: string;
  yearOfExperience: number;
  subjects: string[];
  accomplishments: TeacherAccomplishmentItem[];
  careerStats: TeacherCareerStats;
  affiliations: TeacherAffiliatedAcademy[];
  memberSince: string;
}

export interface UpdateTeacherPortfolioInput {
  headline?: string | null;
  bio?: string | null;
  qualification?: string;
  yearOfExperience?: number;
  subjects?: string[];
  accomplishments?: TeacherAccomplishmentItem[];
}

export const settingsApi = {
  getSettings: () =>
    apiClient.get<UserSettingsPayload>('/users/me/settings').then((r) => r.data),

  updateSettings: (body: Record<string, unknown>) =>
    apiClient.patch<UserSettingsPayload>('/users/me/settings', body).then((r) => r.data),

  updateProfile: (body: { firstName?: string; lastName?: string; email?: string }) =>
    apiClient.patch('/users/me', body).then((r) => r.data),

  getTeacherProfile: () =>
    apiClient
      .get<TeacherPortfolioPayload>('/users/me/teacher-profile')
      .then((r) => r.data),

  updateTeacherProfile: (body: UpdateTeacherPortfolioInput) =>
    apiClient
      .patch<TeacherPortfolioPayload>('/users/me/teacher-profile', body)
      .then((r) => r.data),

  listSessions: () =>
    apiClient.get<AuthSessionSummary[]>('/auth/sessions').then((r) => r.data),

  revokeSession: (sessionId: string) =>
    apiClient.delete(`/auth/sessions/${sessionId}`).then((r) => r.data),

  getOrgSettings: (orgId: string) =>
    apiClient
      .get<OrganizationSettingsResponseDto>(`/organizations/${orgId}/settings`)
      .then((r) => r.data),

  updateOrgSettings: (orgId: string, body: UpdateOrganizationSettingsDto) =>
    apiClient
      .patch<OrganizationSettingsResponseDto>(
        `/organizations/${orgId}/settings`,
        body,
      )
      .then((r) => r.data),

  getOrgPolicy: (orgId: string) =>
    apiClient
      .get<OrganizationPolicyResponseDto>(`/organizations/${orgId}/policy`)
      .then((r) => r.data),

  updateOrgPolicy: (orgId: string, body: UpdatePolicyDto) =>
    apiClient
      .patch<OrganizationPolicyResponseDto>(
        `/organizations/${orgId}/policy`,
        body,
      )
      .then((r) => r.data),

  getTeacherAvailability: (orgId: string, teacherId: string) =>
    apiClient
      .get<{
        slots?: Array<{
          dayOfWeek: number;
          startTime: string;
          endTime: string;
        }>;
      }>(`/teachers/${teacherId}/availability`, {
        headers: { 'x-organization-id': orgId },
      })
      .then((r) => r.data),

  setTeacherAvailability: (
    orgId: string,
    teacherId: string,
    body: SetTeacherAvailabilityDto,
  ) =>
    apiClient
      .put(`/teachers/${teacherId}/availability`, body, {
        headers: { 'x-organization-id': orgId },
      })
      .then((r) => r.data),
};
