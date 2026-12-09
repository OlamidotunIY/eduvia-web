export interface AudioVideoPrefs {
  camera: string;
  cameraLabel?: string;
  microphone: string;
  microphoneLabel?: string;
  speakers: string;
  speakersLabel?: string;
  noiseSuppression: boolean;
  echoCancellation: boolean;
  autoGain: boolean;
}

export const AUDIO_VIDEO_PREFS_STORAGE_KEY = "eduvia.settings.audioVideo.v1";
export const AUDIO_VIDEO_PREFS_EVENT = "eduvia:audio-video-prefs-changed";

export const DEFAULT_AUDIO_VIDEO_PREFS: AudioVideoPrefs = {
  camera: "default",
  microphone: "default",
  speakers: "default",
  noiseSuppression: true,
  echoCancellation: true,
  autoGain: true,
};

export function loadLocalAudioVideoPrefs(): AudioVideoPrefs {
  if (typeof window === "undefined") return { ...DEFAULT_AUDIO_VIDEO_PREFS };
  try {
    const raw = window.localStorage.getItem(AUDIO_VIDEO_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_VIDEO_PREFS };
    const parsed = JSON.parse(raw) as Partial<AudioVideoPrefs>;
    return {
      camera:
        typeof parsed.camera === "string" && parsed.camera.length > 0
          ? parsed.camera
          : "default",
      cameraLabel:
        typeof parsed.cameraLabel === "string" ? parsed.cameraLabel : undefined,
      microphone:
        typeof parsed.microphone === "string" && parsed.microphone.length > 0
          ? parsed.microphone
          : "default",
      microphoneLabel:
        typeof parsed.microphoneLabel === "string"
          ? parsed.microphoneLabel
          : undefined,
      speakers:
        typeof parsed.speakers === "string" && parsed.speakers.length > 0
          ? parsed.speakers
          : "default",
      speakersLabel:
        typeof parsed.speakersLabel === "string"
          ? parsed.speakersLabel
          : undefined,
      noiseSuppression:
        typeof parsed.noiseSuppression === "boolean"
          ? parsed.noiseSuppression
          : true,
      echoCancellation:
        typeof parsed.echoCancellation === "boolean"
          ? parsed.echoCancellation
          : true,
      autoGain:
        typeof parsed.autoGain === "boolean" ? parsed.autoGain : true,
    };
  } catch {
    return { ...DEFAULT_AUDIO_VIDEO_PREFS };
  }
}

export function saveLocalAudioVideoPrefs(prefs: AudioVideoPrefs): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      AUDIO_VIDEO_PREFS_STORAGE_KEY,
      JSON.stringify(prefs),
    );
    window.dispatchEvent(
      new CustomEvent<AudioVideoPrefs>(AUDIO_VIDEO_PREFS_EVENT, {
        detail: prefs,
      }),
    );
  } catch {
    // ignore storage quota errors
  }
}
