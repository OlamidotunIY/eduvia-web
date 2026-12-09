import { WebContainer, type FileSystemTree } from "@webcontainer/api";

let webcontainerPromise: Promise<WebContainer> | null = null;

/**
 * Convert a flat path map ({ "src/App.jsx": "..." }) into a WebContainer FileSystemTree.
 */
export function buildFileSystemTree(
  files: Record<string, string>,
): FileSystemTree {
  const root: FileSystemTree = {};
  for (const [rawPath, contents] of Object.entries(files)) {
    const segments = rawPath
      .replace(/^\/+/, "")
      .split("/")
      .filter(Boolean);
    let cursor = root;
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const isLast = i === segments.length - 1;
      if (isLast) {
        cursor[seg] = { file: { contents } };
      } else {
        const existing = cursor[seg];
        if (!existing || !("directory" in existing)) {
          cursor[seg] = { directory: {} };
        }
        cursor = (cursor[seg] as { directory: FileSystemTree }).directory;
      }
    }
  }
  return root;
}

export async function getSharedWebContainer(): Promise<WebContainer> {
  if (!window.crossOriginIsolated) {
    throw new Error(
      "Cross-Origin Isolation (COOP/COEP) is not active in this browser tab. Reload the page on Vite dev server to boot WebContainers.",
    );
  }
  if (!webcontainerPromise) {
    webcontainerPromise = WebContainer.boot();
  }
  return webcontainerPromise;
}

export async function writeFileToWebContainer(
  container: WebContainer,
  filePath: string,
  content: string,
): Promise<void> {
  const clean = filePath.replace(/^\/+/, "");
  const parts = clean.split("/");
  if (parts.length > 1) {
    const dir = parts.slice(0, -1).join("/");
    await container.fs.mkdir(dir, { recursive: true });
  }
  await container.fs.writeFile(clean, content);
}
