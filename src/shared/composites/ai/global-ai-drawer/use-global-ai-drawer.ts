import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  useAiConversationsQuery,
  useAiDelegationPoliciesQuery,
  useAiEntitlementsQuery,
  useApproveAiProposalMutation,
  useCreateAiConversationMutation,
  useRejectAiProposalMutation,
  useUpsertAiDelegationPolicyMutation,
} from "@/features/command-center/application";
import {
  AiQuotaError,
  commandCenterRepository,
} from "@/features/command-center/infrastructure";
import type { AiAttachmentDto } from "@/shared/api/generated";
import {
  AiActionProposal,
  AiConversation,
  AiMessage,
  type AiDeepLinkAction,
  type AiDelegationMode,
  type AiEffortLevel,
  type ContextAttachment,
} from "@/shared/domain";
import { useSmoothedStream, useUiContext } from "@/shared/hooks";
import { aiDrawerStore, sessionStore } from "@/shared/store";

export function useGlobalAiDrawer() {
  const isOpen = aiDrawerStore((s) => s.isOpen);
  const activeConversationId = aiDrawerStore((s) => s.activeConversationId);
  const close = aiDrawerStore((s) => s.close);
  const setActiveConversationId = aiDrawerStore(
    (s) => s.setActiveConversationId,
  );

  const orgId = sessionStore((s) => s.currentUser?.activeOrganization?.id);
  const userType = sessionStore((s) => s.currentUser?.user.userType);
  const uiContext = useUiContext();

  const [createdConversations, setCreatedConversations] = useState<
    AiConversation[]
  >([]);
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [proposals, setProposals] = useState<AiActionProposal[]>([]);
  const [showPolicies, setShowPolicies] = useState(false);

  const [streamingText, setStreamingText] = useState("");
  const [statusLabel, setStatusLabel] = useState<string | null>(null);
  const [activeTools, setActiveTools] = useState<string[]>([]);
  const [streamActions, setStreamActions] = useState<AiDeepLinkAction[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [quotaError, setQuotaError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [effort, setEffort] = useState<AiEffortLevel>("medium");
  const [selectedContexts, setSelectedContexts] = useState<ContextAttachment[]>(
    [],
  );

  const abortRef = useRef<AbortController | null>(null);

  const smoothedStreamingText = useSmoothedStream(
    streamingText,
    isSending && Boolean(streamingText),
  );

  const conversationsQuery = useAiConversationsQuery(orgId, {
    limit: 20,
    offset: 0,
    enabled: isOpen,
  });
  const entitlementsQuery = useAiEntitlementsQuery(orgId, isOpen);
  const policiesQuery = useAiDelegationPoliciesQuery(
    orgId,
    isOpen && showPolicies,
  );

  const createConversationMutation = useCreateAiConversationMutation(orgId);
  const approveProposalMutation = useApproveAiProposalMutation(orgId);
  const rejectProposalMutation = useRejectAiProposalMutation(orgId);
  const upsertPolicyMutation = useUpsertAiDelegationPolicyMutation(orgId);

  const canUseOrchestration =
    entitlementsQuery.data?.canUseOrchestration ?? true;
  const policies = policiesQuery.data ?? [];

  const conversations = useMemo(() => {
    const serverItems = conversationsQuery.data?.items ?? [];
    const seen = new Set(serverItems.map((c) => c.id));
    const extras = createdConversations.filter((c) => !seen.has(c.id));
    return [...extras, ...serverItems];
  }, [conversationsQuery.data?.items, createdConversations]);

  useEffect(() => {
    const firstId = conversationsQuery.data?.items?.[0]?.id;
    if (!activeConversationId && firstId) {
      setActiveConversationId(firstId);
    }
  }, [activeConversationId, conversationsQuery.data?.items, setActiveConversationId]);

  const loadConversationDetail = useCallback(async () => {
    if (!orgId || !activeConversationId) return;
    try {
      const detail = await commandCenterRepository.getConversation(
        orgId,
        activeConversationId,
      );
      setMessages(detail.messages);
      setProposals(detail.pendingProposals);
    } catch {
      setMessages([]);
    }
  }, [activeConversationId, orgId]);

  useEffect(() => {
    if (!isOpen || !orgId || !activeConversationId) return;
    let cancelled = false;
    void commandCenterRepository
      .getConversation(orgId, activeConversationId)
      .then((detail) => {
        if (cancelled) return;
        setMessages(detail.messages);
        setProposals(detail.pendingProposals);
      })
      .catch(() => {
        if (!cancelled) setMessages([]);
      });
    return () => {
      cancelled = true;
    };
  }, [activeConversationId, isOpen, orgId]);

  const ensureConversation = useCallback(async (): Promise<string> => {
    if (!orgId) throw new Error("Select an active organization first.");
    if (activeConversationId) return activeConversationId;
    const created = await createConversationMutation.mutateAsync({});
    setCreatedConversations((prev) => [created, ...prev]);
    setActiveConversationId(created.id);
    return created.id;
  }, [
    activeConversationId,
    createConversationMutation,
    orgId,
    setActiveConversationId,
  ]);

  const handleNewConversation = useCallback(() => {
    if (!orgId) return;
    setActiveConversationId(null);
    setMessages([]);
    setProposals([]);
    setStreamActions([]);
    setStreamingText("");
    setErrorMessage(null);
  }, [orgId, setActiveConversationId]);

  const handleToggleContext = useCallback((ctx: ContextAttachment) => {
    setSelectedContexts((prev) =>
      prev.some((c) => c.category === ctx.category && c.id === ctx.id)
        ? prev.filter((c) => !(c.category === ctx.category && c.id === ctx.id))
        : [...prev, ctx],
    );
  }, []);

  const handleStop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsSending(false);
    setStatusLabel(null);
  }, []);

  const handleSendText = useCallback(
    async (text: string, attachments?: AiAttachmentDto[]) => {
      const trimmed = text.trim();
      if (!trimmed || !orgId || isSending) return;

      const contextsToSend = [...selectedContexts];
      setSelectedContexts([]);
      setIsSending(true);
      setQuotaError(null);
      setErrorMessage(null);
      setStreamingText("");
      setActiveTools([]);
      setStreamActions([]);
      setStatusLabel("Thinking…");

      try {
        const convId = await ensureConversation();
        const optimisticUserMsg = new AiMessage({
          id: `local-${Date.now()}`,
          conversationId: convId,
          role: "user",
          content: trimmed,
          inputMode: "text",
          createdAt: new Date().toISOString(),
        });
        setMessages((prev) => [...prev, optimisticUserMsg]);

        const controller = new AbortController();
        abortRef.current = controller;
        let accumulated = "";
        const collectedActions: AiDeepLinkAction[] = [];

        const mergedUiContext =
          contextsToSend.length > 0
            ? {
                ...uiContext,
                attachedContexts: contextsToSend.map((c) => ({
                  category: c.category,
                  id: c.id,
                  label: c.label,
                })),
              }
            : uiContext;

        await commandCenterRepository.streamMessage(
          orgId,
          convId,
          {
            message: trimmed,
            uiContext: mergedUiContext,
            ...(attachments && attachments.length > 0 ? { attachments } : {}),
            metadata: {
              surface: "global_drawer",
              effort,
              ...(contextsToSend.length > 0
                ? { attachedContexts: contextsToSend }
                : {}),
            },
          },
          (evt) => {
            if (evt.event === "status") {
              setStatusLabel(
                typeof evt.data.message === "string"
                  ? evt.data.message
                  : typeof evt.data.status === "string"
                    ? evt.data.status
                    : "Working…",
              );
            } else if (evt.event === "delta") {
              const delta =
                typeof evt.data.delta === "string"
                  ? evt.data.delta
                  : typeof evt.data.text === "string"
                    ? evt.data.text
                    : "";
              if (delta) {
                accumulated += delta;
                setStreamingText(accumulated);
              }
            } else if (evt.event === "tool") {
              const toolName =
                typeof evt.data.toolName === "string"
                  ? evt.data.toolName
                  : typeof evt.data.name === "string"
                    ? evt.data.name
                    : null;
              if (toolName) {
                setActiveTools((prev) =>
                  prev.includes(toolName) ? prev : [...prev, toolName],
                );
              }
            } else if (evt.event === "proposal" && evt.data.proposal) {
              const raw = evt.data.proposal as Record<string, unknown>;
              const p = new AiActionProposal({
                id: String(raw.id ?? ""),
                conversationId: String(raw.conversationId ?? convId),
                toolName: String(raw.toolName ?? ""),
                category: String(raw.category ?? ""),
                riskLevel: String(raw.riskLevel ?? "low"),
                status: String(raw.status ?? "pending"),
                humanSummary: String(raw.humanSummary ?? ""),
                arguments:
                  raw.arguments && typeof raw.arguments === "object"
                    ? (raw.arguments as Record<string, unknown>)
                    : {},
                expiresAt: String(raw.expiresAt ?? new Date().toISOString()),
                createdAt: String(raw.createdAt ?? new Date().toISOString()),
              });
              setProposals((prev) =>
                prev.some((item) => item.id === p.id) ? prev : [p, ...prev],
              );
            } else if (evt.event === "ui_action") {
              const action = (evt.data.action ?? evt.data) as AiDeepLinkAction;
              if (action?.label) {
                collectedActions.push(action);
                setStreamActions([...collectedActions]);
              }
            } else if (evt.event === "error") {
              setErrorMessage(
                typeof evt.data.message === "string"
                  ? evt.data.message
                  : "AI assistant encountered an error.",
              );
            }
          },
          controller.signal,
        );

        setStreamingText("");
        setStatusLabel(null);
        await loadConversationDetail();
      } catch (error) {
        if (error instanceof AiQuotaError) {
          setQuotaError(error.message);
        } else if ((error as Error)?.name !== "AbortError") {
          setErrorMessage(
            error instanceof Error ? error.message : "Failed to send message.",
          );
        }
        setStatusLabel(null);
      } finally {
        setIsSending(false);
        abortRef.current = null;
      }
    },
    [
      effort,
      ensureConversation,
      isSending,
      loadConversationDetail,
      orgId,
      selectedContexts,
      uiContext,
    ],
  );

  const handleApproveProposal = useCallback(
    async (proposalId: string) => {
      if (!orgId) return;
      const updated = await approveProposalMutation.mutateAsync(proposalId);
      setProposals((prev) =>
        prev.map((p) => (p.id === proposalId ? updated : p)),
      );
    },
    [approveProposalMutation, orgId],
  );

  const handleRejectProposal = useCallback(
    async (proposalId: string) => {
      if (!orgId) return;
      const updated = await rejectProposalMutation.mutateAsync({ proposalId });
      setProposals((prev) =>
        prev.map((p) => (p.id === proposalId ? updated : p)),
      );
    },
    [orgId, rejectProposalMutation],
  );

  const handleChangePolicy = useCallback(
    async (category: string, mode: AiDelegationMode) => {
      if (!orgId) return;
      await upsertPolicyMutation.mutateAsync({ category, input: { mode } });
    },
    [orgId, upsertPolicyMutation],
  );

  return {
    isOpen,
    orgId,
    userType,
    uiContext,
    activeConversationId,
    setActiveConversationId,
    close,
    conversations,
    messages,
    proposals,
    policies,
    showPolicies,
    setShowPolicies,
    smoothedStreamingText,
    statusLabel,
    activeTools,
    streamActions,
    isSending,
    quotaError,
    errorMessage,
    setErrorMessage,
    effort,
    setEffort,
    selectedContexts,
    handleToggleContext,
    handleStop,
    canUseOrchestration,
    handleNewConversation,
    handleSendText,
    handleApproveProposal,
    handleRejectProposal,
    handleChangePolicy,
  };
}
