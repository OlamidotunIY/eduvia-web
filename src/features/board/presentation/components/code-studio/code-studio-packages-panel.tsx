import { Check, Download, Loader2, Package, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  codeEngineApi,
  type NpmSearchHit,
  type WorkspacePackagesState,
} from "../../../infrastructure/rest/code-engine.api";

interface CodeStudioPackagesPanelProps {
  packagesState: WorkspacePackagesState;
  canEdit: boolean;
  isEngineConnected: boolean;
  onInstallPackage: (name: string) => Promise<void>;
  onInstallPython: () => Promise<void>;
}

export function CodeStudioPackagesPanel({
  packagesState,
  canEdit,
  isEngineConnected,
  onInstallPackage,
  onInstallPython,
}: CodeStudioPackagesPanelProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<NpmSearchHit[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [installingKey, setInstallingKey] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      try {
        const hits = await codeEngineApi.searchNpm(trimmed);
        if (!cancelled) setResults(hits);
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const visibleResults = query.trim() ? results : [];

  const hasPython = packagesState.installedRuntimes.includes("python");
  const installedDeps = Object.entries(packagesState.dependencies);

  const handleInstallPkg = async (name: string) => {
    if (!canEdit || !isEngineConnected || installingKey) return;
    setInstallingKey(`pkg:${name}`);
    try {
      await onInstallPackage(name);
    } finally {
      setInstallingKey(null);
    }
  };

  const handleInstallPy = async () => {
    if (!canEdit || !isEngineConnected || installingKey) return;
    setInstallingKey("runtime:python");
    try {
      await onInstallPython();
    } finally {
      setInstallingKey(null);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-9 shrink-0 items-center justify-between border-b border-border/60 px-2.5">
        <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          Packages & Runtimes
        </span>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-2.5 text-xs">
        {/* Runtimes Section */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-medium text-muted-foreground">
            Runtimes
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/30 px-2.5 py-2">
            <div>
              <div className="font-medium text-foreground">Node.js & npm</div>
              <div className="text-[10px] text-muted-foreground">
                node · npm · yarn · pnpm
              </div>
            </div>
            <Badge variant="secondary" className="text-[10px]">
              Pre-installed
            </Badge>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/30 px-2.5 py-2">
            <div>
              <div className="font-medium text-foreground">Python 3.12</div>
              <div className="text-[10px] text-muted-foreground">
                python3 · pip · venv
              </div>
            </div>
            {hasPython ? (
              <Badge variant="secondary" className="gap-1 text-[10px]">
                <Check className="size-2.5 text-emerald-500" />
                Installed
              </Badge>
            ) : (
              <Button
                type="button"
                size="xs"
                variant="outline"
                disabled={!canEdit || !isEngineConnected || installingKey !== null}
                onClick={() => void handleInstallPy()}
                className="h-6 gap-1 px-2 text-[11px]"
              >
                {installingKey === "runtime:python" ? (
                  <Loader2 className="size-3 animate-spin" />
                ) : (
                  <Download className="size-3" />
                )}
                <span>Install</span>
              </Button>
            )}
          </div>
        </div>

        {/* npm Search & Install */}
        <div className="space-y-2">
          <div className="text-[11px] font-medium text-muted-foreground">
            Install npm Package
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search react, express, zod…"
              className="h-8 pl-8 text-xs"
            />
          </div>

          {isSearching ? (
            <div className="flex items-center gap-1.5 py-2 text-[11px] text-muted-foreground">
              <Loader2 className="size-3 animate-spin" />
              <span>Searching npm registry…</span>
            </div>
          ) : visibleResults.length > 0 ? (
            <div className="space-y-1">
              {visibleResults.map((hit) => {
                const already = Boolean(packagesState.dependencies[hit.name]);
                return (
                  <div
                    key={hit.name}
                    className="flex items-start justify-between gap-2 rounded-lg border border-border/60 bg-background/60 p-2"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-mono text-[11px] font-medium text-foreground">
                        {hit.name}
                      </div>
                      <div className="line-clamp-2 text-[10px] text-muted-foreground">
                        {hit.description || `v${hit.version}`}
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="xs"
                      variant={already ? "secondary" : "outline"}
                      disabled={
                        already ||
                        !canEdit ||
                        !isEngineConnected ||
                        installingKey !== null
                      }
                      onClick={() => void handleInstallPkg(hit.name)}
                      className="h-6 shrink-0 px-2 text-[10px]"
                    >
                      {installingKey === `pkg:${hit.name}` ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : already ? (
                        "Installed"
                      ) : (
                        "Install"
                      )}
                    </Button>
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>

        {/* Installed Dependencies */}
        {installedDeps.length > 0 ? (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Package className="size-3" />
              <span>Installed ({installedDeps.length})</span>
            </div>
            <div className="space-y-1">
              {installedDeps.map(([name, version]) => (
                <div
                  key={name}
                  className="flex items-center justify-between rounded-md bg-muted/40 px-2 py-1 font-mono text-[11px]"
                >
                  <span className="truncate text-foreground">{name}</span>
                  <span className="text-[10px] text-muted-foreground">
                    {version}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
