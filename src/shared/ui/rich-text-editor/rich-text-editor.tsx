import CharacterCount from '@tiptap/extension-character-count';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect } from 'react';
import { cn } from '@/shared/lib/utils';
import './rich-text-editor.css';
import {
  RichTextToolbar,
  type RichTextEditorVariant,
} from './rich-text-toolbar';
import {
  normalizeRichTextInput,
  stripRichTextToPlainText,
} from './rich-text.utils';

export interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  variant?: RichTextEditorVariant;
  minHeightClassName?: string;
  maxLength?: number;
  minLength?: number;
  showCharacterCount?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
  className?: string;
}

export function RichTextEditor({
  value,
  onChange,
  onBlur,
  placeholder = 'Start writing...',
  variant = 'full',
  minHeightClassName = 'min-h-[150px]',
  maxLength,
  minLength,
  showCharacterCount = false,
  disabled = false,
  invalid = false,
  autoFocus = false,
  className,
}: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading:
          variant === 'full' ? { levels: [2, 3] } : false,
        link: false,
        underline: false,
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          rel: 'noopener noreferrer nofollow',
          target: '_blank',
        },
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Placeholder.configure({
        placeholder,
      }),
      CharacterCount.configure(maxLength ? { limit: maxLength } : undefined),
    ],
    content: normalizeRichTextInput(value),
    editable: !disabled,
    autofocus: autoFocus ? 'end' : false,
    editorProps: {
      attributes: {
        class: cn(
          'eduvia-rich-text w-full px-3.5 py-3 text-sm focus:outline-none',
          minHeightClassName,
        ),
      },
    },
    onUpdate: ({ editor: instance }) => {
      const html = instance.getHTML();
      const plain = stripRichTextToPlainText(html);
      onChange(plain.length === 0 ? '' : html);
    },
    onBlur: () => {
      onBlur?.();
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled);
  }, [editor, disabled]);

  useEffect(() => {
    if (!editor) return;
    const normalized = normalizeRichTextInput(value);
    const currentHtml = editor.getHTML();
    const currentPlain = stripRichTextToPlainText(currentHtml);
    const nextPlain = stripRichTextToPlainText(normalized);

    if (nextPlain === '' && currentPlain === '') return;
    if (normalized !== currentHtml) {
      editor.commands.setContent(normalized, { emitUpdate: false });
    }
  }, [editor, value]);

  const charCount = editor
    ? editor.storage.characterCount.characters()
    : stripRichTextToPlainText(value).length;

  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border bg-background transition-colors',
        invalid
          ? 'border-destructive focus-within:ring-2 focus-within:ring-destructive/20'
          : 'border-input focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20',
        disabled && 'opacity-60 pointer-events-none',
        className,
      )}
    >
      {editor ? (
        <RichTextToolbar
          editor={editor}
          variant={variant}
          disabled={disabled}
        />
      ) : null}

      <EditorContent editor={editor} />

      {showCharacterCount || minLength || maxLength ? (
        <div className="flex items-center justify-between border-t border-border/50 bg-muted/20 px-3 py-1.5 text-[11px] text-muted-foreground">
          <span>
            {minLength ? `Minimum ${minLength} characters` : ''}
          </span>
          <span
            className={cn(
              minLength && charCount >= minLength
                ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                : '',
              maxLength && charCount > maxLength ? 'text-destructive' : '',
            )}
          >
            {maxLength
              ? `${charCount} / ${maxLength}`
              : minLength
                ? `${charCount} / ${minLength}+`
                : `${charCount} characters`}
          </span>
        </div>
      ) : null}
    </div>
  );
}
