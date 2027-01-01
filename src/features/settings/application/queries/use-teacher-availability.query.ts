import { useQuery } from "@tanstack/react-query";
import { settingsApi } from "../../infrastructure/settings.api";

export function useTeacherAvailabilityQuery(
  orgId?: string,
  teacherId?: string,
  enabled = true,
) {
  return useQuery({
    queryKey: ["teacher-availability", orgId, teacherId],
    queryFn: async () => {
      try {
        return await settingsApi.getTeacherAvailability(orgId!, teacherId!);
      } catch (err) {
        const status = (err as { response?: { status?: number } })?.response
          ?.status;
        if (status === 404) {
          return { slots: [] };
        }
        throw err;
      }
    },
    enabled: Boolean(orgId && teacherId) && enabled,
    staleTime: 1000 * 60 * 5,
  });
}
