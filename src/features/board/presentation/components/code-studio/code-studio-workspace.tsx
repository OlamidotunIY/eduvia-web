import Editor from "@monaco-editor/react";
import { FitAddon } from "@xterm/addon-fit";
import { Terminal as XTerm } from "@xterm/xterm";
import "@xterm/xterm/css/xterm.css";
import {
  FileCode2,
  FilePlus,
  Files,
  FolderPlus,
  GitBranch,
  Globe,
  Loader2,
  Package,
  RefreshCw,
  TerminalSquare,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  codeEngineApi,
  type CodeFsNode,
  type CodeSessionBootstrap,
  type GitStatusResponse,
  type WorkspacePackagesState,
} from "../../../infrastructure/rest/code-engine.api";
import { CodeStudioFileTree } from "./code-studio-file-tree";
import { CodeStudioGitPanel } from "./code-studio-git-panel";
import { CodeStudioPackagesPanel } from "./code-studio-packages-panel";

type ActivityPanel = "explorer" | "packages" | "git" | null;

function inferMonacoLanguage(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".py")) return "python";
  if (lower.endsWith(".ts") || lower.endsWith(".tsx")) return "typescript";
  if (lower.endsWith(".js") || lower.endsWith(".jsx") || lower.endsWith(".mjs"))
    return "javascript";
  if (lower.endsWith(".json")) return "json";
  if (lower.endsWith(".html") || lower.endsWith(".vue")) return "html";
  if (lower.endsWith(".css")) return "css";
  if (lower.endsWith(".md")) return "markdown";
  return "plaintext";
}

interface CodeStudioWorkspaceProps {
  boardId: string;
  workspaceKey: string;
  canEdit: boolean;
}

/**
 * Thin VS Code-style IDE UI shell powered by the standalone `eduvia-code-engine` Go microservice.
 * - Far-left Activity Bar (Explorer, Packages & Runtimes, Source Control, Terminal, Preview)
 * - Multi-tab Monaco Editor (zero hardcoded project templates)
 * - Real Linux PTY terminal (`xterm.js` <-> WebSocket) with Node/npm/yarn/pnpm/git pre-installed
 */
