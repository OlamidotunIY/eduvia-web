import {
  DEFAULT_SYSTEM_SETTINGS,
  systemSettingsStore,
  type MediaModuleSettings,
} from "@/shared/store";

export type AudioVideoPrefs = MediaModuleSettings;

export const AUDIO_VIDEO_PREFS_STORAGE_KEY = "eduvia.settings.audioVideo.v1";
export const AUDIO_VIDEO_PREFS_EVENT = "eduvia:audio-video-prefs-changed";

export const DEFAULT_AUDIO_VIDEO_PREFS: AudioVideoPrefs = {
  ...DEFAULT_SYSTEM_SETTINGS.media,
};

export function loadLocalAudioVideoPrefs(): AudioVideoPrefs {
  const media = systemSettingsStore.getState().media;
  return {
    camera:
      typeof media.camera === "string" && media.camera.length > 0
        ? media.camera
        : "default",
    cameraLabel:
      typeof media.cameraLabel === "string" ? media.cameraLabel : undefined,
    microphone:
      typeof media.microphone === "string" && media.microphone.length > 0
        ? media.microphone
        : "default",
    microphoneLabel:
      typeof media.microphoneLabel === "string"
        ? media.microphoneLabel
        : undefined,
    speakers:
      typeof media.speakers === "string" && media.speakers.length > 0
        ? media.speakers
        : "default",
    speakersLabel:
      typeof media.speakersLabel === "string" ? media.speakersLabel : undefined,
    noiseSuppression:
      typeof media.noiseSuppression === "boolean"
        ? media.noiseSuppression
        : true,
    echoCancellation:
      typeof media.echoCancellation === "boolean"
        ? media.echoCancellation
        : true,
    autoGain: typeof media.autoGain === "boolean" ? media.autoGain : true,
  };
}

export function saveLocalAudioVideoPrefs(prefs: AudioVideoPrefs): void {
  systemSettingsStore.getState().setMediaSettings(prefs);
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(
      new CustomEvent<AudioVideoPrefs>(AUDIO_VIDEO_PREFS_EVENT, {
        detail: prefs,
      }),
    );
  } catch {
    // ignore storage/event dispatch errors
  }
}
