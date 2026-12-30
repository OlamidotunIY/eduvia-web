import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  Mic,
  Volume2,
  Sliders,
  Play,
  Square,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Label } from "@/shared/ui/label";
import { Switch } from "@/shared/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  loadLocalAudioVideoPrefs,
  saveLocalAudioVideoPrefs,
  type AudioVideoPrefs,
} from "../../../application/audio-video-prefs";
import {
  useUpdateUserSettingsMutation,
  useUserSettingsQuery,
} from "../../../application/use-user-settings";

export function AudioVideoPanel() {
  const settingsQuery = useUserSettingsQuery();
  const updateSettings = useUpdateUserSettingsMutation();
  const hydratedRef = useRef(false);

  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [microphones, setMicrophones] = useState<MediaDeviceInfo[]>([]);
  const [speakersList, setSpeakersList] = useState<MediaDeviceInfo[]>([]);
  const [deviceError, setDeviceError] = useState<string | null>(null);

  const [initialPrefs] = useState<AudioVideoPrefs>(() =>
    loadLocalAudioVideoPrefs(),
  );
  const [camera, setCamera] = useState(initialPrefs.camera);
  const [microphone, setMicrophone] = useState(initialPrefs.microphone);
  const [speakers, setSpeakers] = useState(initialPrefs.speakers);
  const [noiseSuppression, setNoiseSuppression] = useState(
    initialPrefs.noiseSuppression,
  );
  const [echoCancellation, setEchoCancellation] = useState(
    initialPrefs.echoCancellation,
  );
  const [autoGain, setAutoGain] = useState(initialPrefs.autoGain);

  const [previewActive, setPreviewActive] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [testingAudio, setTestingAudio] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const previewStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const loadDevices = useCallback(async (requestPermission = false) => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices) return;
    setDeviceError(null);
    try {
      if (requestPermission) {
        const tempStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        tempStream.getTracks().forEach((t) => t.stop());
      }
      const devices = await navigator.mediaDevices.enumerateDevices();
      const vids = devices.filter((d) => d.kind === "videoinput" && d.deviceId);
      const mics = devices.filter((d) => d.kind === "audioinput" && d.deviceId);
      const outs = devices.filter((d) => d.kind === "audiooutput" && d.deviceId);
      setCameras(vids);
      setMicrophones(mics);
      setSpeakersList(outs);
    } catch (err) {
      setDeviceError(
        err instanceof Error
          ? err.message
          : "Camera/microphone permission is needed to list device names.",
      );
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void loadDevices(false);
    });
  }, [loadDevices]);

  // Resolve human-readable labels so <SelectValue> NEVER displays raw hardware device IDs
  const selectedCameraLabel =
    camera === "default"
      ? "Default System Camera"
      : cameras.find((c) => c.deviceId === camera)?.label ||
        (camera === initialPrefs.camera && initialPrefs.cameraLabel) ||
        "Selected Camera";

  const selectedMicLabel =
    microphone === "default"
      ? "Default System Microphone"
      : microphones.find((m) => m.deviceId === microphone)?.label ||
        (microphone === initialPrefs.microphone && initialPrefs.microphoneLabel) ||
        "Selected Microphone";

  const selectedSpeakerLabel =
    speakers === "default"
      ? "Default System Audio Output"
      : speakersList.find((s) => s.deviceId === speakers)?.label ||
        (speakers === initialPrefs.speakers && initialPrefs.speakersLabel) ||
        "Selected Speaker";

  // Hydrate persisted audio/video preferences from the database before syncing changes back
  useEffect(() => {
    const av = settingsQuery.data?.audioVideo as Record<string, unknown> | undefined;
    if (hydratedRef.current || settingsQuery.isLoading) return;
    hydratedRef.current = true;
    if (!av) return;
    if (typeof av.camera === "string" && av.camera.length > 0) setCamera(av.camera);
    if (typeof av.microphone === "string" && av.microphone.length > 0) setMicrophone(av.microphone);
    if (typeof av.speakers === "string" && av.speakers.length > 0) setSpeakers(av.speakers);
    if (typeof av.noiseSuppression === "boolean") setNoiseSuppression(av.noiseSuppression);
    if (typeof av.echoCancellation === "boolean") setEchoCancellation(av.echoCancellation);
    if (typeof av.autoGain === "boolean") setAutoGain(av.autoGain);
  }, [settingsQuery.data, settingsQuery.isLoading]);

  // Persist immediately to localStorage (machine-specific device IDs + labels) and sync to backend
  useEffect(() => {
    if (!hydratedRef.current) return;
    const payload: AudioVideoPrefs = {
      camera,
      cameraLabel: selectedCameraLabel,
      microphone,
      microphoneLabel: selectedMicLabel,
      speakers,
      speakersLabel: selectedSpeakerLabel,
      noiseSuppression,
      echoCancellation,
      autoGain,
    };
    saveLocalAudioVideoPrefs(payload);

    const timer = window.setTimeout(() => {
      updateSettings.mutate({ audioVideo: payload });
    }, 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    camera,
    microphone,
    speakers,
    noiseSuppression,
    echoCancellation,
    autoGain,
    selectedCameraLabel,
    selectedMicLabel,
    selectedSpeakerLabel,
  ]);

  const stopPreview = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    previewStreamRef.current?.getTracks().forEach((t) => t.stop());
    previewStreamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    setMicLevel(0);
    setPreviewActive(false);
  }, []);

  useEffect(() => {
    return () => stopPreview();
  }, [stopPreview]);

  const startPreview = async () => {
    stopPreview();
    setDeviceError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: camera && camera !== "default" ? { deviceId: { exact: camera } } : true,
        audio: {
          ...(microphone && microphone !== "default"
            ? { deviceId: { exact: microphone } }
            : {}),
          noiseSuppression,
          echoCancellation,
          autoGainControl: autoGain,
        },
      });
      previewStreamRef.current = stream;
      setPreviewActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const updateLevel = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((acc, v) => acc + v, 0) / data.length;
        setMicLevel(Math.min(100, Math.round((avg / 128) * 100)));
        rafRef.current = requestAnimationFrame(updateLevel);
      };
      updateLevel();
      void loadDevices(false);
    } catch (err) {
      setDeviceError(
        err instanceof Error ? err.message : "Could not access camera or microphone.",
      );
    }
  };

  const handleTestAudio = async () => {
    setTestingAudio(true);
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.55);
      window.setTimeout(() => {
        void ctx.close();
        setTestingAudio(false);
      }, 650);
    } catch {
      setTestingAudio(false);
    }
  };

  return (
    <div className="space-y-8 w-full">
      {/* Header */}
      <div className="border-b border-border/50 pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
            Audio & Video
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Select and test your system webcam, microphone, and output speakers for live lessons.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 text-xs gap-1.5 shrink-0"
          onClick={() => void loadDevices(true)}
        >
          <RefreshCw className="size-3.5" />
          <span>Detect Devices</span>
        </Button>
      </div>

      {deviceError && (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
          {deviceError}
        </p>
      )}

      {/* Video Device */}
      <div className="space-y-4 pb-6 border-b border-border/40">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Camera className="size-4 text-primary" />
          <span>Camera Input</span>
        </h3>

        <div className="space-y-3 w-full">
          <div className="space-y-1.5">
            <Label htmlFor="camera-select" className="text-xs font-medium text-muted-foreground">
              Webcam
            </Label>
            <Select value={camera} onValueChange={(v) => v && setCamera(v)}>
              <SelectTrigger id="camera-select" className="h-9 w-full text-xs">
                <SelectValue placeholder="Select camera">
                  {selectedCameraLabel}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default" className="text-xs">
                  Default System Camera
                </SelectItem>
                {cameras.map((cam, idx) => (
                  <SelectItem
                    key={cam.deviceId}
                    value={cam.deviceId}
                    className="text-xs"
                  >
                    {cam.label || `Camera ${idx + 1}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="relative aspect-video max-w-sm rounded-xl border border-border/70 bg-muted/40 overflow-hidden flex flex-col items-center justify-center text-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={previewActive ? "h-full w-full object-cover" : "hidden"}
            />
            {!previewActive && (
              <div className="p-4 flex flex-col items-center">
                <Camera className="size-8 text-muted-foreground/50 mb-2" />
                <span className="text-xs font-medium text-foreground">Camera Preview</span>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Start preview to test your camera and microphone live.
                </p>
              </div>
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs gap-1.5"
            onClick={() => (previewActive ? stopPreview() : void startPreview())}
          >
            {previewActive ? (
              <>
                <Square className="size-3.5 text-destructive" />
                <span>Stop Preview</span>
              </>
            ) : (
              <>
                <Play className="size-3.5 text-primary" />
                <span>Start Camera & Mic Test</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Audio Input (Microphone) */}
      <div className="space-y-4 pb-6 border-b border-border/40">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Mic className="size-4 text-primary" />
          <span>Microphone Input</span>
        </h3>

        <div className="space-y-3 w-full">
          <div className="space-y-1.5">
            <Label htmlFor="mic-select" className="text-xs font-medium text-muted-foreground">
              Microphone
            </Label>
            <Select value={microphone} onValueChange={(v) => v && setMicrophone(v)}>
              <SelectTrigger id="mic-select" className="h-9 w-full text-xs">
                <SelectValue placeholder="Select microphone">
                  {selectedMicLabel}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default" className="text-xs">
                  Default System Microphone
                </SelectItem>
                {microphones.map((mic, idx) => (
                  <SelectItem
                    key={mic.deviceId}
                    value={mic.deviceId}
                    className="text-xs"
                  >
                    {mic.label || `Microphone ${idx + 1}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Live Input Level Meter */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Input Level</span>
              <span>{previewActive ? `${micLevel}%` : "Inactive"}</span>
            </div>
            <div className="h-2 w-full rounded-full bg-muted overflow-hidden flex gap-0.5 p-0.5">
              <div
                className="h-full rounded-full bg-primary transition-all duration-75"
                style={{ width: `${micLevel}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Audio Output (Speakers) */}
      <div className="space-y-4 pb-6 border-b border-border/40">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Volume2 className="size-4 text-primary" />
          <span>Speakers & Sound Output</span>
        </h3>

        <div className="space-y-3 w-full">
          <div className="space-y-1.5">
            <Label htmlFor="speaker-select" className="text-xs font-medium text-muted-foreground">
              Output Device
            </Label>
            <Select value={speakers} onValueChange={(v) => v && setSpeakers(v)}>
              <SelectTrigger id="speaker-select" className="h-9 w-full text-xs">
                <SelectValue placeholder="Select output speaker">
                  {selectedSpeakerLabel}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default" className="text-xs">
                  Default System Audio Output
                </SelectItem>
                {speakersList.map((out, idx) => (
                  <SelectItem
                    key={out.deviceId}
                    value={out.deviceId}
                    className="text-xs"
                  >
                    {out.label || `Speaker ${idx + 1}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleTestAudio()}
            className="h-8 text-xs gap-1.5"
          >
            {testingAudio ? (
              <>
                <Volume2 className="size-3.5 text-primary animate-pulse" />
                <span>Playing test tone...</span>
              </>
            ) : (
              <>
                <Play className="size-3.5" />
                <span>Test Speakers</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Audio Enhancement Toggles */}
      <div className="space-y-4 pb-6 border-b border-border/40">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Sliders className="size-4 text-primary" />
          <span>Speech Processing</span>
        </h3>

        <div className="divide-y divide-border/30">
          <div className="flex items-start justify-between gap-4 py-3">
            <div className="space-y-0.5">
              <span className="text-xs sm:text-sm font-medium text-foreground">
                AI Background Noise Suppression
              </span>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Filter out keyboard clicks, ambient family chatter, and air conditioning hum.
              </p>
            </div>
            <Switch
              checked={noiseSuppression}
              onCheckedChange={setNoiseSuppression}
              aria-label="Toggle Background Noise Suppression"
            />
          </div>

          <div className="flex items-start justify-between gap-4 py-3">
            <div className="space-y-0.5">
              <span className="text-xs sm:text-sm font-medium text-foreground">
                Acoustic Echo Cancellation
              </span>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Prevent audio feedback loops when not wearing headphones.
              </p>
            </div>
            <Switch
              checked={echoCancellation}
              onCheckedChange={setEchoCancellation}
              aria-label="Toggle Acoustic Echo Cancellation"
            />
          </div>

          <div className="flex items-start justify-between gap-4 py-3">
            <div className="space-y-0.5">
              <span className="text-xs sm:text-sm font-medium text-foreground">
                Automatic Microphone Gain Control
              </span>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Automatically normalize voice volume so tutors and students hear each other clearly.
              </p>
            </div>
            <Switch
              checked={autoGain}
              onCheckedChange={setAutoGain}
              aria-label="Toggle Automatic Gain Control"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
