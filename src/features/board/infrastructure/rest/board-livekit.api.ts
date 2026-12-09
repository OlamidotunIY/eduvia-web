import { apiClient } from "@/shared/api";

export interface LiveKitTokenResponse {
  token: string;
  url: string;
  roomName: string;
  role: "teacher" | "student";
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

export const boardLiveKitApi = {
  issueToken: (boardId: string, displayName?: string) =>
    apiClient
      .post<unknown>(`/boards/${boardId}/livekit/token`, { displayName })
      .then((res) => unwrapEnvelope<LiveKitTokenResponse>(res.data)),

  muteParticipant: (
    boardId: string,
    input: { targetIdentity: string; trackSid: string; muted?: boolean },
  ) =>
    apiClient
      .post<unknown>(`/boards/${boardId}/livekit/mute`, input)
      .then((res) => unwrapEnvelope<{ ok: boolean }>(res.data)),
};
