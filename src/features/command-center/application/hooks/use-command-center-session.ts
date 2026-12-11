import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { AiAttachmentDto } from "@/shared/api/generated";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import {
  AiConversation,
  AiMessage,
  type AiCitation,
  type AiEffortLevel,
  type AiInterruptItem,
  type AiTimelineBlock,
  type AiTurnUsage,
  type ContextAttachment,
  type ToolStepProgress,
} from "@/shared/domain";
import { useUiContext } from "@/shared/hooks";
import {
  commandCenterStore,
  sessionStore,
  useCommandCenterThreads,
  useRememberedCommandCenterThread,
  workspaceRouteMemoryStore,
} from "@/shared/store";
import { AiQuotaError, commandCenterRepository } from "../../infrastructure";
import {
  useArchiveAiConversationMutation,
  useCreateAiConversationMutation,
} from "../mutations";
import { useAiConversationsQuery } from "../queries";

const EFFORT_STORAGE_KEY = "eduvia:ai-effort";
const VALID_EFFORTS: ReadonlySet<AiEffortLevel> = new Set([
  "low",
  "medium",
  "high",
  "auto",
]);

function loadInitialEffort(): AiEffortLevel {
  if (import.meta.env.DEV) return "low";
  try {
    const saved = window.localStorage.getItem(EFFORT_STORAGE_KEY);
    if (saved && VALID_EFFORTS.has(saved as AiEffortLevel)) {
      return saved as AiEffortLevel;
    }
  } catch {
    // Ignore storage access errors
  }
  return "low";
}

export interface ComposerContextUsage {
  used: number;
  limit: number;
  input: number;
  output: number;
  reasoning: number;
}

function parseTurnUsage(raw: unknown): AiTurnUsage | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  return {
    inputTokens:
      typeof r.input_tokens === "number"
        ? r.input_tokens
        : typeof r.prompt_tokens === "number"
          ? r.prompt_tokens
          : undefined,
    outputTokens:
      typeof r.output_tokens === "number"
        ? r.output_tokens
        : typeof r.completion_tokens === "number"
          ? r.completion_tokens
          : undefined,
    reasoningTokens:
      typeof r.reasoning_tokens === "number" ? r.reasoning_tokens : undefined,
    totalTokens: typeof r.total_tokens === "number" ? r.total_tokens : undefined,
    contextTokens:
      typeof r.context_tokens === "number"
        ? r.context_tokens
        : typeof r.contextTokens === "number"
          ? r.contextTokens
          : undefined,
    contextLimit:
      typeof r.context_limit === "number"
        ? r.context_limit
        : typeof r.contextLimit === "number"
          ? r.contextLimit
          : undefined,
  };
}

