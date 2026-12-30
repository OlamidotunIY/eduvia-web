/**
 * Purpose:
 *   Inline card rendered inside a chat room for an admin-authored custom
 *   enrollment/tuition offer, exposing Accept/Decline actions to the recipient parent.
 *
 * Responsibilities:
 *   - Show title, classroom, pricing (or waived), cadence, and status pill.
 *   - Trigger parent accept/decline or admin cancel callbacks.
 *
 * Non-responsibilities:
 *   - Does not issue API calls directly (delegated to parent callbacks).
 */
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Check, FileText, X } from "lucide-react";
import type { CustomOfferDto } from "../../infrastructure/rest/messages.api";

interface CustomOfferCardProps {
  offer: CustomOfferDto;
  isParentRecipient: boolean;
  isAdmin: boolean;
  busy?: boolean;
  onAccept?: (offerId: string) => void;
  onDecline?: (offerId: string) => void;
  onCancel?: (offerId: string) => void;
}

export function CustomOfferCard({
  offer,
  isParentRecipient,
  isAdmin,
  busy = false,
  onAccept,
  onDecline,
  onCancel,
}: CustomOfferCardProps) {
  const priceLabel = offer.isWaived
    ? "Waived ($0)"
    : `${offer.currency} ${(offer.priceAmount / 100).toFixed(2)} / ${offer.billingInterval}`;

  const statusTone =
    offer.status === "accepted"
      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
      : offer.status === "declined" || offer.status === "cancelled"
        ? "bg-destructive/15 text-destructive"
        : "bg-primary/15 text-primary";

  return (
    <div className="rounded-xl border border-border bg-card p-3.5 shadow-xs space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <FileText className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-foreground">
              {offer.title}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              {offer.classroomName ?? "Classroom"} · {offer.lessonsPerWeek}x/wk
            </p>
          </div>
        </div>
        <Badge variant="secondary" className={`capitalize text-[10px] ${statusTone}`}>
          {offer.status}
        </Badge>
      </div>

      {offer.description ? (
        <p className="text-xs text-muted-foreground line-clamp-2">
          {offer.description}
        </p>
      ) : null}

      <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/60">
        <span className="text-xs font-semibold text-foreground">{priceLabel}</span>

        {offer.status === "pending" && isParentRecipient ? (
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => onDecline?.(offer.id)}
              className="h-7 gap-1 px-2.5 text-xs"
            >
              <X className="size-3" />
              Decline
            </Button>
            <Button
              size="sm"
              disabled={busy}
              onClick={() => onAccept?.(offer.id)}
              className="h-7 gap-1 px-2.5 text-xs"
            >
              <Check className="size-3" />
              Accept
            </Button>
          </div>
        ) : offer.status === "pending" && isAdmin && onCancel ? (
          <Button
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => onCancel(offer.id)}
            className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
          >
            Cancel offer
          </Button>
        ) : null}
      </div>
    </div>
  );
}
