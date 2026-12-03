import { ShieldAlertIcon, TerminalIcon } from "lucide-react";
import type { AiInterruptItem } from "@/shared/domain";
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
import { Trace, TraceIcon, TraceLine, TraceTitle } from "@/shared/ui/trace";

interface HitlConfirmationCardProps {
  interrupt: AiInterruptItem;
  onDecision: (interruptId: string, decision: "approve" | "reject") => void;
}

function formatToolLabel(name: string): string {
  return name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function HitlConfirmationCard({
  interrupt,
  onDecision,
}: HitlConfirmationCardProps) {
  const isResolved =
    interrupt.decisionStatus === "approved" ||
    interrupt.decisionStatus === "rejected";

  if (isResolved) {
    const denied = interrupt.decisionStatus === "rejected";
    return (
      <Trace>
        <TraceLine status={denied ? "error" : undefined}>
          <TraceIcon>
            <TerminalIcon />
          </TraceIcon>
          <TraceTitle>
            {denied ? "Denied" : "Approved"} {formatToolLabel(interrupt.toolName)}
          </TraceTitle>
        </TraceLine>
      </Trace>
    );
  }

  const isSubmitting = interrupt.decisionStatus === "submitting";

  return (
    <Item variant="outline" size="sm">
      <ItemMedia variant="icon">
        <ShieldAlertIcon />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>
          <span>{formatToolLabel(interrupt.toolName)}</span>
          {interrupt.riskLevel && (
            <Badge variant="outline" className="text-[10px] capitalize">
              {interrupt.riskLevel} risk
            </Badge>
          )}
        </ItemTitle>
        <ItemDescription>{interrupt.humanSummary}</ItemDescription>
      </ItemContent>
      <ItemActions>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isSubmitting}
          onClick={() => onDecision(interrupt.interruptId, "reject")}
        >
          Deny
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={isSubmitting}
          onClick={() => onDecision(interrupt.interruptId, "approve")}
        >
          Approve
        </Button>
      </ItemActions>
    </Item>
  );
}