export function useCommandCenterSession() {
  const currentUser = sessionStore((state) => state.currentUser);
  const orgId = currentUser?.activeOrganization?.id;
  const userRole = currentUser?.user.userType ?? "teacher";
  const firstName = currentUser?.user.firstName;

  const userInitials = useMemo(() => {
    const f = currentUser?.user.firstName?.[0] ?? "E";
    const l = currentUser?.user.lastName?.[0] ?? "D";
    return `${f}${l}`.toUpperCase();
  }, [currentUser?.user.firstName, currentUser?.user.lastName]);

  const uiContext = useUiContext();
  const { conversationId } = useParams<{ conversationId?: string }>();
  const navigate = useNavigate();
  const rememberedThreadId = useRememberedCommandCenterThread(orgId);
  const selectedThreadId = conversationId ?? null;

  const threads = useCommandCenterThreads(orgId);
  const setThreads = useCallback(
    (
      updater:
        | AiConversation[]
        | ((prev: AiConversation[]) => AiConversation[]),
    ) => {
      if (!orgId) return;
      commandCenterStore.getState().setThreads(orgId, updater);
    },
    [orgId],
  );

  const [isLoadingThread, setIsLoadingThread] = useState(false);
  const [effort, setEffortState] = useState<AiEffortLevel>(loadInitialEffort);
  const setEffort = useCallback((next: AiEffortLevel) => {
    const resolved: AiEffortLevel = import.meta.env.DEV ? "low" : next;
    setEffortState(resolved);
    try {
      window.localStorage.setItem(EFFORT_STORAGE_KEY, resolved);
    } catch {
      // Ignore storage access errors
    }
  }, []);
  const [selectedContexts, setSelectedContexts] = useState<ContextAttachment[]>(
    [],
  );
  const [isSending, setIsSending] = useState(false);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);
  const [revertedDraft, setRevertedDraft] = useState<{
    id: number;
    text: string;
  } | null>(null);

  const skipNextUrlLoadRef = useRef<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const sendingThreadIdRef = useRef<string | null>(null);

  const conversationsQuery = useAiConversationsQuery(orgId, {
    limit: 30,
    offset: 0,
  });
  const createConversationMutation = useCreateAiConversationMutation(orgId);
  const archiveConversationMutation = useArchiveAiConversationMutation(orgId);

  useEffect(() => {
    const items = conversationsQuery.data?.items;
    if (!items) return;

    setThreads((prev) => {
      const prevById = new Map(prev.map((t) => [t.id, t]));
      const nextList = items.map((conv) => {
        const existing = prevById.get(conv.id);
        return existing
          ? conv.withPatch({
              messages: existing.messages,
              pinned: existing.pinned,
              isRunning: existing.isRunning,
              kind: existing.kind,
              contexts: existing.contexts,
            })
          : conv;
      });
      for (const existing of prev) {
        if (!nextList.some((c) => c.id === existing.id)) {
          nextList.unshift(existing);
        }
      }
      return nextList;
    });
  }, [conversationsQuery.data, setThreads]);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === selectedThreadId) ?? null,
    [selectedThreadId, threads],
  );

  const contextUsage = useMemo<ComposerContextUsage | null>(() => {
    const messages = activeThread?.messages ?? [];
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const u = messages[i]?.usage;
      if (u && typeof u.contextLimit === "number" && u.contextLimit > 0) {
        const input = u.inputTokens ?? 0;
        const output = u.outputTokens ?? 0;
        const reasoning = u.reasoningTokens ?? 0;
        // Context window occupancy is the final prompt + completion footprint
        // (contextTokens), NOT the sum of repeated prefixes across tool steps.
        const used =
          typeof u.contextTokens === "number" && u.contextTokens > 0
            ? u.contextTokens
            : input + output;
        return {
          input,
          output,
          reasoning,
          used,
          limit: u.contextLimit,
        };
      }
    }
    return null;
  }, [activeThread?.messages]);

  const loadThreadDetail = useCallback(
    async (threadId: string) => {
      if (!orgId) return;
      const cachedThread = commandCenterStore
        .getState()
        .threadsByOrg[orgId]?.find((t) => t.id === threadId);
      if (!cachedThread || cachedThread.messages.length === 0) {
        setIsLoadingThread(true);
      }

      try {
        const detail = await commandCenterRepository.getConversation(
          orgId,
          threadId,
        );
        const rawMessages = detail.messages ?? [];
        const isThreadCurrentlySending = sendingThreadIdRef.current === threadId;
        const mappedMessages = rawMessages.map((msg, idx) => {
          const isTrailingUnansweredPrompt =
            msg.isUser() &&
            idx === rawMessages.length - 1 &&
            !isThreadCurrentlySending;

          return isTrailingUnansweredPrompt
            ? msg.withPatch({ sendError: "Failed to send" })
            : msg;
        });

        setThreads((prev) => {
          const exists = prev.some((t) => t.id === threadId);
          if (exists) {
            return prev.map((t) =>
              t.id === threadId
                ? t.withPatch({
                    title: detail.title ?? t.title,
                    messages: mappedMessages,
                    pendingProposals: detail.pendingProposals,
                  })
                : t,
            );
          }
          return [
            detail.withPatch({
              messages: mappedMessages,
            }),
            ...prev,
          ];
        });
      } catch (error) {
        const status = (error as { response?: { status?: number } })?.response
          ?.status;
        if (status === 404) {
          workspaceRouteMemoryStore
            .getState()
            .setCommandCenterThread(orgId, null);
          setThreads((prev) => prev.filter((t) => t.id !== threadId));
          if (conversationId === threadId) {
            navigate(APP_ROUTES.COMMAND_CENTER, { replace: true });
          }
        }
      } finally {
        setIsLoadingThread(false);
      }
    },
    [conversationId, navigate, orgId, setThreads],
  );

  useEffect(() => {
    if (!orgId || !conversationId) return;
    workspaceRouteMemoryStore
      .getState()
      .setCommandCenterThread(orgId, conversationId);
  }, [conversationId, orgId]);

  useEffect(() => {
    if (!orgId || !conversationId) return;
    if (skipNextUrlLoadRef.current === conversationId) {
      skipNextUrlLoadRef.current = null;
      return;
    }
    void loadThreadDetail(conversationId);
  }, [conversationId, loadThreadDetail, orgId]);

  const handleSelectThread = useCallback(
    (threadId: string) => {
      if (orgId) {
        workspaceRouteMemoryStore
          .getState()
          .setCommandCenterThread(orgId, threadId);
      }
      navigate(`${APP_ROUTES.COMMAND_CENTER}/${threadId}`);
    },
    [navigate, orgId],
  );

  const handleNewSession = useCallback(() => {
    if (orgId) {
      workspaceRouteMemoryStore.getState().setCommandCenterThread(orgId, null);
    }
    setSelectedContexts([]);
    navigate(APP_ROUTES.COMMAND_CENTER);
    setNoticeBanner(null);
  }, [navigate, orgId]);

  const handleDeleteThread = useCallback(
    async (threadId: string) => {
      if (!orgId) return;
      setThreads((prev) => prev.filter((t) => t.id !== threadId));
      if (rememberedThreadId === threadId) {
        workspaceRouteMemoryStore.getState().setCommandCenterThread(orgId, null);
      }
      if (selectedThreadId === threadId) {
        navigate(APP_ROUTES.COMMAND_CENTER, { replace: true });
      }
      try {
        await archiveConversationMutation.mutateAsync(threadId);
      } catch {
        // Non-fatal
      }
    },
    [
      archiveConversationMutation,
      navigate,
      orgId,
      rememberedThreadId,
      selectedThreadId,
      setThreads,
    ],
  );

  const handleTogglePin = useCallback(
    (threadId: string) => {
      setThreads((prev) =>
        prev.map((t) =>
          t.id === threadId ? t.withPatch({ pinned: !t.pinned }) : t,
        ),
      );
    },
    [setThreads],
  );

  const handleToggleContext = useCallback((ctx: ContextAttachment) => {
    setSelectedContexts((prev) =>
      prev.some((c) => c.id === ctx.id && c.category === ctx.category)
        ? prev.filter((c) => !(c.id === ctx.id && c.category === ctx.category))
        : [...prev, ctx],
    );
  }, []);

  const sendPrompt = useCallback(
    async (
      promptText: string,
      options?: {
        effort?: AiEffortLevel;
        contexts?: ContextAttachment[];
        attachments?: AiAttachmentDto[];
        retryMessageId?: string;
        retryClientMsgId?: string;
      },
    ) => {
      const trimmed = promptText.trim();
      if (!trimmed || !orgId || isSending) return;

      const turnEffort = options?.effort ?? effort;
      const turnContexts = options?.contexts ?? selectedContexts;
      const turnAttachments = options?.attachments ?? [];

      if (!options?.contexts && selectedContexts.length > 0) {
        setSelectedContexts([]);
      }

      setIsSending(true);
      setNoticeBanner(null);
      abortControllerRef.current?.abort();
      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      let targetThreadId = selectedThreadId;
      sendingThreadIdRef.current = targetThreadId;
      let activeUserMsgId = options?.retryClientMsgId ?? `user-${Date.now()}`;
      const isRetry = Boolean(
        options?.retryMessageId || options?.retryClientMsgId,
      );
      const assistantMsgId = `assistant-${Date.now() + 1}`;
      const nowIso = new Date().toISOString();

      try {
        if (!targetThreadId) {
          const title = trimmed.slice(0, 60);
          const created = await createConversationMutation.mutateAsync({ title });
          targetThreadId = created.id;
          sendingThreadIdRef.current = created.id;
          const newThread = created.withPatch({
            title: created.title || title,
            contexts: turnContexts,
            isRunning: true,
          });
          skipNextUrlLoadRef.current = created.id;
          setThreads((prev) => [newThread, ...prev]);
          workspaceRouteMemoryStore
            .getState()
            .setCommandCenterThread(orgId, created.id);
          navigate(`${APP_ROUTES.COMMAND_CENTER}/${created.id}`, {
            replace: true,
          });
        }

        const assistantPlaceholder = new AiMessage({
          id: assistantMsgId,
          conversationId: targetThreadId,
          role: "assistant",
          content: "",
          createdAt: nowIso,
          statusLabel: isRetry
            ? "Retrying request…"
            : "Understanding your request…",
          activeTools: [],
          toolSteps: [],
          isStreaming: true,
        });

        setThreads((prev) =>
          prev.map((t) =>
            t.id === targetThreadId
              ? t.withPatch({
                  isRunning: true,
                  updatedAt: nowIso,
                  messages: isRetry
                    ? [
                        ...t.messages.map((m) =>
                          m.id === activeUserMsgId
                            ? m.withPatch({ sendError: undefined })
                            : m,
                        ),
                        assistantPlaceholder,
                      ]
                    : [
                        ...t.messages,
                        new AiMessage({
                          id: activeUserMsgId,
                          conversationId: targetThreadId!,
                          role: "user",
                          content: trimmed,
                          createdAt: nowIso,
                          contexts: turnContexts,
                          attachments: turnAttachments,
                        }),
                        assistantPlaceholder,
                      ],
                })
              : t,
          ),
        );

        let accumulated = "";
        let accumulatedReasoning = "";
        let currentTools: string[] = [];
        let currentToolSteps: ToolStepProgress[] = [];
        let currentTimeline: AiTimelineBlock[] = [];
        let currentInterrupts: AiInterruptItem[] = [];

        const upsertTimelineTool = (step: ToolStepProgress) => {
          const idx = currentTimeline.findIndex(
            (b) =>
              b.kind === "tool" &&
              (b.step.id === step.id ||
                (b.step.toolName === step.toolName &&
                  b.step.status === "running")),
          );
          if (idx >= 0) {
            currentTimeline = currentTimeline.map((b, i) =>
              i === idx ? { id: step.id, kind: "tool", step } : b,
            );
          } else {
            currentTimeline = [
              ...currentTimeline,
              { id: step.id, kind: "tool", step },
            ];
          }
        };

        const appendTimelineText = (chunk: string) => {
          const last = currentTimeline[currentTimeline.length - 1];
          if (last && last.kind === "text") {
            currentTimeline = [
              ...currentTimeline.slice(0, -1),
              { ...last, content: last.content + chunk },
            ];
          } else {
            currentTimeline = [
              ...currentTimeline,
              {
                id: `text-${currentTimeline.length}`,
                kind: "text",
                content: chunk,
              },
            ];
          }
        };

        const updateAssistantMessage = (
          patch: Partial<ConstructorParameters<typeof AiMessage>[0]>,
          preview?: string,
        ) => {
          setThreads((prev) =>
            prev.map((t) =>
              t.id === targetThreadId
                ? t.withPatch({
                    ...(preview !== undefined ? { preview } : {}),
                    messages: t.messages.map((m) =>
                      m.id === assistantMsgId ? m.withPatch(patch) : m,
                    ),
                  })
                : t,
            ),
          );
        };

        await commandCenterRepository.streamMessage(
          orgId,
          targetThreadId,
          {
            message: trimmed,
            effort: turnEffort as "low" | "medium" | "high",
            uiContext,
            ...(turnContexts.length > 0 ? { contexts: turnContexts } : {}),
            ...(turnAttachments.length > 0
              ? { attachments: turnAttachments }
              : {}),
            metadata: {
              surface: "command_center",
              effort: turnEffort,
            },
            ...(options?.retryMessageId
              ? { retryMessageId: options.retryMessageId }
              : {}),
          },
          (evt) => {
            if (evt.event === "user_message") {
              const serverMsgId =
                typeof evt.data.messageId === "string"
                  ? evt.data.messageId
                  : null;
              if (serverMsgId && serverMsgId !== activeUserMsgId) {
                const prevClientId = activeUserMsgId;
                activeUserMsgId = serverMsgId;
                setThreads((prev) =>
                  prev.map((t) =>
                    t.id === targetThreadId
                      ? t.withPatch({
                          messages: t.messages.map((m) =>
                            m.id === prevClientId
                              ? m.withPatch({ id: serverMsgId })
                              : m,
                          ),
                        })
                      : t,
                  ),
                );
              }
            } else if (evt.event === "reasoning") {
              const chunk =
                typeof evt.data.text === "string"
                  ? evt.data.text
                  : typeof evt.data.delta === "string"
                    ? evt.data.delta
                    : "";
              if (chunk) {
                accumulatedReasoning += chunk;
                updateAssistantMessage({ reasoning: accumulatedReasoning });
              }
            } else if (evt.event === "interrupt") {
              const interruptId = String(
                evt.data.interrupt_id ?? evt.data.interruptId ?? `int-${Date.now()}`,
              );
              const toolName = String(
                evt.data.tool_name ?? evt.data.toolName ?? "action",
              );
              const humanSummary = String(
                evt.data.human_summary ??
                  evt.data.humanSummary ??
                  `Approve ${toolName}`,
              );
              const args =
                evt.data.arguments && typeof evt.data.arguments === "object"
                  ? (evt.data.arguments as Record<string, unknown>)
                  : {};
              const riskLevel =
                typeof evt.data.risk_level === "string"
                  ? evt.data.risk_level
                  : typeof evt.data.riskLevel === "string"
                    ? evt.data.riskLevel
                    : null;
              if (!currentInterrupts.some((i) => i.interruptId === interruptId)) {
                currentInterrupts = [
                  ...currentInterrupts,
                  {
                    interruptId,
                    toolName,
                    arguments: args,
                    humanSummary,
                    riskLevel,
                    allowedDecisions: ["approve", "reject"],
                    decisionStatus: "pending",
                  },
                ];
                currentToolSteps = currentToolSteps.map((step) => {
                  if (step.status !== "running") return step;
                  const proposedStep: ToolStepProgress = {
                    ...step,
                    status: "proposed",
                    summary: `Awaiting approval for ${step.toolName.replace(/_/g, " ")}.`,
                  };
                  upsertTimelineTool(proposedStep);
                  return proposedStep;
                });
                updateAssistantMessage({
                  interrupts: currentInterrupts,
                  activeTools: [],
                  toolSteps: currentToolSteps,
                  timeline: currentTimeline,
                  statusLabel: undefined,
                });
              }
            } else if (evt.event === "status") {
              const nextStatus =
                typeof evt.data.message === "string"
                  ? evt.data.message
                  : typeof evt.data.phase === "string"
                    ? evt.data.phase
                    : "Thinking…";
              const tools = Array.isArray(evt.data.tools)
                ? evt.data.tools.filter((t): t is string => typeof t === "string")
                : [];
              if (tools.length > 0) {
                currentTools = Array.from(new Set([...currentTools, ...tools]));
                for (const toolName of tools) {
                  const hasRunning = currentToolSteps.some(
                    (s) => s.toolName === toolName && s.status === "running",
                  );
                  if (!hasRunning) {
                    const nextStep: ToolStepProgress = {
                      id: `${toolName}-${currentToolSteps.length}`,
                      toolName,
                      status: "running",
                      summary: `Calling ${toolName.replace(/_/g, " ")}…`,
                    };
                    currentToolSteps = [...currentToolSteps, nextStep];
                    upsertTimelineTool(nextStep);
                  }
                }
              }
              updateAssistantMessage({
                statusLabel: nextStatus,
                activeTools: currentTools,
                toolSteps: currentToolSteps,
                timeline: currentTimeline,
              });
            } else if (evt.event === "tool") {
              const toolName =
                typeof evt.data.tool_name === "string"
                  ? evt.data.tool_name
                  : typeof evt.data.toolName === "string"
                    ? evt.data.toolName
                    : typeof evt.data.name === "string"
                      ? evt.data.name
                      : null;
              if (toolName) {
                const rawStatus =
                  typeof evt.data.status === "string"
                    ? evt.data.status
                    : "running";
                const normalizedStatus: ToolStepProgress["status"] =
                  rawStatus === "running"
                    ? "running"
                    : rawStatus === "proposed"
                      ? "proposed"
                      : rawStatus === "duplicate_skipped"
                        ? "skipped"
                        : rawStatus === "error" ||
                            rawStatus === "denied" ||
                            rawStatus === "invalid_arguments" ||
                            rawStatus === "unavailable"
                          ? "failed"
                          : "succeeded";
                const stepId =
                  typeof evt.data.execution_id === "string" &&
                  evt.data.execution_id
                    ? evt.data.execution_id
                    : typeof evt.data.executionId === "string" &&
                        evt.data.executionId
                      ? evt.data.executionId
                      : `${toolName}-${currentToolSteps.length}`;
                const summary =
                  typeof evt.data.summary === "string"
                    ? evt.data.summary
                    : undefined;

                const matchIdx = currentToolSteps.findIndex(
                  (s) =>
                    s.id === stepId ||
                    (s.toolName === toolName && s.status === "running"),
                );
                let updatedStep: ToolStepProgress;
                if (matchIdx >= 0) {
                  updatedStep = {
                    ...currentToolSteps[matchIdx],
                    id: stepId,
                    status: normalizedStatus,
                    ...(summary ? { summary } : {}),
                  };
                  currentToolSteps = currentToolSteps.map((s, idx) =>
                    idx === matchIdx ? updatedStep : s,
                  );
                } else {
                  updatedStep = {
                    id: stepId,
                    toolName,
                    status: normalizedStatus,
                    summary,
                  };
                  currentToolSteps = [...currentToolSteps, updatedStep];
                }
                upsertTimelineTool(updatedStep);

                currentTools = currentToolSteps
                  .filter((s) => s.status === "running")
                  .map((s) => s.toolName);
                updateAssistantMessage({
                  activeTools: currentTools,
                  toolSteps: currentToolSteps,
                  timeline: currentTimeline,
                });
              }
            } else if (evt.event === "delta") {
              const delta =
                typeof evt.data.delta === "string"
                  ? evt.data.delta
                  : typeof evt.data.text === "string"
                    ? evt.data.text
                    : "";
              if (!delta) return;
              accumulated += delta;
              appendTimelineText(delta);
              updateAssistantMessage(
                {
                  content: accumulated,
                  timeline: currentTimeline,
                  statusLabel: undefined,
                },
                accumulated.slice(0, 80),
              );
            } else if (evt.event === "done") {
              const rawCitations = Array.isArray(evt.data.citations)
                ? (evt.data.citations as Record<string, unknown>[])
                : [];
              const citations: AiCitation[] = rawCitations
                .map((c): AiCitation | null => {
                  const url =
                    typeof c.url === "string"
                      ? c.url
                      : typeof c.source_uri === "string"
                        ? c.source_uri
                        : undefined;
                  const title =
                    typeof c.title === "string" && c.title.trim()
                      ? c.title.trim()
                      : url ?? "";
                  if (!title) return null;
                  return {
                    url,
                    title,
                    description:
                      typeof c.description === "string"
                        ? c.description
                        : typeof c.excerpt === "string"
                          ? c.excerpt
                          : undefined,
                  };
                })
                .filter((c): c is AiCitation => c !== null);

              const usage = parseTurnUsage(evt.data.usage);
              const rawDoneText =
                evt.data.assistant_message ?? evt.data.assistantMessage;
              const finalAssistantMessage =
                typeof rawDoneText === "string" && rawDoneText.trim()
                  ? rawDoneText
                  : accumulated;

              const isInterrupted = Boolean(evt.data.interrupted);
              currentToolSteps = currentToolSteps.map((step) => {
                if (step.status !== "running") return step;
                const finalized: ToolStepProgress = isInterrupted
                  ? {
                      ...step,
                      status: "proposed",
                      summary: `Awaiting approval for ${step.toolName.replace(/_/g, " ")}.`,
                    }
                  : {
                      ...step,
                      status: "succeeded",
                      summary: `Completed ${step.toolName.replace(/_/g, " ")}.`,
                    };
                upsertTimelineTool(finalized);
                return finalized;
              });

              if (
                finalAssistantMessage &&
                !accumulated.trim() &&
                !currentTimeline.some((b) => b.kind === "text")
              ) {
                appendTimelineText(finalAssistantMessage);
              }

              updateAssistantMessage(
                {
                  ...(finalAssistantMessage
                    ? { content: finalAssistantMessage }
                    : {}),
                  statusLabel: undefined,
                  activeTools: [],
                  toolSteps: currentToolSteps,
                  timeline: currentTimeline,
                  isStreaming: false,
                  ...(citations.length > 0 ? { citations } : {}),
                  ...(usage ? { usage } : {}),
                },
                finalAssistantMessage
                  ? finalAssistantMessage.slice(0, 80)
                  : undefined,
              );
            } else if (evt.event === "error") {
              const msg =
                typeof evt.data.message === "string"
                  ? evt.data.message
                  : "Failed to send";
              setNoticeBanner(msg);
              currentToolSteps = currentToolSteps.map((step) =>
                step.status === "running"
                  ? { ...step, status: "failed", summary: msg }
                  : step,
              );
              setThreads((prev) =>
                prev.map((t) =>
                  t.id === targetThreadId
                    ? t.withPatch({
                        isRunning: false,
                        messages: t.messages.map((m) =>
                          m.id === activeUserMsgId
                            ? m.withPatch({ sendError: "Failed to send" })
                            : m.id === assistantMsgId
                              ? m.withPatch({
                                  statusLabel: undefined,
                                  activeTools: [],
                                  toolSteps: currentToolSteps,
                                  isStreaming: false,
                                })
                              : m,
                        ),
                      })
                    : t,
                ),
              );
            }
          },
          abortController.signal,
        );

        setThreads((prev) =>
          prev.map((t) =>
            t.id === targetThreadId
              ? t.withPatch({
                  isRunning: false,
                  messages: t.messages.map((m) =>
                    m.id === assistantMsgId
                      ? m.withPatch({
                          statusLabel: undefined,
                          isStreaming: false,
                        })
                      : m,
                  ),
                })
              : t,
          ),
        );
      } catch (error) {
        const isAborted =
          abortController.signal.aborted ||
          (error instanceof DOMException && error.name === "AbortError") ||
          (error as { name?: string })?.name === "AbortError";

        if (isAborted) {
          if (targetThreadId) {
            setThreads((prev) =>
              prev.map((t) =>
                t.id === targetThreadId
                  ? t.withPatch({
                      isRunning: false,
                      messages: t.messages.map((m) =>
                        m.id === assistantMsgId
                          ? m.withPatch({
                              statusLabel: undefined,
                              isStreaming: false,
                            })
                          : m,
                      ),
                    })
                  : t,
              ),
            );
          }
          return;
        }

        const message =
          error instanceof AiQuotaError || error instanceof Error
            ? error.message
            : "Failed to reach Eduvia AI.";
        setNoticeBanner(message);
        if (targetThreadId) {
          setThreads((prev) =>
            prev.map((t) =>
              t.id === targetThreadId
                ? t.withPatch({
                    isRunning: false,
                    messages: t.messages.map((m) =>
                      m.id === activeUserMsgId
                        ? m.withPatch({ sendError: "Failed to send" })
                        : m.id === assistantMsgId
                          ? m.withPatch({
                              statusLabel: undefined,
                              isStreaming: false,
                            })
                          : m,
                    ),
                  })
                : t,
            ),
          );
        }
      } finally {
        if (abortControllerRef.current === abortController) {
          abortControllerRef.current = null;
        }
        sendingThreadIdRef.current = null;
        setIsSending(false);
      }
    },
    [
      createConversationMutation,
      effort,
      isSending,
      navigate,
      orgId,
      selectedContexts,
      selectedThreadId,
      setThreads,
      uiContext,
    ],
  );

  const handleStopGeneration = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    const activeId = sendingThreadIdRef.current ?? selectedThreadId;
    sendingThreadIdRef.current = null;
    setIsSending(false);
    if (!activeId) return;

    let restoredPrompt: { text: string; contexts: ContextAttachment[] } | null =
      null;

    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== activeId) return t;
        const msgs = t.messages;
        const lastMsg = msgs[msgs.length - 1];
        const prevMsg = msgs[msgs.length - 2];

        // If stopped before any assistant text streamed, undo the send and
        // restore the user prompt + contexts right back into the composer.
        if (
          lastMsg &&
          !lastMsg.isUser() &&
          lastMsg.isStreaming &&
          !lastMsg.content.trim() &&
          prevMsg?.isUser()
        ) {
          restoredPrompt = {
            text: prevMsg.content,
            contexts: prevMsg.contexts,
          };
          return t.withPatch({
            isRunning: false,
            messages: msgs.slice(0, -2),
          });
        }

        return t.withPatch({
          isRunning: false,
          messages: msgs.map((m) =>
            m.isStreaming
              ? m.withPatch({
                  statusLabel: undefined,
                  isStreaming: false,
                  toolSteps: m.toolSteps.map((step) =>
                    step.status === "running"
                      ? { ...step, status: "failed" as const }
                      : step,
                  ),
                })
              : m,
          ),
        });
      }),
    );

    if (restoredPrompt) {
      const { text, contexts } = restoredPrompt;
      setSelectedContexts(contexts);
      setRevertedDraft({ id: Date.now(), text });
    }
  }, [selectedThreadId, setThreads]);

  const handleEditMessage = useCallback(
    (threadId: string, targetMsg: AiMessage) => {
      if (isSending) {
        abortControllerRef.current?.abort();
        abortControllerRef.current = null;
        sendingThreadIdRef.current = null;
        setIsSending(false);
      }

      setThreads((prev) =>
        prev.map((t) => {
          if (t.id !== threadId) return t;
          const idx = t.messages.findIndex((m) => m.id === targetMsg.id);
          if (idx < 0) return t;
          const nextMessages = [...t.messages];
          // If an assistant reply immediately follows as the last turn, drop both
          // so editing & resending replaces that turn cleanly.
          const nextMsg = nextMessages[idx + 1];
          const removeCount =
            nextMsg && !nextMsg.isUser() && idx + 1 === nextMessages.length - 1
              ? 2
              : 1;
          nextMessages.splice(idx, removeCount);
          return t.withPatch({
            isRunning: false,
            messages: nextMessages,
          });
        }),
      );

      setSelectedContexts(targetMsg.contexts);
      setRevertedDraft({ id: Date.now(), text: targetMsg.content });
    },
    [isSending, setThreads],
  );

  const handleSpeakReply = useCallback(
    (_threadId: string, spokenText: string) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(spokenText);
      window.speechSynthesis.speak(utterance);
    },
    [],
  );

  const handleRetryMessage = useCallback(
    (_threadId: string, failedMsg: AiMessage) => {
      void sendPrompt(failedMsg.content, {
        contexts: failedMsg.contexts,
        attachments: failedMsg.attachments,
        retryClientMsgId: failedMsg.id,
        ...(failedMsg.id && !failedMsg.id.startsWith("user-")
          ? { retryMessageId: failedMsg.id }
          : {}),
      });
    },
    [sendPrompt],
  );

  const handleResumeInterrupt = useCallback(
    async (
      threadId: string,
      messageId: string,
      interruptId: string,
      decision: "approve" | "reject",
    ) => {
      if (!orgId || isSending) return;

      setIsSending(true);
      setNoticeBanner(null);
      abortControllerRef.current?.abort();
      const abortController = new AbortController();
      abortControllerRef.current = abortController;
      sendingThreadIdRef.current = threadId;

      setThreads((prev) =>
        prev.map((t) =>
          t.id === threadId
            ? t.withPatch({
                isRunning: true,
                messages: t.messages.map((m) =>
                  m.id === messageId
                    ? m.withPatch({
                        isStreaming: true,
                        statusLabel:
                          decision === "approve"
                            ? "Running approved action…"
                            : "Cancelling action…",
                        interrupts: m.interrupts.map((item) =>
                          item.interruptId === interruptId
                            ? { ...item, decisionStatus: "submitting" as const }
                            : item,
                        ),
                      })
                    : m,
                ),
              })
            : t,
        ),
      );

      let resumedContent = "";
      let didComplete = false;
      try {
        await commandCenterRepository.streamResumeTurn(
          orgId,
          threadId,
          { decision },
          (evt) => {
            if (evt.event === "status") {
              const label =
                typeof evt.data.message === "string"
                  ? evt.data.message
                  : typeof evt.data.phase === "string"
                    ? evt.data.phase
                    : undefined;
              const tools = Array.isArray(evt.data.tools)
                ? evt.data.tools.filter((t): t is string => typeof t === "string")
                : [];
              setThreads((prev) =>
                prev.map((t) =>
                  t.id === threadId
                    ? t.withPatch({
                        messages: t.messages.map((m) => {
                          if (m.id !== messageId) return m;
                          let nextSteps = m.toolSteps;
                          for (const toolName of tools) {
                            const hasRunning = nextSteps.some(
                              (s) =>
                                s.toolName === toolName &&
                                s.status === "running",
                            );
                            if (!hasRunning) {
                              nextSteps = [
                                ...nextSteps,
                                {
                                  id: `${toolName}-${nextSteps.length}`,
                                  toolName,
                                  status: "running" as const,
                                  summary: `Calling ${toolName.replace(/_/g, " ")}…`,
                                },
                              ];
                            }
                          }
                          return m.withPatch({
                            ...(label ? { statusLabel: label } : {}),
                            toolSteps: nextSteps,
                          });
                        }),
                      })
                    : t,
                ),
              );
            } else if (evt.event === "tool") {
              const toolName = String(
                evt.data.toolName ?? evt.data.tool_name ?? "tool",
              );
              const rawStatus = String(evt.data.status ?? "succeeded");
              const nextStatus: "succeeded" | "failed" =
                rawStatus === "failed" ||
                rawStatus === "error" ||
                rawStatus === "denied" ||
                rawStatus === "invalid_arguments" ||
                rawStatus === "unavailable"
                  ? "failed"
                  : "succeeded";
              const execId =
                typeof evt.data.execution_id === "string" &&
                evt.data.execution_id
                  ? evt.data.execution_id
                  : typeof evt.data.executionId === "string" &&
                      evt.data.executionId
                    ? evt.data.executionId
                    : undefined;
              const summary =
                typeof evt.data.summary === "string"
                  ? evt.data.summary
                  : undefined;
              setThreads((prev) =>
                prev.map((t) =>
                  t.id === threadId
                    ? t.withPatch({
                        messages: t.messages.map((m) => {
                          if (m.id !== messageId) return m;
                          const idx = m.toolSteps.findIndex(
                            (s) =>
                              (execId && s.id === execId) ||
                              (s.toolName === toolName &&
                                (s.status === "running" ||
                                  s.status === "proposed")),
                          );
                          const updatedStep: ToolStepProgress =
                            idx >= 0
                              ? {
                                  ...m.toolSteps[idx],
                                  id: execId ?? m.toolSteps[idx].id,
                                  status: nextStatus,
                                  ...(summary ? { summary } : {}),
                                }
                              : {
                                  id: execId ?? `${toolName}-${m.toolSteps.length}`,
                                  toolName,
                                  status: nextStatus,
                                  ...(summary ? { summary } : {}),
                                };
                          const nextSteps =
                            idx >= 0
                              ? m.toolSteps.map((s, i) =>
                                  i === idx ? updatedStep : s,
                                )
                              : [...m.toolSteps, updatedStep];
                          const tlIdx = m.timeline.findIndex(
                            (b) =>
                              b.kind === "tool" &&
                              ((execId && b.step.id === execId) ||
                                (b.step.toolName === toolName &&
                                  (b.step.status === "running" ||
                                    b.step.status === "proposed"))),
                          );
                          const nextTimeline: AiTimelineBlock[] =
                            tlIdx >= 0
                              ? m.timeline.map((b, i) =>
                                  i === tlIdx
                                    ? {
                                        id: updatedStep.id,
                                        kind: "tool",
                                        step: updatedStep,
                                      }
                                    : b,
                                )
                              : [
                                  ...m.timeline,
                                  {
                                    id: updatedStep.id,
                                    kind: "tool",
                                    step: updatedStep,
                                  },
                                ];
                          return m.withPatch({
                            toolSteps: nextSteps,
                            timeline: nextTimeline,
                          });
                        }),
                      })
                    : t,
                ),
              );
            } else if (evt.event === "delta") {
              const delta =
                typeof evt.data.delta === "string"
                  ? evt.data.delta
                  : typeof evt.data.text === "string"
                    ? evt.data.text
                    : "";
              if (!delta) return;
              resumedContent += delta;
              setThreads((prev) =>
                prev.map((t) =>
                  t.id === threadId
                    ? t.withPatch({
                        preview: resumedContent.slice(0, 80),
                        messages: t.messages.map((m) => {
                          if (m.id !== messageId) return m;
                          const cleanedTimeline = m.timeline.filter(
                            (b) =>
                              !(
                                b.kind === "text" &&
                                b.content.trim() ===
                                  "Approval required before executing the requested Eduvia action."
                              ),
                          );
                          const last =
                            cleanedTimeline[cleanedTimeline.length - 1];
                          const nextTimeline: AiTimelineBlock[] =
                            last && last.kind === "text"
                              ? [
                                  ...cleanedTimeline.slice(0, -1),
                                  { ...last, content: last.content + delta },
                                ]
                              : [
                                  ...cleanedTimeline,
                                  {
                                    id: `text-${cleanedTimeline.length}`,
                                    kind: "text",
                                    content: delta,
                                  },
                                ];
                          return m.withPatch({
                            content: resumedContent,
                            timeline: nextTimeline,
                            statusLabel: undefined,
                            interrupts: m.interrupts.map((item) =>
                              item.interruptId === interruptId
                                ? {
                                    ...item,
                                    decisionStatus:
                                      decision === "approve"
                                        ? ("approved" as const)
                                        : ("rejected" as const),
                                  }
                                : item,
                            ),
                          });
                        }),
                      })
                    : t,
                ),
              );
            } else if (evt.event === "done") {
              didComplete = true;
              const usage = parseTurnUsage(evt.data.usage);
              const rawDoneText =
                evt.data.assistant_message ?? evt.data.assistantMessage;
              const finalAssistantMessage =
                typeof rawDoneText === "string" && rawDoneText.trim()
                  ? rawDoneText
                  : resumedContent;
              setThreads((prev) =>
                prev.map((t) =>
                  t.id === threadId
                    ? t.withPatch({
                        isRunning: false,
                        ...(finalAssistantMessage
                          ? { preview: finalAssistantMessage.slice(0, 80) }
                          : {}),
                        messages: t.messages.map((m) =>
                          m.id === messageId
                            ? m.withPatch({
                                ...(finalAssistantMessage
                                  ? { content: finalAssistantMessage }
                                  : {}),
                                statusLabel: undefined,
                                isStreaming: false,
                                ...(usage ? { usage } : {}),
                                toolSteps: m.toolSteps.map((step) =>
                                  step.status === "running"
                                    ? { ...step, status: "succeeded" as const }
                                    : step,
                                ),
                                interrupts: m.interrupts.map((item) =>
                                  item.interruptId === interruptId
                                    ? {
                                        ...item,
                                        decisionStatus:
                                          decision === "approve"
                                            ? ("approved" as const)
                                            : ("rejected" as const),
                                      }
                                    : item,
                                ),
                              })
                            : m,
                        ),
                      })
                    : t,
                ),
              );
            } else if (evt.event === "error") {
              didComplete = true;
              const msg =
                typeof evt.data.message === "string"
                  ? evt.data.message
                  : "Failed to resume action.";
              setNoticeBanner(msg);
              setThreads((prev) =>
                prev.map((t) =>
                  t.id === threadId
                    ? t.withPatch({
                        isRunning: false,
                        messages: t.messages.map((m) =>
                          m.id === messageId
                            ? m.withPatch({
                                statusLabel: undefined,
                                isStreaming: false,
                                toolSteps: m.toolSteps.map((step) =>
                                  step.status === "running"
                                    ? { ...step, status: "failed" as const }
                                    : step,
                                ),
                              })
                            : m,
                        ),
                      })
                    : t,
                ),
              );
            }
          },
          abortController.signal,
        );
      } catch (error) {
        didComplete = true;
        if ((error as { name?: string })?.name !== "AbortError") {
          setNoticeBanner(
            error instanceof Error
              ? error.message
              : "Failed to resume action.",
          );
        }
        setThreads((prev) =>
          prev.map((t) =>
            t.id === threadId
              ? t.withPatch({
                  isRunning: false,
                  messages: t.messages.map((m) =>
                    m.id === messageId
                      ? m.withPatch({
                          statusLabel: undefined,
                          isStreaming: false,
                          toolSteps: m.toolSteps.map((step) =>
                            step.status === "running"
                              ? { ...step, status: "failed" as const }
                              : step,
                          ),
                          interrupts: m.interrupts.map((item) =>
                            item.interruptId === interruptId
                              ? { ...item, decisionStatus: "pending" as const }
                              : item,
                          ),
                        })
                      : m,
                  ),
                })
              : t,
          ),
        );
      } finally {
        if (!didComplete) {
          setThreads((prev) =>
            prev.map((t) =>
              t.id === threadId
                ? t.withPatch({
                    isRunning: false,
                    messages: t.messages.map((m) =>
                      m.id === messageId
                        ? m.withPatch({
                            statusLabel: undefined,
                            isStreaming: false,
                            toolSteps: m.toolSteps.map((step) =>
                              step.status === "running"
                                ? { ...step, status: "succeeded" as const }
                                : step,
                            ),
                          })
                        : m,
                    ),
                  })
                : t,
            ),
          );
        }
        if (abortControllerRef.current === abortController) {
          abortControllerRef.current = null;
        }
        sendingThreadIdRef.current = null;
        setIsSending(false);
      }
    },
    [isSending, orgId, setThreads],
  );

  return {
    orgId,
    userRole,
    firstName,
    userInitials,
    uiContext,
    conversationId,
    rememberedThreadId,
    selectedThreadId,
    threads,
    activeThread,
    isLoadingThread,
    effort,
    setEffort,
    selectedContexts,
    contextUsage,
    isSending,
    noticeBanner,
    setNoticeBanner,
    revertedDraft,
    handleSelectThread,
    handleNewSession,
    handleDeleteThread,
    handleTogglePin,
    handleToggleContext,
    sendPrompt,
    handleStopGeneration,
    handleSpeakReply,
    handleRetryMessage,
    handleEditMessage,
    handleResumeInterrupt,
  };
}
