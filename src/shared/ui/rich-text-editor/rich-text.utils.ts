import DOMPurify from 'dompurify';

const HTML_TAG_PATTERN = /<\/?[a-z][\s\S]*>/i;

const ALLOWED_TAGS = [
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'strike',
  'h2',
  'h3',
  'ul',
  'ol',
  'li',
  'blockquote',
  'a',
  'code',
  'pre',
  'hr',
];

const ALLOWED_ATTR = ['href', 'target', 'rel', 'class', 'style'];

export function isRichTextHtml(value: string | null | undefined): boolean {
  if (!value) return false;
  return HTML_TAG_PATTERN.test(value);
}

export function sanitizeRichTextHtml(html: string): string {
  if (!html) return '';
  const clean = DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
  });
  return clean;
}

/**
 * Strips HTML markup to normalized plain text for accurate character counts,
 * search filtering, and card summary excerpts.
 */
export function stripRichTextToPlainText(
  value: string | null | undefined,
): string {
  if (!value) return '';
  if (!isRichTextHtml(value)) {
    return value.replace(/\s+/g, ' ').trim();
  }
  const withSpacing = value
    .replace(/<\/(p|div|h[1-6]|li|blockquote|br)>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '');

  if (typeof document !== 'undefined') {
    const el = document.createElement('textarea');
    el.innerHTML = withSpacing;
    return el.value.replace(/\s+/g, ' ').trim();
  }

  return withSpacing
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Converts legacy plain-text strings into paragraph HTML so Tiptap
 * preserves existing line breaks when editing older records.
 */
export function normalizeRichTextInput(value: string | null | undefined): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (isRichTextHtml(trimmed)) return trimmed;
  return trimmed
    .split(/\n{2,}/)
    .map((block) => `<p>${block.replace(/\n/g, '<br />')}</p>`)
    .join('');
}
