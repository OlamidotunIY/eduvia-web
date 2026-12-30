/**
 * Purpose:
 *   Compact strip rendered inside a Web chat room displaying any custom
 *   tuition/enrollment offers for that conversation, plus an admin-only
 *   "Send offer" trigger.
 */
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FilePlus2 } from "lucide-react";
import { sessionStore } from "@/shared/store";
import { Button } from "@/shared/ui/button";
import { messagesApi } from "../../infrastructure/rest/messages.api";
import { CustomOfferCard } from "./custom-offer-card";
import { SendCustomOfferDialog } from "./send-custom-offer-dialog";

const ADMIN_ROLES = new Set(["OrgOwner", "OrgAdmin", "AcademicCoordinator"]);

interface ConversationOffersStripProps {
  conversationId: string;
  isDirect?: boolean;
}

export function ConversationOffersStrip({
  conversationId,
  isDirect = false,
}: ConversationOffersStripProps) {
  const queryClient = useQueryClient();
  const currentUser = sessionStore((state) => state.currentUser);
  const orgId = currentUser?.activeOrganization?.id;
  const userId = currentUser?.user?.id;
  const orgRole = currentUser?.activeOrganization?.role ?? "";
  const isAdmin =
    currentUser?.user?.userType === "admin" || ADMIN_ROLES.has(orgRole);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const detailQuery = useQuery({
    queryKey: ["conversation-detail-raw", conversationId],
    queryFn: () => messagesApi.getConversationDetail(conversationId),
    enabled: Boolean(isAdmin && isDirect && conversationId),
  });
  const recipientUserId =
    detailQuery.data?.parentId ??
    detailQuery.data?.participants?.find((id) => id !== userId);

  const offersQuery = useQuery({
    queryKey: ["custom-offers", orgId, conversationId],
    queryFn: () =>
      messagesApi.listCustomOffers({ orgId, conversationId }),
    enabled: Boolean(conversationId),
  });

  const offers = offersQuery.data ?? [];
  const invalidate = () => {
    void queryClient.invalidateQueries({
      queryKey: ["custom-offers", orgId, conversationId],
    });
  };

  if (offers.length === 0 && !(isAdmin && orgId && recipientUserId)) {
    return null;
  }

  return (
    <div className="border-t border-border/60 bg-muted/20 px-4 py-2.5 space-y-2">
      {isAdmin && orgId && recipientUserId ? (
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Custom Offers {offers.length > 0 ? `(${offers.length})` : ""}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setDialogOpen(true)}
            className="h-7 gap-1.5 px-2.5 text-xs"
          >
            <FilePlus2 className="size-3.5" />
            Send Offer
          </Button>
        </div>
      ) : null}

      {offers.length > 0 ? (
        <div className="grid gap-2 max-h-48 overflow-y-auto">
          {offers.map((offer) => (
            <CustomOfferCard
              key={offer.id}
              offer={offer}
              isAdmin={isAdmin}
              isParentRecipient={Boolean(userId && offer.parentUserId === userId)}
              busy={busyId === offer.id}
              onAccept={async (id) => {
                setBusyId(id);
                try {
                  await messagesApi.acceptCustomOffer(id);
                  invalidate();
                } finally {
                  setBusyId(null);
                }
              }}
              onDecline={async (id) => {
                setBusyId(id);
                try {
                  await messagesApi.declineCustomOffer(id);
                  invalidate();
                } finally {
                  setBusyId(null);
                }
              }}
              onCancel={async (id) => {
                setBusyId(id);
                try {
                  await messagesApi.cancelCustomOffer(id);
                  invalidate();
                } finally {
                  setBusyId(null);
                }
              }}
            />
          ))}
        </div>
      ) : null}

      {isAdmin && orgId && recipientUserId ? (
        <SendCustomOfferDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          orgId={orgId}
          conversationId={conversationId}
          parentUserId={recipientUserId}
          onCreated={invalidate}
        />
      ) : null}
    </div>
  );
}
