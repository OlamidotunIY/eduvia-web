import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { SetTeacherAvailabilityDto } from "@/shared/api/generated";
import { settingsApi } from "../../infrastructure/settings.api";

export function useSetTeacherAvailabilityMutation(
  orgId?: string,
  teacherId?: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SetTeacherAvailabilityDto) => {
      if (!orgId || !teacherId) {
        throw new Error("Active organization and teacher are required");
      }
      return settingsApi.setTeacherAvailability(orgId, teacherId, body);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["teacher-availability", orgId, teacherId],
      });
    },
  });
}
