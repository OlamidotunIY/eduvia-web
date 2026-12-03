import { Check, Clock, ShieldAlert, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { AiActionProposal } from "@/shared/domain";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/shared/ui/item";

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
    <Item variant="outline" size="sm">
      <ItemMedia variant="icon">
        <ShieldAlert />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>
          <Badge variant="outline" className="text-[10px]">
            {proposal.riskBadgeLabel()}
          </Badge>
          <span className="ml-auto flex items-center gap-1 text-xs font-normal text-muted-foreground">
            <Clock className="size-3" />
            {proposal.countdownLabel(nowMs)}
          </span>
        </ItemTitle>
        <ItemDescription className="line-clamp-none text-foreground">
          {proposal.humanSummary}
        </ItemDescription>
      </ItemContent>
      {proposal.isPending() && (
        <ItemActions className="w-full pt-1">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="flex-1"
            onClick={() => onReject(proposal.id)}
          >
            <X className="mr-1 size-3.5" /> Deny
          </Button>
          <Button
            type="button"
            size="sm"
            className="flex-1"
            onClick={() => onApprove(proposal.id)}
          >
            <Check className="mr-1 size-3.5" /> Approve
          </Button>
        </ItemActions>
      )}
    </Item>
  );
}
