import { Check, Clock, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { AiActionProposal } from "@/shared/domain";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";

interface DrawerProposalCardProps {
  proposal: AiActionProposal;
  onApprove: (proposalId: string) => void;
  onReject: (proposalId: string) => void;
}

export function DrawerProposalCard({
  proposal,
  onApprove,
  onReject,
}: DrawerProposalCardProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!proposal.isPending()) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [proposal]);

  return (
    <div className="space-y-2 rounded-xl border bg-card p-3 text-xs shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <Badge variant="outline">{proposal.riskBadgeLabel()}</Badge>
        <span className="flex items-center gap-1 text-muted-foreground">
          <Clock className="size-3" />
          {proposal.countdownLabel(nowMs)}
        </span>
      </div>
      <p className="text-sm font-medium text-foreground">
        {proposal.humanSummary}
      </p>
      {proposal.isPending() && (
        <div className="flex items-center gap-2 pt-1">
          <Button
            type="button"
            size="sm"
            className="flex-1"
            onClick={() => onApprove(proposal.id)}
          >
            <Check className="mr-1 size-3.5" /> Approve
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="flex-1"
            onClick={() => onReject(proposal.id)}
          >
            <X className="mr-1 size-3.5" /> Reject
          </Button>
        </div>
      )}
    </div>
  );
}
