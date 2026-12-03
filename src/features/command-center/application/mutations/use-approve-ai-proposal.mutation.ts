import { useMutation } from "@tanstack/react-query";
import { commandCenterRepository } from "../../infrastructure";

export function useApproveAiProposalMutation(orgId: string | undefined) {
  return useMutation({
    mutationFn: (proposalId: string) => {
      if (!orgId) throw new Error("Organization context is required");
      return commandCenterRepository.approveProposal(orgId, proposalId);
    },
  });
}
