import {
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  FileCode2,
  FilePlus,
  Folder,
  FolderOpen,
  FolderPlus,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import type { CodeFsNode } from "../../../infrastructure/rest/code-engine.api";

interface CodeStudioFileTreeProps {
  tree: CodeFsNode[];
  activeFile: string | null;
  canEdit: boolean;
  onSelectFile: (path: string) => void;
  onCreateFile: (path: string) => Promise<void>;
  onCreateFolder: (path: string) => Promise<void>;
  onDeletePath: (path: string) => Promise<void>;
}

export function CodeStudioFileTree({
  tree,
  activeFile,
  canEdit,
  onSelectFile,
  onCreateFile,
  onCreateFolder,
  onDeletePath,
}: CodeStudioFileTreeProps) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [creating, setCreating] = useState<{
    kind: "file" | "folder";
    parentPath: string;
  } | null>(null);
  const [draftName, setDraftName] = useState("");

  const toggleFolder = (path: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const startCreate = (kind: "file" | "folder", parentPath = "") => {
    if (parentPath) {
      setExpanded((prev) => new Set(prev).add(parentPath));
    }
    setDraftName("");
    setCreating({ kind, parentPath });
  };

  const commitCreate = async () => {
    if (!creating) return;
    const clean = draftName.trim().replace(/^\/+|\/+$/g, "");
    const target = creating;
    setCreating(null);
    setDraftName("");
    if (!clean) return;
    const fullPath = target.parentPath ? `${target.parentPath}/${clean}` : clean;
    if (target.kind === "folder") {
      await onCreateFolder(fullPath);
      setExpanded((prev) => new Set(prev).add(fullPath));
    } else {
      await onCreateFile(fullPath);
    }
  };

  const renderNodes = (nodes: CodeFsNode[], depth: number) =>
    nodes.map((node) => {
      const isFolder = node.kind === "folder";
      const isOpen = expanded.has(node.path);
      const isActive = !isFolder && node.path === activeFile;

      return (
        <div key={node.path}>
          <div
            style={{ paddingLeft: `${8 + depth * 12}px` }}
            onClick={() =>
              isFolder ? toggleFolder(node.path) : onSelectFile(node.path)
            }
            className={cn(
              "group flex h-7 items-center justify-between gap-1 rounded-md pr-1.5 text-xs transition-colors cursor-pointer",
              isActive
                ? "bg-primary/15 font-medium text-primary"
                : "text-foreground/85 hover:bg-muted/70",
            )}
          >
            <span className="flex min-w-0 items-center gap-1.5 truncate">
              {isFolder ? (
                <>
                  {isOpen ? (
                    <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
                  )}
                  {isOpen ? (
                    <FolderOpen className="size-3.5 shrink-0 text-amber-500" />
                  ) : (
                    <Folder className="size-3.5 shrink-0 text-amber-500" />
                  )}
                </>
              ) : (
                <>
                  <span className="w-3.5 shrink-0" />
                  <FileCode2 className="size-3.5 shrink-0 text-muted-foreground" />
                </>
              )}
              <span className="truncate font-mono text-[11px]">{node.name}</span>
            </span>

            {canEdit ? (
              <div
                className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100"
                onClick={(e) => e.stopPropagation()}
              >
                {isFolder ? (
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => startCreate("file", node.path)}
                      title="New file in folder"
                      className="size-5"
                    >
                      <FilePlus className="size-3" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => startCreate("folder", node.path)}
                      title="New subfolder"
                      className="size-5"
                    >
                      <FolderPlus className="size-3" />
                    </Button>
                  </>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => void onDeletePath(node.path)}
                  title={`Delete ${node.name}`}
                  className="size-5 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-3" />
                </Button>
              </div>
            ) : null}
          </div>

          {isFolder && isOpen ? (
            <div>
              {creating && creating.parentPath === node.path ? (
                <div
                  style={{ paddingLeft: `${20 + depth * 12}px` }}
                  className="py-1 pr-2"
                >
                  <Input
                    autoFocus
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onBlur={() => void commitCreate()}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void commitCreate();
                      if (e.key === "Escape") setCreating(null);
                    }}
                    placeholder={
                      creating.kind === "folder" ? "folder-name" : "file.ts"
                    }
                    className="h-6 px-2 font-mono text-[11px]"
                  />
                </div>
              ) : null}
              {node.children ? renderNodes(node.children, depth + 1) : null}
            </div>
          ) : null}
        </div>
      );
    });

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-9 shrink-0 items-center justify-between border-b border-border/60 px-2.5">
        <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          Explorer
        </span>
        {canEdit ? (
          <div className="flex items-center gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => startCreate("file", "")}
              title="New File"
              className="size-6"
            >
              <FilePlus className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => startCreate("folder", "")}
              title="New Folder"
              className="size-6"
            >
              <FolderPlus className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => setExpanded(new Set())}
              title="Collapse Folders"
              className="size-6"
            >
              <ChevronsDownUp className="size-3.5" />
            </Button>
          </div>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
        {creating && creating.parentPath === "" ? (
          <div className="mb-1 px-1">
            <Input
              autoFocus
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={() => void commitCreate()}
              onKeyDown={(e) => {
                if (e.key === "Enter") void commitCreate();
                if (e.key === "Escape") setCreating(null);
              }}
              placeholder={
                creating.kind === "folder" ? "folder-name" : "index.js"
              }
              className="h-6 px-2 font-mono text-[11px]"
            />
          </div>
        ) : null}

        {tree.length === 0 ? (
          <div className="px-2 py-6 text-center text-[11px] text-muted-foreground">
            Workspace is empty. Create a file or folder to begin.
          </div>
        ) : (
          renderNodes(tree, 0)
        )}
      </div>
    </div>
  );
}
