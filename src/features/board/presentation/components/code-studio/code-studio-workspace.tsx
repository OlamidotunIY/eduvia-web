import Editor from "@monaco-editor/react";
import { FitAddon } from "@xterm/addon-fit";
import { Terminal as XTerm } from "@xterm/xterm";
import "@xterm/xterm/css/xterm.css";
import {
  FileCode2,
  FilePlus,
  Globe,
  Loader2,
  Play,
  RefreshCw,
  TerminalSquare,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { executeCodeInBrowser } from "../../../application/code-runner/code-execution.service";
import {
  CODE_STUDIO_TEMPLATES,
  inferMonacoLanguage,
  type CodeStudioTemplateId,
  type PersistedCodeWorkspace,
} from "./code-studio-templates";
import {
  buildFileSystemTree,
  getSharedWebContainer,
  writeFileToWebContainer,
} from "./webcontainer.service";

interface CodeStudioWorkspaceProps {
  workspace: PersistedCodeWorkspace;
  canEdit: boolean;
  onChangeWorkspace: (next: PersistedCodeWorkspace) => void;
}

export function CodeStudioWorkspace({
  workspace,
  canEdit,
  onChangeWorkspace,
}: CodeStudioWorkspaceProps) {
  const [newFileName, setNewFileName] = useState("");
  const [isCreatingFile, setIsCreatingFile] = useState(false);
  const [isBooting, setIsBooting] = useState(false);
  const [isRunningPy, setIsRunningPy] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [pyOutput, setPyOutput] = useState<string>(
    "Click Run to execute your Python project.\n",
  );
  const [bootError, setBootError] = useState<string | null>(null);

  const termHostRef = useRef<HTMLDivElement | null>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const shellWriterRef = useRef<WritableStreamDefaultWriter<string> | null>(
    null,
  );
  const previewIframeRef = useRef<HTMLIFrameElement | null>(null);

  const template =
    CODE_STUDIO_TEMPLATES[workspace.templateId] ?? CODE_STUDIO_TEMPLATES.python;
  const isWebContainer = template.runtime === "webcontainer";
  const fileNames = Object.keys(workspace.files).sort();
  const activeFile = workspace.files[workspace.activeFile] !== undefined
    ? workspace.activeFile
    : (fileNames[0] ?? template.entryFile);

  // Boot WebContainer + xterm.js shell when using JS/TS/Node/React/Express/Vue/Next.js template
  useEffect(() => {
    if (!isWebContainer) {
      return;
    }
    let disposed = false;
    const host = termHostRef.current;
    if (!host) return;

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
    xtermRef.current = term;

    const onResize = () => fitAddon.fit();
    window.addEventListener("resize", onResize);

    const startContainer = async () => {
      setIsBooting(true);
      setBootError(null);
      term.writeln("\x1b[36mBooting Eduvia Code Studio container (Node.js / npm / yarn / git)...\x1b[0m");
      try {
        const container = await getSharedWebContainer();
        if (disposed) return;

        await container.mount(buildFileSystemTree(workspace.files));
        container.on("server-ready", (_port, url) => {
          if (!disposed) {
            setPreviewUrl(url);
            setShowPreview(true);
            term.writeln(`\r\n\x1b[32mLive preview ready at ${url}\x1b[0m`);
          }
        });

        const shellProcess = await container.spawn("jsh", {
          terminal: { cols: term.cols, rows: term.rows },
        });
        if (disposed) {
          shellProcess.kill();
          return;
        }

        void shellProcess.output.pipeTo(
          new WritableStream({
            write(data) {
              term.write(data);
            },
          }),
        );

        const writer = shellProcess.input.getWriter();
        shellWriterRef.current = writer;
        term.onData((data) => {
          void writer.write(data);
        });
      } catch (err) {
        if (!disposed) {
          const msg = err instanceof Error ? err.message : String(err);
          setBootError(msg);
          term.writeln(`\x1b[31m${msg}\x1b[0m`);
        }
      } finally {
        if (!disposed) setIsBooting(false);
      }
    };

    void startContainer();

    return () => {
      disposed = true;
      window.removeEventListener("resize", onResize);
      shellWriterRef.current?.releaseLock();
      shellWriterRef.current = null;
      term.dispose();
      xtermRef.current = null;
    };
    // Boot once per template switch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isWebContainer, workspace.templateId]);

  const handleSelectTemplate = (templateId: CodeStudioTemplateId) => {
    const nextTpl = CODE_STUDIO_TEMPLATES[templateId];
    setPreviewUrl(null);
    setShowPreview(false);
    setBootError(null);
    onChangeWorkspace({
      templateId,
      files: { ...nextTpl.files },
      activeFile: nextTpl.entryFile,
    });
  };

  const handleFileContentChange = useCallback(
    (nextContent: string) => {
      if (!canEdit) return;
      const nextFiles = { ...workspace.files, [activeFile]: nextContent };
      onChangeWorkspace({ ...workspace, files: nextFiles });
      if (isWebContainer) {
        void getSharedWebContainer()
          .then((c) => writeFileToWebContainer(c, activeFile, nextContent))
          .catch(() => {});
      }
    },
    [activeFile, canEdit, isWebContainer, onChangeWorkspace, workspace],
  );

  const handleCreateFile = () => {
    const clean = newFileName.trim().replace(/^\/+/, "");
    if (!clean) {
      setIsCreatingFile(false);
      return;
    }
    const nextFiles = {
      ...workspace.files,
      [clean]: workspace.files[clean] ?? "",
    };
    onChangeWorkspace({ ...workspace, files: nextFiles, activeFile: clean });
    if (isWebContainer) {
      void getSharedWebContainer()
        .then((c) => writeFileToWebContainer(c, clean, ""))
        .catch(() => {});
    }
    setNewFileName("");
    setIsCreatingFile(false);
  };

  const handleDeleteFile = (path: string) => {
    if (fileNames.length <= 1) return;
    const nextFiles = { ...workspace.files };
    delete nextFiles[path];
    const remaining = Object.keys(nextFiles).sort();
    onChangeWorkspace({
      ...workspace,
      files: nextFiles,
      activeFile: activeFile === path ? remaining[0] : activeFile,
    });
  };

  const handleRunProject = async () => {
    if (!isWebContainer) {
      setIsRunningPy(true);
      try {
        const entryCode =
          workspace.files[activeFile] ?? workspace.files[template.entryFile] ?? "";
        const res = await executeCodeInBrowser(
          "python",
          entryCode,
          workspace.files,
        );
        const combined = [
          res.stdout,
          res.stderr ? `[stderr]\n${res.stderr}` : "",
          `\n[Finished in ${res.durationMs}ms]`,
        ]
          .filter(Boolean)
          .join("\n");
        setPyOutput(combined);
      } finally {
        setIsRunningPy(false);
      }
      return;
    }

    const cmd = template.runCommand ?? "npm run dev";
    if (shellWriterRef.current) {
      await shellWriterRef.current.write(`${cmd}\n`);
    }
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-zinc-950 text-zinc-100">
      {/* Studio Top Strip */}
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-900/90 px-3">
        <div className="flex items-center gap-2">
          <TerminalSquare className="size-4 text-primary" />
          <span className="text-xs font-semibold tracking-tight">
            Code Studio
          </span>
          <select
            value={workspace.templateId}
            disabled={!canEdit}
            onChange={(e) =>
              handleSelectTemplate(e.target.value as CodeStudioTemplateId)
            }
            className="h-7 rounded-md border border-zinc-700 bg-zinc-950 px-2 text-xs text-zinc-100 focus:border-primary focus:outline-none"
          >
            {Object.values(CODE_STUDIO_TEMPLATES).map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="xs"
            disabled={isBooting || isRunningPy}
            onClick={() => void handleRunProject()}
            className="h-7 gap-1.5 rounded-lg px-2.5 text-xs"
          >
            {isBooting || isRunningPy ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Play className="size-3.5" />
            )}
            <span>{isBooting ? "Booting…" : "Run"}</span>
          </Button>

          {previewUrl ? (
            <Button
              type="button"
              variant={showPreview ? "secondary" : "ghost"}
              size="xs"
              onClick={() => setShowPreview((p) => !p)}
              className="h-7 gap-1 rounded-lg px-2 text-xs text-zinc-200"
            >
              <Globe className="size-3.5" />
              <span>Preview</span>
            </Button>
          ) : null}
        </div>
      </div>

      {/* Main IDE Area: File Explorer + Editor/Terminal + Optional Live Preview */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left File Explorer */}
        <div className="flex w-44 shrink-0 flex-col border-r border-zinc-800 bg-zinc-900/60">
          <div className="flex items-center justify-between border-b border-zinc-800/80 px-2.5 py-1.5 text-[11px] font-medium text-zinc-400">
            <span>FILES</span>
            {canEdit ? (
              <button
                type="button"
                onClick={() => setIsCreatingFile(true)}
                title="New file"
                className="rounded p-0.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 cursor-pointer"
              >
                <FilePlus className="size-3.5" />
              </button>
            ) : null}
          </div>

          <div className="flex-1 space-y-0.5 overflow-y-auto p-1.5">
            {isCreatingFile ? (
              <input
                type="text"
                autoFocus
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                onBlur={handleCreateFile}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleCreateFile();
                  if (e.key === "Escape") setIsCreatingFile(false);
                }}
                placeholder="src/utils.ts"
                className="mb-1 h-6 w-full rounded border border-primary bg-zinc-950 px-1.5 font-mono text-[11px] text-zinc-100 focus:outline-none"
              />
            ) : null}

            {fileNames.map((file) => (
              <div
                key={file}
                className={cn(
                  "group flex items-center justify-between gap-1 rounded-md px-2 py-1 text-xs cursor-pointer",
                  file === activeFile
                    ? "bg-primary/20 text-primary-foreground"
                    : "text-zinc-300 hover:bg-zinc-800/70",
                )}
                onClick={() =>
                  onChangeWorkspace({ ...workspace, activeFile: file })
                }
              >
                <span className="flex min-w-0 items-center gap-1.5 truncate">
                  <FileCode2 className="size-3.5 shrink-0 opacity-70" />
                  <span className="truncate font-mono text-[11px]">{file}</span>
                </span>
                {canEdit && fileNames.length > 1 ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteFile(file);
                    }}
                    className="opacity-0 text-zinc-400 hover:text-rose-400 group-hover:opacity-100 cursor-pointer"
                    aria-label={`Delete ${file}`}
                  >
                    <Trash2 className="size-3" />
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </div>

        {/* Center: Monaco Editor + Terminal / Output */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="min-h-0 flex-1">
            <Editor
              height="100%"
              path={activeFile}
              language={inferMonacoLanguage(activeFile)}
              value={workspace.files[activeFile] ?? ""}
              theme="vs-dark"
              onChange={(val) => {
                if (val !== undefined) handleFileContentChange(val);
              }}
              options={{
                readOnly: !canEdit,
                minimap: { enabled: false },
                fontSize: 13,
                automaticLayout: true,
                scrollBeyondLastLine: false,
                padding: { top: 10, bottom: 10 },
              }}
            />
          </div>

          {/* Bottom Terminal / Python Console */}
          <div className="flex h-44 shrink-0 flex-col border-t border-zinc-800 bg-zinc-950">
            <div className="flex h-7 shrink-0 items-center justify-between border-b border-zinc-800/80 px-3 text-[11px] text-zinc-400">
              <span className="font-medium">
                {isWebContainer
                  ? "Terminal (Node.js · npm · yarn · pnpm · git)"
                  : "Python Console (Pyodide 3.12)"}
              </span>
              {bootError ? (
                <span className="text-[10px] text-rose-400">
                  Container Error
                </span>
              ) : null}
            </div>
            {isWebContainer ? (
              <div ref={termHostRef} className="min-h-0 flex-1 overflow-hidden p-1" />
            ) : (
              <pre className="min-h-0 flex-1 overflow-y-auto p-2.5 font-mono text-xs whitespace-pre-wrap text-emerald-300">
                {pyOutput}
              </pre>
            )}
          </div>
        </div>

        {/* Right: Live Web Preview Pane (React / Next.js / Vue / Express) */}
        {showPreview && previewUrl ? (
          <div className="flex w-[42%] shrink-0 flex-col border-l border-zinc-800 bg-white">
            <div className="flex h-8 shrink-0 items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-100 px-2 text-[11px] text-zinc-700">
              <span className="truncate font-mono">{previewUrl}</span>
              <button
                type="button"
                onClick={() => {
                  if (previewIframeRef.current) {
                    previewIframeRef.current.src = previewUrl;
                  }
                }}
                title="Reload preview"
                className="rounded p-1 hover:bg-zinc-200 cursor-pointer"
              >
                <RefreshCw className="size-3" />
              </button>
            </div>
            <iframe
              ref={previewIframeRef}
              src={previewUrl}
              title="Code Studio Live Preview"
              className="min-h-0 flex-1 w-full border-0"
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
