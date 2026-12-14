import { apiClient } from '@/shared/api';
import type {
  LoginDto,
  RegisterEmailDto,
  VerifyOtpDto,
  RefreshTokenDto,
  RequestPasswordResetDto,
  ChangePasswordDto,
} from '@/shared/api/generated';

export const authApi = {
  login: (body: LoginDto) =>
    apiClient.post<unknown>('/auth/login', body).then((response) => response.data),

  startEmailRegistration: (body: RegisterEmailDto) =>
    apiClient.post<unknown>('/auth/register/email', body).then((response) => response.data),

  getRegistrationStatus: (registrationRequestId: string, registrationContinuation: string) =>
    apiClient
      .get<unknown>(`/auth/registrations/${registrationRequestId}`, {
        params: { continuation: registrationContinuation },
      })
      .then((response) => response.data),

  verifyEmail: (body: VerifyOtpDto) =>
    apiClient.post<unknown>('/auth/verify-otp', body).then((response) => response.data),

  resendVerification: (email: string) =>
    apiClient.post('/auth/resend-otp', { email }).then(() => undefined),

  requestPasswordReset: (body: RequestPasswordResetDto) =>
    apiClient.post('/auth/request-password-reset', body).then(() => undefined),

  changePassword: (body: ChangePasswordDto) =>
    apiClient.post('/auth/change-password', body).then(() => undefined),

  exchangeGoogle: (code: string) =>
    apiClient.post<unknown>('/auth/google/exchange', { code }).then((response) => response.data),

  getGoogleConfig: () =>
    apiClient
      .get<{ clientId: string | null }>('/auth/google/config')
      .then((response) => response.data),

  authenticateGoogleNative: (idToken: string, intent: 'login' | 'signup' = 'login') =>
    apiClient
      .post<unknown>('/auth/google/native', { idToken, intent })
      .then((response) => response.data),

  refresh: (body: RefreshTokenDto) =>
    apiClient.post<unknown>('/auth/refresh', body).then((response) => response.data),

  logout: () => apiClient.post('/logout').then(() => undefined),

  getMe: () => apiClient.get<unknown>('/me').then((response) => response.data),
};
