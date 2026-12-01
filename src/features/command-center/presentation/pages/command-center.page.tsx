import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, PanelRightOpen } from "lucide-react";
import { MainHeaderTailPortal } from "@/app/shell/main/header/main-header-slot";
import {
  AiQuotaError,
  teacherAiApi,
  useUiContext,
  useVoiceDictation,
} from "@/features/ai";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import {
  sessionStore,
  useRememberedCommandCenterThread,
  useTeacherPlansDialog,
  workspaceRouteMemoryStore,
} from "@/shared/store";
import { Button } from "@/shared/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/shared/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import {
  commandCenterCacheStore,
  useCommandCenterThreads,
} from "../../model/command-center-cache";
import { getPromptsForRole } from "../../model/command-center.mock";
import type {
  CommandMessage,
  CommandMode,
  CommandThread,
  ContextAttachment,
  QuickCommandPrompt,
  ToolStepProgress,
} from "../../model/command-center.types";
import { CommandCenterComposer } from "../components/command-center-composer";
import {
  CommandCenterHistory,
  type SessionFilterTab,
} from "../components/command-center-history";
import { CommandCenterThreadView } from "../components/command-center-thread";

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  return `${Math.floor(diffHr / 24)}d`;
}

function createThreadRecord(input: {
  id: string;
  title: string;
  kind: CommandMode;
  updatedAt: string;
  contexts?: ContextAttachment[];
  isRunning?: boolean;
}): CommandThread {
  return {
    id: input.id,
    title: input.title,
    subtitle: input.kind === "orchestrate" ? "Orchestration" : "Eduvia AI",
    kind: input.kind,
    accent: input.kind === "orchestrate" ? "amber" : "emerald",
    iconKind: input.kind === "orchestrate" ? "workflow" : "book",
    preview: input.title,
    updatedAt: formatRelativeTime(input.updatedAt),
    isRunning: input.isRunning,
    contexts: input.contexts ?? [],
    messages: [],
  };
}

