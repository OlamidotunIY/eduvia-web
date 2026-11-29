import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { settingsApi, type UserSettingsPayload } from '../infrastructure/settings.api';

export const USER_SETTINGS_QUERY_KEY = ['user', 'me', 'settings'] as const;
export const AUTH_SESSIONS_QUERY_KEY = ['auth', 'sessions'] as const;

export function useUserSettingsQuery(enabled = true) {
  return useQuery({
    queryKey: USER_SETTINGS_QUERY_KEY,
    queryFn: () => settingsApi.getSettings(),
    enabled,
  });
}

export function useUpdateUserSettingsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => settingsApi.updateSettings(body),
    onSuccess: (updated: UserSettingsPayload) => {
      queryClient.setQueryData(USER_SETTINGS_QUERY_KEY, updated);
    },
  });
}

export function useAuthSessionsQuery(enabled = true) {
  return useQuery({
    queryKey: AUTH_SESSIONS_QUERY_KEY,
    queryFn: () => settingsApi.listSessions(),
    enabled,
  });
}

export function useRevokeSessionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: string) => settingsApi.revokeSession(sessionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: AUTH_SESSIONS_QUERY_KEY });
    },
  });
}
