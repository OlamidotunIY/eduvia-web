import { ArrowUpRightIcon, GlobeIcon } from "lucide-react";
import type { AiCitation } from "@/shared/domain";
import { Button } from "@/shared/ui/button";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/shared/ui/hover-card";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/shared/ui/trace";

function safeHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function InlineCitation({ citation }: { citation: AiCitation }) {
  const label = citation.url ? safeHostname(citation.url) : citation.title;

  return (
    <HoverCard>
      <HoverCardTrigger
        delay={10}
        closeDelay={100}
        render={
          <Button variant="secondary" size="xs">
            {label}
          </Button>
        }
      />
      <HoverCardContent className="flex w-64 flex-col gap-1">
        <div className="font-medium">{citation.title}</div>
        {citation.description && (
          <p className="text-xs text-muted-foreground">
            {citation.description}
          </p>
        )}
        {citation.url && (
          <a
            href={citation.url}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-muted-foreground underline-offset-4 hover:underline"
          >
            {label}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}
      </HoverCardContent>
    </HoverCard>
  );
}

interface MessageSourcesProps {
  citations: AiCitation[];
}

export function MessageSources({ citations }: MessageSourcesProps) {
  const unique = citations.filter(
    (item, index, all) =>
      all.findIndex(
        (other) =>
          (other.url && other.url === item.url) || other.title === item.title,
      ) === index,
  );

  if (unique.length === 0) return null;

  return (
    <Trace>
      <TraceCollapsible>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceIcon>
              <GlobeIcon />
            </TraceIcon>
            <TraceTitle>
              Used {unique.length} {unique.length === 1 ? "source" : "sources"}
            </TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <Trace>
            {unique.map((source) =>
              source.url ? (
                <a
                  key={source.url}
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <TraceLine>
                    <TraceTitle>
                      {source.title || safeHostname(source.url)}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </TraceTitle>
                    <TraceIcon>
                      <ArrowUpRightIcon />
                    </TraceIcon>
                  </TraceLine>
                </a>
              ) : (
                <TraceLine key={source.title}>
                  <TraceTitle>{source.title}</TraceTitle>
                </TraceLine>
              ),
            )}
          </Trace>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}