export function CommandCenterPage() {
  const currentUser = sessionStore((state) => state.currentUser);
  const orgId = currentUser?.activeOrganization?.id;
  const userRole = currentUser?.user.userType ?? "teacher";
  const firstName = currentUser?.user.firstName;
  const userInitials = useMemo(() => {
    const f = currentUser?.user.firstName?.[0] ?? "E";
    const l = currentUser?.user.lastName?.[0] ?? "D";
    return `${f}${l}`.toUpperCase();
  }, [currentUser?.user.firstName, currentUser?.user.lastName]);

  const quickPrompts = useMemo(() => getPromptsForRole(userRole), [userRole]);
  const uiContext = useUiContext();

  const { conversationId } = useParams<{ conversationId?: string }>();
  const navigate = useNavigate();
  const rememberedThreadId = useRememberedCommandCenterThread(orgId);
  const selectedThreadId = conversationId ?? null;

  const threads = useCommandCenterThreads(orgId);
  const setThreads = useCallback(
    (
      updater: CommandThread[] | ((prev: CommandThread[]) => CommandThread[]),
    ) => {
      if (!orgId) return;
      commandCenterCacheStore.getState().setThreads(orgId, updater);
    },
    [orgId],
  );
  const [isLoadingThread, setIsLoadingThread] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const skipNextUrlLoadRef = useRef<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<SessionFilterTab>("all");

  const [draft, setDraft] = useState("");
  const [mode, setMode] = useState<CommandMode>("discuss");
  const [selectedContexts, setSelectedContexts] = useState<ContextAttachment[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [canUseOrchestration, setCanUseOrchestration] = useState(false);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);

  const {
    isDictating: isVoiceActive,
    audioLevels,
    startDictation,
    stopDictation,
  } = useVoiceDictation();
  const draftBeforeDictationRef = useRef("");
  const abortControllerRef = useRef<AbortController | null>(null);
  const sendingThreadIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!orgId) return;

    void teacherAiApi
      .getEntitlements(orgId)
      .then((res) => {
        setCanUseOrchestration(res.canUseOrchestration);
        if (!res.canUseOrchestration) {
          setMode("discuss");
        }
      })
      .catch(() => {
        setCanUseOrchestration(false);
      });

    void teacherAiApi
      .listConversations(orgId, 30, 0)
      .then((res) => {
        const mapped: CommandThread[] = (res.items ?? []).map((conv) =>
          createThreadRecord({
            id: conv.id,
            title: conv.title || "New conversation",
            kind: "discuss",
            updatedAt: conv.updatedAt,
          }),
        );
        setThreads((prev) => {
          const prevById = new Map(prev.map((t) => [t.id, t]));
          const nextList = mapped.map((conv) => {
            const existing = prevById.get(conv.id);
            return existing
              ? {
                  ...conv,
                  messages: existing.messages,
                  pinned: existing.pinned,
                  isRunning: existing.isRunning,
                }
              : conv;
          });
          for (const existing of prev) {
            if (!nextList.some((c) => c.id === existing.id)) {
              nextList.unshift(existing);
            }
          }
          return nextList;
        });
      })
      .catch(() => {
        setThreads((prev) => prev);
      });
  }, [orgId, setThreads]);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === selectedThreadId) ?? null,
    [selectedThreadId, threads],
  );

  const loadThreadDetail = useCallback(
    async (threadId: string) => {
      if (!orgId) return;
      const cachedThread = commandCenterCacheStore
        .getState()
        .threadsByOrg[orgId]?.find((t) => t.id === threadId);
      if (!cachedThread || cachedThread.messages.length === 0) {
        setIsLoadingThread(true);
      }
      try {
        const detail = await teacherAiApi.getConversation(orgId, threadId);
        const rawMessages = detail.messages ?? [];
        const isThreadCurrentlySending =
          sendingThreadIdRef.current === threadId;
        const mappedMessages: CommandMessage[] = rawMessages.map((m, idx) => {
          const role =
            m.role === "user" || m.role === "teacher" ? "user" : "assistant";
          const isTrailingUnansweredPrompt =
            role === "user" &&
            idx === rawMessages.length - 1 &&
            !isThreadCurrentlySending;

          return {
            id: m.id,
            role,
            mode,
            content: m.content,
            timestamp: new Date(m.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
            contexts: [],
            ...(isTrailingUnansweredPrompt
              ? { sendError: "Failed to send" }
              : {}),
          };
        });
        setThreads((prev) => {
          const exists = prev.some((t) => t.id === threadId);
          if (exists) {
            return prev.map((t) =>
              t.id === threadId
                ? {
                    ...t,
                    title: detail.title || t.title,
                    messages: mappedMessages,
                  }
                : t,
            );
          }
          return [
            {
              ...createThreadRecord({
                id: detail.id,
                title: detail.title || "Conversation",
                kind: mode,
                updatedAt: detail.updatedAt,
              }),
              messages: mappedMessages,
            },
            ...prev,
          ];
        });
      } catch (error) {
        const status = (error as { response?: { status?: number } })?.response?.status;
        if (status === 404) {
          workspaceRouteMemoryStore.getState().setCommandCenterThread(orgId, null);
          setThreads((prev) => prev.filter((t) => t.id !== threadId));
          if (conversationId === threadId) {
            navigate(APP_ROUTES.COMMAND_CENTER, { replace: true });
          }
        }
      } finally {
        setIsLoadingThread(false);
      }
    },
    [conversationId, mode, navigate, orgId, setThreads],
  );

  // Persist active conversation in current session memory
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

  const handleSelectThread = (threadId: string) => {
    if (orgId) {
      workspaceRouteMemoryStore.getState().setCommandCenterThread(orgId, threadId);
    }
    navigate(`${APP_ROUTES.COMMAND_CENTER}/${threadId}`);
  };

  const handleNewSession = () => {
    if (orgId) {
      workspaceRouteMemoryStore.getState().setCommandCenterThread(orgId, null);
    }
    navigate(APP_ROUTES.COMMAND_CENTER);
    setDraft("");
    setNoticeBanner(null);
  };

  const handleDeleteThread = async (threadId: string) => {
    if (!orgId) return;
    setThreads((prev) => prev.filter((t) => t.id !== threadId));
    if (rememberedThreadId === threadId) {
      workspaceRouteMemoryStore.getState().setCommandCenterThread(orgId, null);
    }
    if (selectedThreadId === threadId) {
      navigate(APP_ROUTES.COMMAND_CENTER, { replace: true });
    }
    try {
      await teacherAiApi.deleteConversation(orgId, threadId);
    } catch {
      // Non-fatal
    }
  };

  const handleTogglePin = (threadId: string) => {
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, pinned: !t.pinned } : t)),
    );
  };

  const handleModeChange = (nextMode: CommandMode) => {
    if (nextMode === "orchestrate" && !canUseOrchestration) {
      setNoticeBanner(
        "AI orchestration requires a paid subscription plan. On the Free plan you can ask general Eduvia questions using low-tier models.",
      );
      return;
    }
    setNoticeBanner(null);
    setMode(nextMode);
  };

  const handleToggleContext = (ctx: ContextAttachment) => {
    setSelectedContexts((prev) =>
      prev.some((c) => c.id === ctx.id)
        ? prev.filter((c) => c.id !== ctx.id)
        : [...prev, ctx],
    );
  };

  const sendPrompt = useCallback(
    async (
      promptText: string,
      options?: { retryMessageId?: string; retryClientMsgId?: string },
    ) => {
      const trimmed = promptText.trim();
      if (!trimmed || !orgId || isSending) return;

      setIsSending(true);
      setNoticeBanner(null);
      abortControllerRef.current?.abort();
      const abortController = new AbortController();
      abortControllerRef.current = abortController;
      let targetThreadId = selectedThreadId;
      sendingThreadIdRef.current = targetThreadId;
      let activeUserMsgId = options?.retryClientMsgId ?? `user-${Date.now()}`;
      const isRetry = Boolean(options?.retryMessageId || options?.retryClientMsgId);
      const assistantMsgId = `assistant-${Date.now() + 1}`;

      try {
        if (!targetThreadId) {
          const title = trimmed.slice(0, 60);
          const created = await teacherAiApi.createConversation(orgId, title);
          targetThreadId = created.id;
          sendingThreadIdRef.current = created.id;
          const newThread = createThreadRecord({
            id: created.id,
            title: created.title || title,
            kind: mode,
            updatedAt: created.updatedAt,
            contexts: selectedContexts,
            isRunning: true,
          });
          skipNextUrlLoadRef.current = created.id;
          setThreads((prev) => [newThread, ...prev]);
          workspaceRouteMemoryStore.getState().setCommandCenterThread(orgId, created.id);
          navigate(`${APP_ROUTES.COMMAND_CENTER}/${created.id}`, {
            replace: true,
          });
        }

        const nowLabel = new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });

        setThreads((prev) =>
          prev.map((t) =>
            t.id === targetThreadId
              ? {
                  ...t,
                  isRunning: true,
                  updatedAt: formatRelativeTime(new Date().toISOString()),
                  messages: isRetry
                    ? [
                        ...t.messages.map((m) =>
                          m.id === activeUserMsgId
                            ? { ...m, sendError: undefined }
                            : m,
                        ),
                        {
                          id: assistantMsgId,
                          role: "assistant",
                          mode,
                          content: "",
                          timestamp: nowLabel,
                          statusLabel: "Retrying request…",
                          activeTools: [],
                          toolSteps: [],
                          isStreaming: true,
                        },
                      ]
                    : [
                        ...t.messages,
                        {
                          id: activeUserMsgId,
                          role: "user",
                          mode,
                          content: trimmed,
                          timestamp: nowLabel,
                          contexts: selectedContexts,
                        },
                        {
                          id: assistantMsgId,
                          role: "assistant",
                          mode,
                          content: "",
                          timestamp: nowLabel,
                          statusLabel: "Understanding your request…",
                          activeTools: [],
                          toolSteps: [],
                          isStreaming: true,
                        },
                      ],
                }
              : t,
          ),
        );

        let accumulated = "";
        let currentStatus: string | undefined = isRetry
          ? "Retrying request…"
          : "Understanding your request…";
        let currentTools: string[] = [];
        let currentToolSteps: ToolStepProgress[] = [];

        const updateAssistantMessage = (
          patch: Partial<CommandMessage>,
          preview?: string,
        ) => {
          setThreads((prev) =>
            prev.map((t) =>
              t.id === targetThreadId
                ? {
                    ...t,
                    ...(preview !== undefined ? { preview } : {}),
                    messages: t.messages.map((m) =>
                      m.id === assistantMsgId ? { ...m, ...patch } : m,
                    ),
                  }
                : t,
            ),
          );
        };

        await teacherAiApi.streamMessage(
          orgId,
          targetThreadId,
          {
            message: trimmed,
            uiContext: {
              ...uiContext,
              surface: "command_center",
            } as typeof uiContext & { surface: string },
            metadata: {
              mode,
              contexts: selectedContexts.map((c) => c.label),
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
                      ? {
                          ...t,
                          messages: t.messages.map((m) =>
                            m.id === prevClientId ? { ...m, id: serverMsgId } : m,
                          ),
                        }
                      : t,
                  ),
                );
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
                    currentToolSteps = [
                      ...currentToolSteps,
                      {
                        id: `${toolName}-${currentToolSteps.length}`,
                        toolName,
                        status: "running",
                        summary: `Calling ${toolName.replace(/_/g, " ")}…`,
                      },
                    ];
                  }
                }
              }
              currentStatus = nextStatus;
              updateAssistantMessage({
                statusLabel: currentStatus,
                activeTools: currentTools,
                toolSteps: currentToolSteps,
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
                if (matchIdx >= 0) {
                  currentToolSteps = currentToolSteps.map((s, idx) =>
                    idx === matchIdx
                      ? {
                          ...s,
                          id: stepId,
                          status: normalizedStatus,
                          ...(summary ? { summary } : {}),
                        }
                      : s,
                  );
                } else {
                  currentToolSteps = [
                    ...currentToolSteps,
                    {
                      id: stepId,
                      toolName,
                      status: normalizedStatus,
                      summary,
                    },
                  ];
                }

                currentTools = currentToolSteps
                  .filter((s) => s.status === "running")
                  .map((s) => s.toolName);
                updateAssistantMessage({
                  activeTools: currentTools,
                  toolSteps: currentToolSteps,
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
              currentStatus = undefined;
              updateAssistantMessage(
                {
                  content: accumulated,
                  statusLabel: undefined,
                },
                accumulated.slice(0, 80),
              );
            } else if (evt.event === "done") {
              currentStatus = undefined;
              updateAssistantMessage({
                statusLabel: undefined,
                activeTools: [],
                isStreaming: false,
              });
            } else if (evt.event === "error") {
              const msg =
                typeof evt.data.message === "string"
                  ? evt.data.message
                  : "Failed to send";
              setNoticeBanner(msg);
              setThreads((prev) =>
                prev.map((t) =>
                  t.id === targetThreadId
                    ? {
                        ...t,
                        messages: t.messages.map((m) =>
                          m.id === activeUserMsgId
                            ? { ...m, sendError: "Failed to send" }
                            : m.id === assistantMsgId
                              ? { ...m, statusLabel: undefined, isStreaming: false }
                              : m,
                        ),
                      }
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
              ? {
                  ...t,
                  isRunning: false,
                  messages: t.messages.map((m) =>
                    m.id === assistantMsgId
                      ? { ...m, statusLabel: undefined, isStreaming: false }
                      : m,
                  ),
                }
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
                  ? {
                      ...t,
                      isRunning: false,
                      messages: t.messages.map((m) =>
                        m.id === assistantMsgId
                          ? {
                              ...m,
                              statusLabel: undefined,
                              isStreaming: false,
                            }
                          : m,
                      ),
                    }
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
                ? {
                    ...t,
                    isRunning: false,
                    messages: t.messages.map((m) =>
                      m.id === activeUserMsgId
                        ? { ...m, sendError: "Failed to send" }
                        : m.id === assistantMsgId
                          ? {
                              ...m,
                              statusLabel: undefined,
                              isStreaming: false,
                            }
                          : m,
                    ),
                  }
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
    [isSending, mode, navigate, orgId, selectedContexts, selectedThreadId, setThreads, uiContext],
  );

  const handleStopGeneration = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    const activeId = sendingThreadIdRef.current ?? selectedThreadId;
    sendingThreadIdRef.current = null;
    setIsSending(false);
    if (!activeId) return;
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeId
          ? {
              ...t,
              isRunning: false,
              messages: t.messages.map((m) =>
                m.isStreaming
                  ? { ...m, statusLabel: undefined, isStreaming: false }
                  : m,
              ),
            }
          : t,
      ),
    );
  }, [selectedThreadId, setThreads]);

  const handleSend = () => {
    if (!draft.trim()) return;
    const text = draft;
    setDraft("");
    void sendPrompt(text);
  };

  const handleToggleVoice = async () => {
    if (!orgId) return;
    if (isVoiceActive) {
      stopDictation();
      return;
    }

    const baseDraft = draft.trimEnd();
    draftBeforeDictationRef.current = baseDraft;
    setNoticeBanner(null);

    await startDictation({
      orgId,
      draftPrefix: baseDraft,
      contextHints: [
        uiContext.currentRoute,
        uiContext.currentViewId,
        ...selectedContexts.map((c) => c.label),
      ],
      onTranscriptUpdate: (transcript) => {
        const cleanTranscript = transcript.trim();
        if (!cleanTranscript) return;
        const prefix = draftBeforeDictationRef.current;
        setDraft(prefix ? `${prefix} ${cleanTranscript}` : cleanTranscript);
      },
      onError: (msg) => {
        setNoticeBanner(msg);
      },
    });
  };

  const handleSelectPrompt = (
    prompt: QuickCommandPrompt,
    runImmediately: boolean,
  ) => {
    if (runImmediately) {
      void sendPrompt(prompt.prompt);
    } else {
      setDraft(prompt.prompt);
    }
  };

  const handleSpeakReply = (_threadId: string, spokenText: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(spokenText);
    window.speechSynthesis.speak(utterance);
  };

  const handleRetryMessage = (_threadId: string, failedMsg: CommandMessage) => {
    void sendPrompt(failedMsg.content, {
      retryClientMsgId: failedMsg.id,
      ...(failedMsg.id && !failedMsg.id.startsWith("user-")
        ? { retryMessageId: failedMsg.id }
        : {}),
    });
  };

  if (!conversationId && orgId && rememberedThreadId) {
    return (
      <Navigate
        to={`${APP_ROUTES.COMMAND_CENTER}/${rememberedThreadId}`}
        replace
      />
    );
  }

  return (
    <div className="relative flex h-full min-h-0 w-full overflow-hidden bg-background">
      {/* Header Drawer Trigger for Chat List (rendered after Notifications at tail end) */}
      <MainHeaderTailPortal>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => setIsHistoryOpen((open) => !open)}
                aria-label="Open chat list"
                className="size-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60"
              />
            }
          >
            <PanelRightOpen className="size-4" />
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p className="text-xs">Chat list</p>
          </TooltipContent>
        </Tooltip>
      </MainHeaderTailPortal>

      {/* Main Command Center Conversation Area */}
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        {noticeBanner && (
          <div className="mx-4 mt-3 flex items-center justify-between gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-4 shrink-0 text-amber-500" />
              <span>{noticeBanner}</span>
            </div>
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => useTeacherPlansDialog.getState().open()}
            >
              Upgrade plan
            </Button>
          </div>
        )}

        <CommandCenterThreadView
          thread={activeThread}
          isLoadingThread={Boolean(
            selectedThreadId &&
              isLoadingThread &&
              (!activeThread || activeThread.messages.length === 0),
          )}
          firstName={firstName}
          userInitials={userInitials}
          quickPrompts={quickPrompts}
          onNewSession={handleNewSession}
          onTriggerVoice={() => void handleToggleVoice()}
          onSelectPrompt={handleSelectPrompt}
          onResumeOrchestration={() => undefined}
          onSpeakReply={handleSpeakReply}
          onRetryMessage={handleRetryMessage}
        />

        <CommandCenterComposer
          draft={draft}
          mode={mode}
          selectedContexts={selectedContexts}
          isVoiceActive={isVoiceActive}
          audioLevels={audioLevels}
          isGenerating={isSending}
          onDraftChange={setDraft}
          onModeChange={handleModeChange}
          onToggleContext={handleToggleContext}
          onSend={handleSend}
          onStop={handleStopGeneration}
          onTriggerVoiceSimulation={() => void handleToggleVoice()}
        />
      </div>

      {/* Right-Side Shadcn Sheet Drawer for Chat History */}
      <Sheet open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
        <SheetContent
          side="right"
          showCloseButton={false}
          className="w-80 sm:max-w-sm p-0 gap-0"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>AI Conversations</SheetTitle>
            <SheetDescription>
              Browse, search, pin, or start AI conversations.
            </SheetDescription>
          </SheetHeader>
          <CommandCenterHistory
            threads={threads}
            selectedThreadId={selectedThreadId}
            activeFilter={activeFilter}
            searchQuery={searchQuery}
            onFilterChange={setActiveFilter}
            onSearchChange={setSearchQuery}
            onSelectThread={(id) => {
              handleSelectThread(id);
              setIsHistoryOpen(false);
            }}
            onNewSession={() => {
              handleNewSession();
              setIsHistoryOpen(false);
            }}
            onCollapsePanel={() => setIsHistoryOpen(false)}
            onTogglePin={handleTogglePin}
            onDeleteThread={(id) => void handleDeleteThread(id)}
          />
        </SheetContent>
      </Sheet>
    </div>
  );
}
