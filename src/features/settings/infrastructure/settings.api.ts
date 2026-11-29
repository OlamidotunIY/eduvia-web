import { apiClient } from '@/shared/api';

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
    bankAccount?: string;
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

export const settingsApi = {
  getSettings: () =>
    apiClient.get<UserSettingsPayload>('/users/me/settings').then((r) => r.data),

  updateSettings: (body: Record<string, unknown>) =>
    apiClient.patch<UserSettingsPayload>('/users/me/settings', body).then((r) => r.data),

  updateProfile: (body: { firstName?: string; lastName?: string; email?: string }) =>
    apiClient.patch('/users/me', body).then((r) => r.data),

  listSessions: () =>
    apiClient.get<AuthSessionSummary[]>('/auth/sessions').then((r) => r.data),

  revokeSession: (sessionId: string) =>
    apiClient.delete(`/auth/sessions/${sessionId}`).then((r) => r.data),
};