export function CodeStudioWorkspace({
  boardId,
  workspaceKey,
  canEdit,
}: CodeStudioWorkspaceProps) {
  const [activePanel, setActivePanel] = useState<ActivityPanel>("explorer");
  const [showTerminal, setShowTerminal] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [previewUrl] = useState<string | null>(null);

  const sessionKey = `${boardId}:${workspaceKey}`;
  const [sessionState, setSessionState] = useState<{
    key: string;
    session: CodeSessionBootstrap | null;
    status: "connected" | "offline";
  } | null>(null);

  const session = sessionState?.key === sessionKey ? sessionState.session : null;
  const engineStatus: "connecting" | "connected" | "offline" =
    sessionState?.key === sessionKey ? sessionState.status : "connecting";

  const [tree, setTree] = useState<CodeFsNode[]>([]);
  const [openTabs, setOpenTabs] = useState<string[]>([]);
  const [activeFile, setActiveFile] = useState<string | null>(null);
  const [fileContents, setFileContents] = useState<Record<string, string>>({});
  const [packagesState, setPackagesState] = useState<WorkspacePackagesState>({
    installedRuntimes: ["node"],
    dependencies: {},
    devDependencies: {},
  });
  const [gitStatus, setGitStatus] = useState<GitStatusResponse | null>(null);

  const termHostRef = useRef<HTMLDivElement | null>(null);
  const previewIframeRef = useRef<HTMLIFrameElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  const refreshWorkspaceMeta = useCallback(
    async (activeSession: CodeSessionBootstrap) => {
      const [nextTree, nextPkgs, nextGit] = await Promise.allSettled([
        codeEngineApi.listTree(activeSession),
        codeEngineApi.getPackages(activeSession),
        codeEngineApi.getGitStatus(activeSession),
      ]);
      if (nextTree.status === "fulfilled") setTree(nextTree.value);
      if (nextPkgs.status === "fulfilled") setPackagesState(nextPkgs.value);
      if (nextGit.status === "fulfilled") setGitStatus(nextGit.value);
    },
    [],
  );

  // Bootstrap scoped workspace session from eduvia-backend -> connect to eduvia-code-engine
  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      try {
        const boot = await codeEngineApi.issueSession(boardId, workspaceKey);
        if (cancelled) return;
        await refreshWorkspaceMeta(boot);
        if (!cancelled) {
          setSessionState({ key: sessionKey, session: boot, status: "connected" });
        }
      } catch {
        if (!cancelled) {
          setSessionState({ key: sessionKey, session: null, status: "offline" });
        }
      }
    };

    void init();
    return () => {
      cancelled = true;
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [boardId, refreshWorkspaceMeta, sessionKey, workspaceKey]);

  // Connect xterm.js to eduvia-code-engine raw Linux PTY WebSocket
  useEffect(() => {
    if (!showTerminal || !termHostRef.current) return;
    const host = termHostRef.current;

    const term = new XTerm({
      convertEol: true,
      fontSize: 12,
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
      theme: {
        background: "#09090b",
        foreground: "#e4e4e7",
      },
    });
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(host);
    fitAddon.fit();

    let ws: WebSocket | null = null;
    if (session && engineStatus === "connected") {
      ws = new WebSocket(codeEngineApi.buildPtyWsUrl(session));
      ws.binaryType = "arraybuffer";
      ws.onopen = () => {
        ws?.send(
          JSON.stringify({ type: "resize", cols: term.cols, rows: term.rows }),
        );
      };
      ws.onmessage = (ev) => {
        if (ev.data instanceof ArrayBuffer) {
          term.write(new Uint8Array(ev.data));
        } else if (typeof ev.data === "string") {
          term.write(ev.data);
        }
      };
      ws.onclose = () => {
        term.writeln("\r\n\x1b[33m[Terminal disconnected]\x1b[0m");
      };
      term.onData((data) => {
        if (ws?.readyState === WebSocket.OPEN) {
          ws.send(new TextEncoder().encode(data));
        }
      });
    } else if (engineStatus === "offline") {
      term.writeln(
        "\x1b[33mEduvia Code Engine is offline.\x1b[0m Start `eduvia-code-engine` to attach a live Linux terminal (Node.js, npm, yarn, pnpm, git, Python).",
      );
    } else {
      term.writeln("\x1b[36mConnecting to Eduvia Code Engine…\x1b[0m");
    }

    const onResize = () => {
      fitAddon.fit();
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({ type: "resize", cols: term.cols, rows: term.rows }),
        );
      }
    };
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      ws?.close();
      term.dispose();
    };
  }, [engineStatus, session, showTerminal]);

  const effectiveCanEdit = canEdit && (session ? session.canWrite : true);

  const handleSelectFile = async (path: string) => {
    setActiveFile(path);
    setOpenTabs((prev) => (prev.includes(path) ? prev : [...prev, path]));
    if (fileContents[path] === undefined && session) {
      try {
        const content = await codeEngineApi.readFile(session, path);
        setFileContents((prev) => ({ ...prev, [path]: content }));
      } catch {
        setFileContents((prev) => ({ ...prev, [path]: "" }));
      }
    }
  };

  const handleCloseTab = (path: string) => {
    setOpenTabs((prev) => {
      const next = prev.filter((t) => t !== path);
      if (activeFile === path) {
        setActiveFile(next[next.length - 1] ?? null);
      }
      return next;
    });
  };

  const handleEditorChange = (nextVal: string) => {
    if (!activeFile || !effectiveCanEdit) return;
    const targetPath = activeFile;
    setFileContents((prev) => ({ ...prev, [targetPath]: nextVal }));

    if (!session) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      void codeEngineApi.writeFile(session, targetPath, nextVal);
    }, 500);
  };

  const handleCreateFile = async (path: string) => {
    if (!session) return;
    await codeEngineApi.writeFile(session, path, "");
    setFileContents((prev) => ({ ...prev, [path]: "" }));
    setOpenTabs((prev) => (prev.includes(path) ? prev : [...prev, path]));
    setActiveFile(path);
    await refreshWorkspaceMeta(session);
  };

  const handleCreateFolder = async (path: string) => {
    if (!session) return;
    await codeEngineApi.mkdir(session, path);
    await refreshWorkspaceMeta(session);
  };

  const handleDeletePath = async (path: string) => {
    if (!session) return;
    await codeEngineApi.deletePath(session, path);
    handleCloseTab(path);
    await refreshWorkspaceMeta(session);
  };

  const handleInstallPackage = async (name: string) => {
    if (!session) return;
    await codeEngineApi.installPackage(session, { ecosystem: "npm", name });
    await refreshWorkspaceMeta(session);
  };

  const handleInstallPython = async () => {
    if (!session) return;
    const res = await codeEngineApi.installRuntime(session, "python");
    setPackagesState((prev) => ({
      ...prev,
      installedRuntimes: res.installedRuntimes,
    }));
  };

  const handleCommitAndPush = async (message: string, push: boolean) => {
    if (!session) return;
    await codeEngineApi.gitCommitAndPush(session, { message, push });
    await refreshWorkspaceMeta(session);
  };

  const togglePanel = (panel: Exclude<ActivityPanel, null>) => {
    setActivePanel((curr) => (curr === panel ? null : panel));
  };

  return (
    <div className="flex h-full min-h-0 w-full overflow-hidden bg-background text-foreground">
      {/* Far-Left VS Code Activity Bar */}
      <div className="flex w-11 shrink-0 flex-col items-center justify-between border-r border-border/70 bg-muted/30 py-2">
        <div className="flex flex-col items-center gap-1">
          <Button
            type="button"
            variant={activePanel === "explorer" ? "secondary" : "ghost"}
            size="icon-xs"
            onClick={() => togglePanel("explorer")}
            title="Explorer"
            className={cn(
              "size-8 rounded-lg",
              activePanel === "explorer" && "bg-primary/15 text-primary",
            )}
          >
            <Files className="size-4" />
          </Button>
          <Button
            type="button"
            variant={activePanel === "packages" ? "secondary" : "ghost"}
            size="icon-xs"
            onClick={() => togglePanel("packages")}
            title="Packages & Runtimes"
            className={cn(
              "size-8 rounded-lg",
              activePanel === "packages" && "bg-primary/15 text-primary",
            )}
          >
            <Package className="size-4" />
          </Button>
          <Button
            type="button"
            variant={activePanel === "git" ? "secondary" : "ghost"}
            size="icon-xs"
            onClick={() => togglePanel("git")}
            title="Source Control (GitHub)"
            className={cn(
              "size-8 rounded-lg",
              activePanel === "git" && "bg-primary/15 text-primary",
            )}
          >
            <GitBranch className="size-4" />
          </Button>
        </div>

        <div className="flex flex-col items-center gap-1">
          <Button
            type="button"
            variant={showTerminal ? "secondary" : "ghost"}
            size="icon-xs"
            onClick={() => setShowTerminal((t) => !t)}
            title="Toggle Terminal"
            className={cn(
              "size-8 rounded-lg",
              showTerminal && "bg-primary/15 text-primary",
            )}
          >
            <TerminalSquare className="size-4" />
          </Button>
          <Button
            type="button"
            variant={showPreview ? "secondary" : "ghost"}
            size="icon-xs"
            disabled={!previewUrl}
            onClick={() => setShowPreview((p) => !p)}
            title={previewUrl ? "Toggle Live Preview" : "Start a dev server to preview"}
            className={cn(
              "size-8 rounded-lg",
              showPreview && "bg-primary/15 text-primary",
            )}
          >
            <Globe className="size-4" />
          </Button>
        </div>
      </div>

      {/* Collapsible Side Panel (Explorer | Packages & Runtimes | Source Control) */}
      {activePanel ? (
        <div className="flex w-60 shrink-0 flex-col border-r border-border/70 bg-background">
          {activePanel === "explorer" ? (
            <CodeStudioFileTree
              tree={tree}
              activeFile={activeFile}
              canEdit={effectiveCanEdit && engineStatus === "connected"}
              onSelectFile={(p) => void handleSelectFile(p)}
              onCreateFile={handleCreateFile}
              onCreateFolder={handleCreateFolder}
              onDeletePath={handleDeletePath}
            />
          ) : activePanel === "packages" ? (
            <CodeStudioPackagesPanel
              packagesState={packagesState}
              canEdit={effectiveCanEdit}
              isEngineConnected={engineStatus === "connected"}
              onInstallPackage={handleInstallPackage}
              onInstallPython={handleInstallPython}
            />
          ) : (
            <CodeStudioGitPanel
              gitStatus={gitStatus}
              canEdit={effectiveCanEdit}
              isEngineConnected={engineStatus === "connected"}
              onCommitAndPush={handleCommitAndPush}
            />
          )}
        </div>
      ) : null}

      {/* Main Editor + Integrated Terminal Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Multi-Tab Strip + Engine Connection Status */}
        <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-border/70 bg-muted/20 px-2">
          <div className="flex min-w-0 items-center gap-1 overflow-x-auto">
            {openTabs.map((tab) => {
              const name = tab.split("/").pop() ?? tab;
              const isActive = tab === activeFile;
              return (
                <div
                  key={tab}
                  onClick={() => void handleSelectFile(tab)}
                  className={cn(
                    "group flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs cursor-pointer",
                    isActive
                      ? "bg-background font-medium text-foreground shadow-xs border border-border/60"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                  )}
                >
                  <FileCode2 className="size-3.5 shrink-0 opacity-70" />
                  <span className="font-mono text-[11px]">{name}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCloseTab(tab);
                    }}
                    aria-label={`Close ${name}`}
                    className="rounded p-0.5 opacity-60 hover:bg-muted hover:opacity-100 cursor-pointer"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              );
            })}
          </div>

          <Badge
            variant="outline"
            className="shrink-0 gap-1.5 text-[10px] font-medium"
          >
            {engineStatus === "connecting" ? (
              <>
                <Loader2 className="size-2.5 animate-spin text-amber-500" />
                Connecting Engine…
              </>
            ) : engineStatus === "connected" ? (
              <>
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Code Engine Ready
              </>
            ) : (
              <>
                <span className="size-1.5 rounded-full bg-amber-500" />
                Code Engine Offline
              </>
            )}
          </Badge>
        </div>

        {/* Monaco Editor OR Clean Empty IDE Welcome State */}
        <div className="min-h-0 flex-1 bg-[#1e1e1e]">
          {activeFile ? (
            <Editor
              height="100%"
              path={activeFile}
              language={inferMonacoLanguage(activeFile)}
              value={fileContents[activeFile] ?? ""}
              theme="vs-dark"
              onChange={(val) => {
                if (val !== undefined) handleEditorChange(val);
              }}
              options={{
                readOnly: !effectiveCanEdit,
                minimap: { enabled: false },
                fontSize: 13,
                automaticLayout: true,
                scrollBeyondLastLine: false,
                padding: { top: 10, bottom: 10 },
              }}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 bg-background/95 p-6 text-center">
              <TerminalSquare className="size-8 text-muted-foreground/50" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">
                  Eduvia Code Studio
                </p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  Create a file or folder in the Explorer, install packages &
                  runtimes, or run commands directly in the terminal below.
                </p>
              </div>
              {effectiveCanEdit && engineStatus === "connected" ? (
                <div className="flex items-center gap-2 pt-1">
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => setActivePanel("explorer")}
                    className="gap-1.5"
                  >
                    <FilePlus className="size-3.5" />
                    New File
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => setActivePanel("explorer")}
                    className="gap-1.5"
                  >
                    <FolderPlus className="size-3.5" />
                    New Folder
                  </Button>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Integrated Bottom Terminal (xterm.js <-> eduvia-code-engine PTY) */}
        {showTerminal ? (
          <div className="flex h-48 shrink-0 flex-col border-t border-border/70 bg-zinc-950">
            <div className="flex h-7 shrink-0 items-center justify-between border-b border-zinc-800 px-3 text-[11px] text-zinc-400">
              <span className="font-medium">
                Terminal (bash · node · npm · yarn · pnpm · git)
              </span>
              <button
                type="button"
                onClick={() => setShowTerminal(false)}
                className="rounded p-0.5 hover:bg-zinc-800 hover:text-zinc-100 cursor-pointer"
                aria-label="Hide terminal"
              >
                <X className="size-3" />
              </button>
            </div>
            <div
              ref={termHostRef}
              className="min-h-0 flex-1 overflow-hidden p-1.5"
            />
          </div>
        ) : null}
      </div>

      {/* Optional Live Preview Pane */}
      {showPreview && previewUrl ? (
        <div className="flex w-[40%] shrink-0 flex-col border-l border-border/70 bg-background">
          <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-border/70 bg-muted/30 px-2.5 text-[11px]">
            <span className="truncate font-mono text-muted-foreground">
              {previewUrl}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => {
                if (previewIframeRef.current) {
                  previewIframeRef.current.src = previewUrl;
                }
              }}
              className="size-6"
            >
              <RefreshCw className="size-3" />
            </Button>
          </div>
          <iframe
            ref={previewIframeRef}
            src={previewUrl}
            title="Live App Preview"
            className="min-h-0 flex-1 w-full border-0 bg-white"
          />
        </div>
      ) : null}
    </div>
  );
}
