import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Clock,
  Mic,
  MicOff,
  Plus,
  Send,
  Settings2,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { aiDrawerStore, sessionStore, useTeacherPlansDialog } from '@/shared/store';
import { useUiContext } from '../../application/hooks/use-ui-context';
import { useVoiceDictation } from '../../application/hooks/use-voice-dictation';
import type {
  AiActionProposal,
  AiConversationSummary,
  AiDeepLinkAction,
  AiDelegationMode,
  AiMessage,
  AiTeacherDelegationPolicy,
} from '../../domain/ai.types';
import { AiQuotaError, teacherAiApi } from '../../infrastructure/rest/teacher-ai.api';
import { AiMarkdown } from './ai-markdown';
import { TokenUsagePopover } from './token-usage-popover';
import { useSmoothedStream } from './use-smoothed-stream';

function formatCountdown(expiresAt: string): string {
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (Number.isNaN(diffMs) || diffMs <= 0) return 'Expired';
  const totalSec = Math.floor(diffMs / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

export function GlobalAiDrawer() {
  const navigate = useNavigate();
  const isOpen = aiDrawerStore((s) => s.isOpen);
  const activeConversationId = aiDrawerStore((s) => s.activeConversationId);
  const close = aiDrawerStore((s) => s.close);
  const setActiveConversationId = aiDrawerStore((s) => s.setActiveConversationId);

  const orgId = sessionStore((s) => s.currentUser?.activeOrganization?.id);
  const userType = sessionStore((s) => s.currentUser?.user.userType);
  const uiContext = useUiContext();

  const [conversations, setConversations] = useState<AiConversationSummary[]>([]);
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [proposals, setProposals] = useState<AiActionProposal[]>([]);
  const [policies, setPolicies] = useState<AiTeacherDelegationPolicy[]>([]);
  const [showPolicies, setShowPolicies] = useState(false);

  const [input, setInput] = useState('');
  const [streamingText, setStreamingText] = useState('');
  const [statusLabel, setStatusLabel] = useState<string | null>(null);
  const [activeTools, setActiveTools] = useState<string[]>([]);
  const [streamActions, setStreamActions] = useState<AiDeepLinkAction[]>([]);
  const [isSending, setIsSending] = useState(false);
  const {
    isDictating: isRecording,
    startDictation,
    stopDictation,
  } = useVoiceDictation();
  const inputBeforeDictationRef = useRef('');
  const [quotaError, setQuotaError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [canUseOrchestration, setCanUseOrchestration] = useState<boolean>(true);
  const [, setTick] = useState(0);
  const smoothedStreamingText = useSmoothedStream(
    streamingText,
    isSending && Boolean(streamingText),
  );

  const abortRef = useRef<AbortController | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  // Tick every second while any pending proposal is visible for countdowns.
  useEffect(() => {
    if (!isOpen || !proposals.some((p) => p.status === 'pending')) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [isOpen, proposals]);

  const loadConversationDetail = useCallback(async () => {
    if (!orgId || !activeConversationId) {
      return;
    }
    try {
      const detail = await teacherAiApi.getConversation(orgId, activeConversationId);
      setMessages(detail.messages ?? []);
      setProposals(detail.pendingProposals ?? []);
    } catch {
      setMessages([]);
    }
  }, [activeConversationId, orgId]);

  useEffect(() => {
    if (!isOpen || !orgId) return;
    let cancelled = false;
    void teacherAiApi
      .listConversations(orgId, 20, 0)
      .then((res) => {
        if (cancelled) return;
        setConversations(res.items ?? []);
        if (!activeConversationId && res.items?.[0]?.id) {
          setActiveConversationId(res.items[0].id);
        }
      })
      .catch(() => undefined);
    void teacherAiApi
      .getEntitlements(orgId)
      .then((res) => {
        if (!cancelled) setCanUseOrchestration(res.canUseOrchestration);
      })
      .catch(() => {
        if (!cancelled) setCanUseOrchestration(true);
      });
    return () => {
      cancelled = true;
    };
  }, [activeConversationId, isOpen, orgId, setActiveConversationId]);

  useEffect(() => {
    if (!isOpen || !orgId) return;
    if (!activeConversationId) {
      return;
    }
    let cancelled = false;
    void teacherAiApi
      .getConversation(orgId, activeConversationId)
      .then((detail) => {
        if (cancelled) return;
        setMessages(detail.messages ?? []);
        setProposals(detail.pendingProposals ?? []);
      })
      .catch(() => {
        if (!cancelled) setMessages([]);
      });
    return () => {
      cancelled = true;
    };
  }, [activeConversationId, isOpen, orgId]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingText, proposals, streamActions]);

  const ensureConversation = async (): Promise<string> => {
    if (!orgId) throw new Error('Select an active organization first.');
    if (activeConversationId) return activeConversationId;
    const created = await teacherAiApi.createConversation(orgId);
    setConversations((prev) => [created, ...prev]);
    setActiveConversationId(created.id);
    return created.id;
  };

  const handleNewConversation = async () => {
    if (!orgId) return;
    const created = await teacherAiApi.createConversation(orgId);
    setConversations((prev) => [created, ...prev]);
    setActiveConversationId(created.id);
    setMessages([]);
    setProposals([]);
    setStreamActions([]);
    setStreamingText('');
    setErrorMessage(null);
  };

  const handleSendText = async () => {
    const trimmed = input.trim();
    if (!trimmed || !orgId || isSending) return;

    setInput('');
    setIsSending(true);
    setQuotaError(null);
    setErrorMessage(null);
    setStreamingText('');
    setActiveTools([]);
    setStreamActions([]);
    setStatusLabel('Thinking…');

    try {
      const convId = await ensureConversation();
      const optimisticUserMsg: AiMessage = {
        id: `local-${Date.now()}`,
        conversationId: convId,
        role: 'user',
        content: trimmed,
        inputMode: 'text',
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, optimisticUserMsg]);

      const controller = new AbortController();
      abortRef.current = controller;
      let accumulated = '';
      const collectedActions: AiDeepLinkAction[] = [];

      await teacherAiApi.streamMessage(
        orgId,
        convId,
        {
          message: trimmed,
          uiContext: { ...uiContext, surface: 'global_drawer' } as typeof uiContext & {
            surface: string;
          },
        },
        (evt) => {
          if (evt.event === 'status') {
            setStatusLabel(
              typeof evt.data.message === 'string'
                ? evt.data.message
                : typeof evt.data.status === 'string'
                  ? evt.data.status
                  : 'Working…',
            );
          } else if (evt.event === 'delta') {
            const delta =
              typeof evt.data.delta === 'string'
                ? evt.data.delta
                : typeof evt.data.text === 'string'
                  ? evt.data.text
                  : '';
            if (delta) {
              accumulated += delta;
              setStreamingText(accumulated);
            }
          } else if (evt.event === 'tool') {
            const toolName =
              typeof evt.data.toolName === 'string'
                ? evt.data.toolName
                : typeof evt.data.name === 'string'
                  ? evt.data.name
                  : null;
            if (toolName) {
              setActiveTools((prev) =>
                prev.includes(toolName) ? prev : [...prev, toolName],
              );
            }
          } else if (evt.event === 'proposal' && evt.data.proposal) {
            const p = evt.data.proposal as AiActionProposal;
            setProposals((prev) =>
              prev.some((item) => item.id === p.id) ? prev : [p, ...prev],
            );
          } else if (evt.event === 'ui_action') {
            const action = (evt.data.action ?? evt.data) as AiDeepLinkAction;
            if (action?.label) {
              collectedActions.push(action);
              setStreamActions([...collectedActions]);
            }
          } else if (evt.event === 'error') {
            setErrorMessage(
              typeof evt.data.message === 'string'
                ? evt.data.message
                : 'AI assistant encountered an error.',
            );
          }
        },
        controller.signal,
      );

      setStreamingText('');
      setStatusLabel(null);
      await loadConversationDetail();
    } catch (error) {
      if (error instanceof AiQuotaError) {
        setQuotaError(error.message);
      } else if ((error as Error)?.name !== 'AbortError') {
        setErrorMessage(
          error instanceof Error ? error.message : 'Failed to send message.',
        );
      }
      setStatusLabel(null);
    } finally {
      setIsSending(false);
      abortRef.current = null;
    }
  };

  const handleToggleVoice = async () => {
    if (!orgId) return;
    if (isRecording) {
      stopDictation();
      return;
    }

    const baseInput = input.trimEnd();
    inputBeforeDictationRef.current = baseInput;
    setErrorMessage(null);

    await startDictation({
      orgId,
      draftPrefix: baseInput,
      contextHints: [uiContext.currentRoute, uiContext.currentViewId],
      onTranscriptUpdate: (transcript) => {
        const cleanTranscript = transcript.trim();
        if (!cleanTranscript) return;
        const prefix = inputBeforeDictationRef.current;
        setInput(prefix ? `${prefix} ${cleanTranscript}` : cleanTranscript);
      },
      onError: (msg) => {
        setErrorMessage(msg);
      },
    });
  };

  const handleApproveProposal = async (proposalId: string) => {
    if (!orgId) return;
    const updated = await teacherAiApi.approveProposal(orgId, proposalId);
    setProposals((prev) =>
      prev.map((p) => (p.id === proposalId ? updated : p)),
    );
  };

  const handleRejectProposal = async (proposalId: string) => {
    if (!orgId) return;
    const updated = await teacherAiApi.rejectProposal(orgId, proposalId);
    setProposals((prev) =>
      prev.map((p) => (p.id === proposalId ? updated : p)),
    );
  };

  const handleOpenPolicies = async () => {
    if (!orgId) return;
    const next = !showPolicies;
    setShowPolicies(next);
    if (next) {
      try {
        const list = await teacherAiApi.listDelegationPolicies(orgId);
        setPolicies(list);
      } catch {
        setPolicies([]);
      }
    }
  };

  const handleChangePolicy = async (category: string, mode: AiDelegationMode) => {
    if (!orgId) return;
    const updated = await teacherAiApi.upsertDelegationPolicy(orgId, category, mode);
    setPolicies((prev) =>
      prev.map((p) => (p.category === category ? updated : p)),
    );
  };

  if (!isOpen || userType !== 'teacher') return null;

  return (
    <aside
      aria-label="Eduvia AI Assistant"
      className="fixed inset-y-0 right-0 z-[70] flex w-full max-w-md flex-col border-l bg-background shadow-2xl"
    >
      <header className="flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Sparkles className="size-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold">Eduvia AI Assistant</h2>
            <p className="text-[11px] text-muted-foreground">
              Context: {uiContext.currentViewId}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <TokenUsagePopover />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            title="New conversation"
            onClick={() => void handleNewConversation()}
          >
            <Plus className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            title="Delegation policies"
            onClick={() => void handleOpenPolicies()}
          >
            <Settings2 className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Close AI drawer"
            onClick={close}
          >
            <X className="size-4" />
          </Button>
        </div>
      </header>

      {conversations.length > 0 && (
        <div className="flex items-center gap-2 border-b bg-muted/30 px-4 py-2">
          <Select
            value={activeConversationId ?? '__new__'}
            onValueChange={(val) =>
              setActiveConversationId(val === '__new__' || !val ? null : val)
            }
          >
            <SelectTrigger aria-label="Select conversation" className="h-8 w-full text-xs">
              <SelectValue placeholder="New conversation">
                {activeConversationId
                  ? conversations.find((c) => c.id === activeConversationId)?.title ||
                    `Session ${activeConversationId.slice(0, 8)}`
                  : 'New conversation'}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__new__" className="text-xs">
                New conversation
              </SelectItem>
              {conversations.map((c) => (
                <SelectItem key={c.id} value={c.id} className="text-xs">
                  {c.title || `Session ${c.id.slice(0, 8)}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {showPolicies && (
        <div className="border-b bg-muted/20 p-3 space-y-2">
          <p className="text-xs font-semibold">AI Action Delegation Policies</p>
          {policies.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No custom policies configured yet.
            </p>
          ) : (
            policies.map((policy) => (
              <div
                key={policy.id}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="truncate font-medium">{policy.category}</span>
                <Select
                  value={policy.mode}
                  onValueChange={(val) => {
                    if (val) {
                      void handleChangePolicy(
                        policy.category,
                        val as AiDelegationMode,
                      );
                    }
                  }}
                >
                  <SelectTrigger className="h-7 w-36 text-xs">
                    <SelectValue>
                      {policy.mode === 'pre_authorized'
                        ? 'Pre-authorized'
                        : policy.mode === 'restricted_autonomous'
                          ? 'Autonomous'
                          : 'Always ask'}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="always_ask" className="text-xs">
                      Always ask
                    </SelectItem>
                    <SelectItem value="pre_authorized" className="text-xs">
                      Pre-authorized
                    </SelectItem>
                    <SelectItem value="restricted_autonomous" className="text-xs">
                      Autonomous
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ))
          )}
        </div>
      )}

      {quotaError && (
        <div className="mx-3 mt-3 flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />
          <div className="flex-1 space-y-1">
            <p className="font-medium text-foreground">AI Quota Reached</p>
            <p className="text-muted-foreground">{quotaError}</p>
          </div>
        </div>
      )}

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {!canUseOrchestration ? (
          <div className="space-y-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  Upgrade required for AI Orchestration
                </p>
                <p className="leading-relaxed text-muted-foreground">
                  Your organization is currently on the Free plan. Upgrade your
                  plan to use the Ask AI orchestration drawer across workspace
                  pages, or use the Command Center for basic AI questions.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  close();
                  useTeacherPlansDialog.getState().open();
                }}
              >
                Upgrade plan
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  close();
                  navigate('/command-center');
                }}
              >
                Open Command Center
              </Button>
            </div>
          </div>
        ) : (
          <>
        {messages.length === 0 && !streamingText && (
          <div className="rounded-xl border border-dashed p-5 text-center text-xs text-muted-foreground">
            Ask me to plan a lesson, solve or plot math on the board, draft
            assessments, or summarize student progress.
          </div>
        )}

        {messages.map((msg) => {
          const actions = msg.metadata?.uiActions ?? [];
          const isUser = msg.role === 'user' || msg.role === 'teacher';
          return (
            <div
              key={msg.id}
              className={`flex flex-col gap-1.5 ${
                isUser ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  isUser
                    ? 'bg-primary text-primary-foreground whitespace-pre-wrap'
                    : 'border bg-card text-foreground'
                }`}
              >
                {isUser ? (
                  msg.content
                ) : (
                  <AiMarkdown content={msg.content} />
                )}
                {msg.metadata?.audioBase64 && (
                  <button
                    type="button"
                    className="mt-2 flex items-center gap-1 text-xs text-primary hover:underline"
                    onClick={() => {
                      const audio = new Audio(
                        `data:${msg.metadata?.audioMimeType ?? 'audio/mp3'};base64,${msg.metadata?.audioBase64}`,
                      );
                      void audio.play();
                    }}
                  >
                    <Volume2 className="size-3.5" /> Play voice reply
                  </button>
                )}
              </div>

              {actions.map((action, idx) => (
                <button
                  key={`${msg.id}-act-${idx}`}
                  type="button"
                  className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-left text-xs transition-colors hover:border-primary"
                  onClick={() => {
                    if (action.route) navigate(action.route);
                  }}
                >
                  <span className="font-medium">{action.label}</span>
                  <ArrowUpRight className="size-3.5 text-primary" />
                </button>
              ))}
            </div>
          );
        })}

        {smoothedStreamingText && (
          <div className="max-w-[88%] rounded-xl border bg-card px-3.5 py-2.5 text-sm leading-relaxed">
            <AiMarkdown content={smoothedStreamingText} />
          </div>
        )}

        {streamActions.map((action, idx) => (
          <button
            key={`stream-act-${idx}`}
            type="button"
            className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-left text-xs transition-colors hover:border-primary"
            onClick={() => {
              if (action.route) navigate(action.route);
            }}
          >
            <span className="font-medium">{action.label}</span>
            <ArrowUpRight className="size-3.5 text-primary" />
          </button>
        ))}

        {proposals.map((proposal) => (
          <div
            key={proposal.id}
            className="space-y-2 rounded-xl border bg-card p-3 text-xs shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <Badge variant="outline">{proposal.riskLevel} risk</Badge>
              <span className="flex items-center gap-1 text-muted-foreground">
                <Clock className="size-3" />
                {proposal.status === 'pending'
                  ? formatCountdown(proposal.expiresAt)
                  : proposal.status}
              </span>
            </div>
            <p className="text-sm font-medium text-foreground">
              {proposal.humanSummary}
            </p>
            {proposal.status === 'pending' && (
              <div className="flex items-center gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  className="flex-1"
                  onClick={() => void handleApproveProposal(proposal.id)}
                >
                  <Check className="mr-1 size-3.5" /> Approve
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="flex-1"
                  onClick={() => void handleRejectProposal(proposal.id)}
                >
                  <X className="mr-1 size-3.5" /> Reject
                </Button>
              </div>
            )}
          </div>
        ))}

        {statusLabel && (
          <p className="text-sm font-medium text-muted-foreground ai-status-breathe">
            {statusLabel}
            {activeTools.length > 0 ? ` · ${activeTools.join(', ')}` : ''}
          </p>
        )}

        {errorMessage && (
          <p className="rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive">
            {errorMessage}
          </p>
        )}

        <div ref={scrollEndRef} />
          </>
        )}
      </div>

      <footer className="border-t p-3">
        <div className="flex items-end gap-2">
          <Button
            type="button"
            variant={isRecording ? 'destructive' : 'outline'}
            size="icon"
            title={isRecording ? 'Stop recording' : 'Push to talk'}
            onClick={() => void handleToggleVoice()}
            disabled={isSending && !isRecording}
          >
            {isRecording ? (
              <MicOff className="size-4" />
            ) : (
              <Mic className="size-4" />
            )}
          </Button>
          <textarea
            rows={1}
            value={input}
            readOnly={isRecording}
            onChange={(e) => {
              if (!isRecording) setInput(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSendText();
              }
            }}
            placeholder={isRecording ? 'Listening and transcribing…' : 'Ask Eduvia AI…'}
            className="max-h-48 min-h-9 flex-1 resize-none overflow-y-auto rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <Button
            type="button"
            size="icon"
            disabled={!input.trim() || isSending}
            onClick={() => void handleSendText()}
          >
            <Send className="size-4" />
          </Button>
        </div>
      </footer>
    </aside>
  );
}
