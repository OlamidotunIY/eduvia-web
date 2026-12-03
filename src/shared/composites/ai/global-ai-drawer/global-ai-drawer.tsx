import { AlertTriangle } from "lucide-react";
import { DrawerComposer } from "./drawer-composer";
import { DrawerConversationSelector } from "./drawer-conversation-selector";
import { DrawerDelegationPolicies } from "./drawer-delegation-policies";
import { DrawerHeader } from "./drawer-header";
import { DrawerMessageList } from "./drawer-message-list";
import { DrawerUpgradeGate } from "./drawer-upgrade-gate";
import { useGlobalAiDrawer } from "./use-global-ai-drawer";

export function GlobalAiDrawer() {
  const drawer = useGlobalAiDrawer();

  if (!drawer.isOpen || drawer.userType !== "teacher") return null;

  return (
    <aside
      aria-label="Eduvia AI Assistant"
      className="fixed inset-y-0 right-0 z-[70] flex w-full max-w-md flex-col border-l bg-background shadow-2xl"
    >
      <DrawerHeader
        currentViewId={drawer.uiContext.currentViewId}
        onNewConversation={() => void drawer.handleNewConversation()}
        onTogglePolicies={() => drawer.setShowPolicies((prev) => !prev)}
        onClose={drawer.close}
      />

      <DrawerConversationSelector
        conversations={drawer.conversations}
        activeConversationId={drawer.activeConversationId}
        onSelectConversation={drawer.setActiveConversationId}
      />

      {drawer.showPolicies && (
        <DrawerDelegationPolicies
          policies={drawer.policies}
          onChangePolicy={(category, mode) =>
            void drawer.handleChangePolicy(category, mode)
          }
        />
      )}

      {drawer.quotaError && (
        <div className="mx-3 mt-3 flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />
          <div className="flex-1 space-y-1">
            <p className="font-medium text-foreground">AI Quota Reached</p>
            <p className="text-muted-foreground">{drawer.quotaError}</p>
          </div>
        </div>
      )}

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {!drawer.canUseOrchestration ? (
          <DrawerUpgradeGate onClose={drawer.close} />
        ) : (
          <DrawerMessageList
            messages={drawer.messages}
            smoothedStreamingText={drawer.smoothedStreamingText}
            streamActions={drawer.streamActions}
            proposals={drawer.proposals}
            statusLabel={drawer.statusLabel}
            activeTools={drawer.activeTools}
            errorMessage={drawer.errorMessage}
            onApproveProposal={(id) => void drawer.handleApproveProposal(id)}
            onRejectProposal={(id) => void drawer.handleRejectProposal(id)}
          />
        )}
      </div>

      <DrawerComposer
        orgId={drawer.orgId}
        uiContext={drawer.uiContext}
        isSending={drawer.isSending}
        onSend={drawer.handleSendText}
        onError={drawer.setErrorMessage}
      />
    </aside>
  );
}
