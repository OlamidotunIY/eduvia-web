import type { ComponentPropsWithoutRef } from "react";
import { Streamdown, type Components } from "streamdown";
import { cjk } from "@streamdown/cjk";
import { code } from "@streamdown/code";
import { math } from "@streamdown/math";
import { mermaid } from "@streamdown/mermaid";
import { cn } from "cn";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from "@/shared/ui/code-block";
import { useHighlightedCode } from "@/shared/hooks/use-highlighted-code";

function FencedCodeBlock({
  code: value,
  language,
}: {
  code: string;
  language: string;
}) {
  const lines = useHighlightedCode(value, language);

  return (
    <CodeBlock className="my-3">
      <CodeBlockHeader>
        <CodeBlockTitle>{language || "text"}</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton value={value} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent lineNumbers>
        {lines.map((line, index) => (
          <CodeBlockLine key={index}>{line}</CodeBlockLine>
        ))}
      </CodeBlockContent>
    </CodeBlock>
  );
}

const streamdownPlugins = {
  code,
  mermaid,
  math,
  cjk,
};

const markdownComponents: Components = {
  h1: ({ children }) => (
    <h1 className="mt-4 mb-2 text-lg font-bold tracking-tight text-foreground first:mt-0">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="mt-4 mb-2 text-base font-semibold tracking-tight text-foreground first:mt-0">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="mt-3 mb-1.5 text-sm font-semibold text-foreground first:mt-0">
      {children}
    </h3>
  ),
  h4: ({ children }) => (
    <h4 className="mt-2.5 mb-1 text-sm font-medium text-foreground first:mt-0">
      {children}
    </h4>
  ),
  p: ({ children }) => (
    <p className="my-2 text-sm sm:text-[14.5px] leading-relaxed text-foreground/95 first:mt-0 last:mb-0">
      {children}
    </p>
  ),
  ul: ({ children }) => (
    <ul className="my-2 ml-5 list-disc space-y-1 text-sm sm:text-[14.5px] leading-relaxed text-foreground/95">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="my-2 ml-5 list-decimal space-y-1 text-sm sm:text-[14.5px] leading-relaxed text-foreground/95">
      {children}
    </ol>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-2.5 border-l-2 border-primary/50 pl-3 text-sm italic text-muted-foreground">
      {children}
    </blockquote>
  ),
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-primary underline underline-offset-2 hover:text-primary/80"
    >
      {children}
    </a>
  ),
  pre: ({ children }) => <>{children}</>,
  code: ({
    className,
    children,
    ...props
  }: ComponentPropsWithoutRef<"code">) => {
    const match = /language-([\w-]+)/.exec(className || "");
    const language = match?.[1]?.toLowerCase();
    const raw = String(children ?? "").replace(/\n$/, "");
    const isBlock = Boolean(match) || raw.includes("\n");

    if (isBlock && language !== "mermaid") {
      return <FencedCodeBlock code={raw} language={language || "text"} />;
    }

    return (
      <code
        className={cn(
          "rounded-md border border-border/50 bg-muted/60 px-1.5 py-0.5 font-mono text-[12px] text-foreground",
          className,
        )}
        {...props}
      >
        {children}
      </code>
    );
  },
};

export interface MarkdownProps {
  children: string;
  isStreaming?: boolean;
  className?: string;
}

export function Markdown({
  children,
  isStreaming = false,
  className,
}: MarkdownProps) {
  return (
    <div className={cn("min-w-0 break-words", className)}>
      <Streamdown
        isAnimating={isStreaming}
        plugins={streamdownPlugins}
        components={markdownComponents}
      >
        {children}
      </Streamdown>
    </div>
  );
}
