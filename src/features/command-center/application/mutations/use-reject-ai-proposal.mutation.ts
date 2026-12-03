import { useMutation } from "@tanstack/react-query";
import type { RejectAiProposalRequestDto } from "@/shared/api/generated";
import { commandCenterRepository } from "../../infrastructure";

export function useRejectAiProposalMutation(orgId: string | undefined) {
  return useMutation({
    mutationFn: ({
      proposalId,
      input,
    }: {
      proposalId: string;
      input?: RejectAiProposalRequestDto;
    }) => {
      if (!orgId) throw new Error("Organization context is required");
      return commandCenterRepository.rejectProposal(orgId, proposalId, input);
    },
  });
}
