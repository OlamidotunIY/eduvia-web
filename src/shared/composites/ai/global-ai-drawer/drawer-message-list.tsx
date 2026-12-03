import { ArrowUpRight, Volume2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import type {
  AiActionProposal,
  AiDeepLinkAction,
  AiMessage,
} from "@/shared/domain";
import { AiMarkdown } from "../ai-markdown";
import { DrawerProposalCard } from "./drawer-proposal-card";

interface DrawerMessageListProps {
  messages: AiMessage[];
  smoothedStreamingText: string;
  streamActions: AiDeepLinkAction[];
  proposals: AiActionProposal[];
  statusLabel: string | null;
  activeTools: string[];
  errorMessage: string | null;
  onApproveProposal: (proposalId: string) => void;
  onRejectProposal: (proposalId: string) => void;
}

export function DrawerMessageList({
  messages,
  smoothedStreamingText,
  streamActions,
  proposals,
  statusLabel,
  activeTools,
  errorMessage,
  onApproveProposal,
  onRejectProposal,
}: DrawerMessageListProps) {
  const navigate = useNavigate();
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, smoothedStreamingText, proposals, streamActions]);

  return (
    <>
      {messages.length === 0 && !smoothedStreamingText && (
        <div className="rounded-xl border border-dashed p-5 text-center text-xs text-muted-foreground">
          Ask me to plan a lesson, solve or plot math on the board, draft
          assessments, or summarize student progress.
        </div>
      )}

      {messages.map((msg) => {
        const actions = msg.uiActions;
        const isUser = msg.isUser();
        return (
          <div
            key={msg.id}
            className={`flex flex-col gap-1.5 ${
              isUser ? "items-end" : "items-start"
            }`}
          >
            <div
              className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                isUser
                  ? "bg-primary text-primary-foreground whitespace-pre-wrap"
                  : "border bg-card text-foreground"
              }`}
            >
              {isUser ? msg.content : <AiMarkdown content={msg.content} />}
              {msg.audioBase64 && (
                <button
                  type="button"
                  className="mt-2 flex items-center gap-1 text-xs text-primary hover:underline cursor-pointer"
                  onClick={() => {
                    const audio = new Audio(
                      `data:${msg.audioMimeType};base64,${msg.audioBase64}`,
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
                className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-left text-xs transition-colors hover:border-primary cursor-pointer"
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
          className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-left text-xs transition-colors hover:border-primary cursor-pointer"
          onClick={() => {
            if (action.route) navigate(action.route);
          }}
        >
          <span className="font-medium">{action.label}</span>
          <ArrowUpRight className="size-3.5 text-primary" />
        </button>
      ))}

      {proposals.map((proposal) => (
        <DrawerProposalCard
          key={proposal.id}
          proposal={proposal}
          onApprove={onApproveProposal}
          onReject={onRejectProposal}
        />
      ))}

      {statusLabel && (
        <p className="text-sm font-medium text-muted-foreground ai-status-breathe">
          {statusLabel}
          {activeTools.length > 0 ? ` · ${activeTools.join(", ")}` : ""}
        </p>
      )}

      {errorMessage && (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive">
          {errorMessage}
        </p>
      )}

      <div ref={scrollEndRef} />
    </>
  );
}
