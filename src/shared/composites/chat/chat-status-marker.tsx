import type { ReactNode } from "react";
import { cn } from "cn";
import { Marker, MarkerContent, MarkerIcon } from "@/shared/ui/marker";
import { Message } from "@/shared/ui/message";
import { Spinner } from "@/shared/ui/spinner";

interface ChatStatusMarkerProps {
  children: ReactNode;
  showSpinner?: boolean;
  icon?: ReactNode;
  shimmer?: boolean;
  wrapInMessage?: boolean;
  className?: string;
}

/** Shared status / typing indicator using @shadcn/marker with optional Spinner and shimmer. */
export function ChatStatusMarker({
  children,
  showSpinner = false,
  icon,
  shimmer = true,
  wrapInMessage = true,
  className,
}: ChatStatusMarkerProps) {
  const marker = (
    <Marker role="status" className={className}>
      {(showSpinner || icon) && (
        <MarkerIcon>{icon ?? <Spinner />}</MarkerIcon>
      )}
      <MarkerContent className={cn(shimmer && "shimmer")}>
        {children}
      </MarkerContent>
    </Marker>
  );

  if (!wrapInMessage) return marker;

  return <Message>{marker}</Message>;
}
