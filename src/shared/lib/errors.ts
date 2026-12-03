import { isAxiosError } from "axios";

export function extractErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: unknown; error?: { message?: unknown } }
      | undefined;
    const nested = data?.error?.message ?? data?.message;
    if (typeof nested === "string" && nested.trim().length > 0) {
      return nested;
    }
    if (Array.isArray(nested)) {
      const joined = nested
        .filter(
          (item): item is string =>
            typeof item === "string" && item.trim().length > 0,
        )
        .join(", ");
      if (joined) {
        return joined;
      }
    }
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}
