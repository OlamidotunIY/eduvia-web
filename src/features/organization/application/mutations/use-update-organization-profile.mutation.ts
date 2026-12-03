import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UpdateOrganizationDto } from '@/shared/api/generated';
import { organizationRepository } from '../../infrastructure';
import { ORGANIZATION_PUBLIC_PROFILE_QUERY_KEY } from '../queries/use-organization-public-profile.query';
import { TEACHER_APPLICATION_SETTINGS_QUERY_KEY } from '../queries/use-teacher-application-settings.query';

export function useUpdateOrganizationProfileMutation(
  organizationId?: string,
  slug?: string | null,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateOrganizationDto) => {
      if (!organizationId) throw new Error('Missing active organization');
      return organizationRepository.updateOrganizationProfile(
        organizationId,
        input,
      );
    },
    onSuccess: () => {
      if (slug) {
        void queryClient.invalidateQueries({
          queryKey: [ORGANIZATION_PUBLIC_PROFILE_QUERY_KEY, slug],
        });
      }
      if (organizationId) {
        void queryClient.invalidateQueries({
          queryKey: [TEACHER_APPLICATION_SETTINGS_QUERY_KEY, organizationId],
        });
      }
      void queryClient.invalidateQueries({ queryKey: ['marketplace'] });
    },
  });
}
