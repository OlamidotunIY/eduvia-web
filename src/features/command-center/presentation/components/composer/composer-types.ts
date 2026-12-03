import type { AiAttachmentDto } from "@/shared/api/generated";

export type ComposerFileAttachment = AiAttachmentDto & {
  id: string;
};

const TEXT_EXTENSIONS = new Set([
  "txt",
  "md",
  "markdown",
  "csv",
  "tsv",
  "json",
  "yaml",
  "yml",
  "xml",
  "html",
  "css",
  "js",
  "jsx",
  "ts",
  "tsx",
  "py",
  "sql",
  "tex",
]);

const MAX_TEXT_CHARS = 50_000;

function isTextReadableFile(file: File): boolean {
  if (file.type.startsWith("text/")) return true;
  if (
    file.type === "application/json" ||
    file.type === "application/xml" ||
    file.type === "application/javascript"
  ) {
    return true;
  }
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return TEXT_EXTENSIONS.has(ext);
}

/** Reads selected browser files into backend-compatible attachment payloads. */
export async function readFilesToAttachments(
  fileList: FileList,
): Promise<ComposerFileAttachment[]> {
  const files = Array.from(fileList);
  return Promise.all(
    files.map(async (file, index) => {
      let textContent: string | undefined;
      if (isTextReadableFile(file) && file.size <= 2_000_000) {
        try {
          const rawText = await file.text();
          textContent =
            rawText.length > MAX_TEXT_CHARS
              ? rawText.slice(0, MAX_TEXT_CHARS)
              : rawText;
        } catch {
          textContent = undefined;
        }
      }

      return {
        id: `${file.name}-${file.size}-${Date.now()}-${index}`,
        name: file.name,
        ...(file.type ? { mimeType: file.type } : {}),
        sizeBytes: file.size,
        ...(textContent ? { textContent } : {}),
      };
    }),
  );
}
