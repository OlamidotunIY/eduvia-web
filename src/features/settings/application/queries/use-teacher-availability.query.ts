import { useQuery } from "@tanstack/react-query";
import { settingsApi } from "../../infrastructure/settings.api";

export function useTeacherAvailabilityQuery(
  orgId?: string,
  teacherId?: string,
  enabled = true,
) {
  return useQuery({
    queryKey: ["teacher-availability", orgId, teacherId],
    queryFn: () => settingsApi.getTeacherAvailability(orgId!, teacherId!),
    enabled: Boolean(orgId && teacherId) && enabled,
    staleTime: 1000 * 60 * 5,
  });
}
