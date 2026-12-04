import { useMemo } from 'react';
import { cn } from '@/shared/lib/utils';
import './rich-text-editor.css';
import { isRichTextHtml, sanitizeRichTextHtml } from './rich-text.utils';

export interface RichTextContentProps {
  content: string | null | undefined;
  fallback?: React.ReactNode;
  className?: string;
}

export function RichTextContent({
  content,
  fallback = null,
  className,
}: RichTextContentProps) {
  const trimmed = content?.trim() ?? '';
  const isHtml = isRichTextHtml(trimmed);

  const sanitizedHtml = useMemo(
    () => (isHtml ? sanitizeRichTextHtml(trimmed) : ''),
    [isHtml, trimmed],
  );

  if (!trimmed) {
    return <>{fallback}</>;
  }

  if (!isHtml) {
    return (
      <p
        className={cn(
          'whitespace-pre-line text-sm leading-relaxed text-foreground/90',
          className,
        )}
      >
        {trimmed}
      </p>
    );
  }

  return (
    <div
      className={cn('eduvia-rich-text text-sm text-foreground/90', className)}
      dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
    />
  );
}
