import { GitBranch, Loader2, UploadCloud } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import type { GitStatusResponse } from "../../../infrastructure/rest/code-engine.api";

interface CodeStudioGitPanelProps {
  gitStatus: GitStatusResponse | null;
  canEdit: boolean;
  isEngineConnected: boolean;
  onCommitAndPush: (message: string, push: boolean) => Promise<void>;
}

export function CodeStudioGitPanel({
  gitStatus,
  canEdit,
  isEngineConnected,
  onCommitAndPush,
}: CodeStudioGitPanelProps) {
  const [commitMessage, setCommitMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (push: boolean) => {
    const msg = commitMessage.trim();
    if (!msg || isSubmitting || !canEdit || !isEngineConnected) return;
    setIsSubmitting(true);
    try {
      await onCommitAndPush(msg, push);
      setCommitMessage("");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-9 shrink-0 items-center justify-between border-b border-border/60 px-2.5">
        <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          Source Control
        </span>
        {gitStatus?.branch ? (
          <Badge variant="outline" className="gap-1 text-[10px]">
            <GitBranch className="size-2.5" />
            {gitStatus.branch}
          </Badge>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-2.5 text-xs">
        <div className="space-y-2">
          <Input
            value={commitMessage}
            onChange={(e) => setCommitMessage(e.target.value)}
            placeholder="Commit message…"
            disabled={!canEdit || !isEngineConnected}
            className="h-8 text-xs"
          />
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="xs"
              variant="secondary"
              disabled={!commitMessage.trim() || !canEdit || !isEngineConnected || isSubmitting}
              onClick={() => void handleSubmit(false)}
              className="h-7 flex-1 text-xs"
            >
              {isSubmitting ? <Loader2 className="size-3 animate-spin" /> : "Commit"}
            </Button>
            <Button
              type="button"
              size="xs"
              disabled={!commitMessage.trim() || !canEdit || !isEngineConnected || isSubmitting}
              onClick={() => void handleSubmit(true)}
              className="h-7 flex-1 gap-1 text-xs"
            >
              <UploadCloud className="size-3" />
              <span>Push</span>
            </Button>
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-[11px] font-medium text-muted-foreground">
            Changes ({gitStatus?.changes.length ?? 0})
          </div>
          {!gitStatus || gitStatus.changes.length === 0 ? (
            <p className="py-2 text-[11px] text-muted-foreground">
              {isEngineConnected
                ? "Working tree clean."
                : "Connect to Eduvia Code Engine to manage Git & GitHub sync."}
            </p>
          ) : (
            gitStatus.changes.map((c) => (
              <div
                key={c.path}
                className="flex items-center justify-between rounded-md bg-muted/40 px-2 py-1 font-mono text-[11px]"
              >
                <span className="truncate">{c.path}</span>
                <Badge variant="outline" className="text-[9px]">
                  {c.status}
                </Badge>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
