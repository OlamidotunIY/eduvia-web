import { ArrowLeft, Monitor, Smartphone } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/shared/ui/button";
import { Logo } from "@/shared/ui/logo";

/**
 * Detects mobile/tablet browsers — including when the user toggles
 * "Request Desktop Site" — without blocking real laptops or touchscreen PCs.
 */
export function isMobileOrTabletWebDevice(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }

  const ua = navigator.userAgent || "";
  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet/i.test(ua)) {
    return true;
  }

  // iPadOS / iOS "Desktop Site" reports Macintosh / MacIntel with multi-touch.
  const isTouchMac =
    (navigator.platform === "MacIntel" || /Macintosh/i.test(ua)) &&
    navigator.maxTouchPoints > 1;
  if (isTouchMac) {
    return true;
  }

  // Mobile/tablet browsers in "Desktop Site" mode still have primary coarse pointer
  // and no hover capability (unlike touchscreen laptops which have fine pointer + hover).
  const hasTouch = navigator.maxTouchPoints > 0;
  const primaryCoarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  const noHover = window.matchMedia?.("(hover: none)").matches ?? false;
  const anyFinePointer = window.matchMedia?.("(any-pointer: fine)").matches ?? false;
  if (hasTouch && primaryCoarse && noHover && !anyFinePointer) {
    return true;
  }

  // Small physical screen with touch (catches zoomed-out Desktop Site on phones).
  const minPhysicalSide = Math.min(window.screen?.width ?? 9999, window.screen?.height ?? 9999);
  if (hasTouch && minPhysicalSide > 0 && minPhysicalSide < 768 && !anyFinePointer) {
    return true;
  }

  return false;
}

export function MobileBoardBlockedView() {
  const navigate = useNavigate();

  return (
    <div className="flex h-full min-h-0 w-full items-center justify-center bg-background p-6">
      <div className="w-full max-w-sm space-y-6 text-center">
        <div className="flex justify-center">
          <Logo size="lg" />
        </div>

        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20">
          <Smartphone className="size-6" />
        </div>

        <div className="space-y-2">
          <h1 className="font-heading text-xl font-semibold tracking-tight text-foreground">
            Open in the Eduvia Mobile App
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            The interactive lesson board isn&apos;t available in mobile web
            browsers. Join this lesson from the{" "}
            <span className="font-medium text-foreground">Eduvia Mobile App</span>{" "}
            or open it on a laptop or desktop computer.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card/60 p-3.5 text-left text-xs text-muted-foreground space-y-1.5">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <Monitor className="size-4 text-primary shrink-0" />
            <span>Where you can use the Lesson Board</span>
          </div>
          <p className="leading-relaxed">
            • Eduvia Mobile App (iOS &amp; Android — full touch &amp; stylus support)
            <br />• Desktop or laptop web browser
          </p>
        </div>

        <Button
          variant="outline"
          className="w-full gap-2"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="size-4" />
          Go back
        </Button>
      </div>
    </div>
  );
}
