import { useQuery } from '@tanstack/react-query';
import { billingRepository } from '../../infrastructure';

export function useOrgInvoicesQuery(organizationId?: string, enabled = true) {
  return useQuery({
    queryKey: ['billing', 'org-invoices', organizationId] as const,
    queryFn: () => billingRepository.listOrgInvoices(organizationId!),
    enabled: Boolean(organizationId) && enabled,
  });
}
