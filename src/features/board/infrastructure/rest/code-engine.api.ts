import { apiClient } from "@/shared/api";

export interface CodeSessionBootstrap {
  engineUrl: string;
  workspaceId: string;
  token: string;
  canWrite: boolean;
}

export interface CodeFsNode {
  name: string;
  path: string;
  kind: "file" | "folder";
  children?: CodeFsNode[];
}

export interface NpmSearchHit {
  name: string;
  version: string;
  description: string;
}

export interface WorkspacePackagesState {
  installedRuntimes: Array<"node" | "python">;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
}

export interface GitStatusResponse {
  branch: string;
  hasRemote: boolean;
  changes: Array<{ path: string; status: string }>;
}

function unwrapEnvelope<T>(raw: unknown): T {
  if (
    raw &&
    typeof raw === "object" &&
    "data" in (raw as Record<string, unknown>) &&
    (raw as Record<string, unknown>).data !== undefined
  ) {
    return (raw as { data: T }).data;
  }
  return raw as T;
}

async function engineFetch<T>(
  session: CodeSessionBootstrap,
  path: string,
  init?: RequestInit,
): Promise<T> {
  const base = session.engineUrl.replace(/\/+$/, "");
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.token}`,
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Code Engine HTTP ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const codeEngineApi = {
  issueSession: (boardId: string, workspaceKey: string) =>
    apiClient
      .post<unknown>(`/boards/${boardId}/code-session`, { workspaceKey })
      .then((res) => unwrapEnvelope<CodeSessionBootstrap>(res.data)),

  listTree: (session: CodeSessionBootstrap) =>
    engineFetch<{ tree: CodeFsNode[] }>(
      session,
      `/v1/workspaces/${session.workspaceId}/files/tree`,
    ).then((r) => r.tree ?? []),

  readFile: (session: CodeSessionBootstrap, path: string) =>
    engineFetch<{ content: string }>(
      session,
      `/v1/workspaces/${session.workspaceId}/files/content?path=${encodeURIComponent(path)}`,
    ).then((r) => r.content ?? ""),

  writeFile: (session: CodeSessionBootstrap, path: string, content: string) =>
    engineFetch<void>(
      session,
      `/v1/workspaces/${session.workspaceId}/files/content`,
      {
        method: "PUT",
        body: JSON.stringify({ path, content }),
      },
    ),

  mkdir: (session: CodeSessionBootstrap, path: string) =>
    engineFetch<void>(
      session,
      `/v1/workspaces/${session.workspaceId}/files/mkdir`,
      {
        method: "POST",
        body: JSON.stringify({ path }),
      },
    ),

  renamePath: (
    session: CodeSessionBootstrap,
    fromPath: string,
    toPath: string,
  ) =>
    engineFetch<void>(
      session,
      `/v1/workspaces/${session.workspaceId}/files/rename`,
      {
        method: "POST",
        body: JSON.stringify({ fromPath, toPath }),
      },
    ),

  deletePath: (session: CodeSessionBootstrap, path: string) =>
    engineFetch<void>(
      session,
      `/v1/workspaces/${session.workspaceId}/files?path=${encodeURIComponent(path)}`,
      { method: "DELETE" },
    ),

  getPackages: (session: CodeSessionBootstrap) =>
    engineFetch<WorkspacePackagesState>(
      session,
      `/v1/workspaces/${session.workspaceId}/packages`,
    ),

  searchNpm: async (query: string): Promise<NpmSearchHit[]> => {
    const q = query.trim();
    if (!q) return [];
    const res = await fetch(
      `https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(q)}&size=12`,
    );
    if (!res.ok) return [];
    const json = (await res.json()) as {
      objects?: Array<{
        package?: { name?: string; version?: string; description?: string };
      }>;
    };
    return (json.objects ?? [])
      .filter((item) => item.package?.name)
      .map((item) => ({
        name: item.package!.name!,
        version: item.package!.version ?? "",
        description: item.package!.description ?? "",
      }));
  },

  installPackage: (
    session: CodeSessionBootstrap,
    input: { ecosystem: "npm" | "pip"; name: string; dev?: boolean },
  ) =>
    engineFetch<{ ok: boolean; output?: string }>(
      session,
      `/v1/workspaces/${session.workspaceId}/packages/install`,
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    ),

  installRuntime: (
    session: CodeSessionBootstrap,
    runtime: "python",
  ) =>
    engineFetch<{ ok: boolean; installedRuntimes: Array<"node" | "python"> }>(
      session,
      `/v1/workspaces/${session.workspaceId}/runtimes/install`,
      {
        method: "POST",
        body: JSON.stringify({ runtime }),
      },
    ),

  getGitStatus: (session: CodeSessionBootstrap) =>
    engineFetch<GitStatusResponse>(
      session,
      `/v1/workspaces/${session.workspaceId}/git/status`,
    ),

  gitCommitAndPush: (
    session: CodeSessionBootstrap,
    input: { message: string; push?: boolean },
  ) =>
    engineFetch<{ ok: boolean; output?: string }>(
      session,
      `/v1/workspaces/${session.workspaceId}/git/commit`,
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    ),

  buildPtyWsUrl: (session: CodeSessionBootstrap): string => {
    const wsBase = session.engineUrl
      .replace(/^https:/i, "wss:")
      .replace(/^http:/i, "ws:")
      .replace(/\/+$/, "");
    return `${wsBase}/v1/workspaces/${session.workspaceId}/pty?token=${encodeURIComponent(session.token)}`;
  },
};
