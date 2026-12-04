import { useQuery } from '@tanstack/react-query';
import { organizationApi } from '../../infrastructure/rest/organization.api';

export const supportedCountriesQueryKey = ['marketplace', 'countries'] as const;

export function useSupportedCountriesQuery() {
  return useQuery({
    queryKey: supportedCountriesQueryKey,
    queryFn: () => organizationApi.listSupportedCountries(),
    staleTime: 1000 * 60 * 60,
  });
}
