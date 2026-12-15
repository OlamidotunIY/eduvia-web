import type { Editor } from '@tiptap/react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  Heading2,
  Heading3,
  Italic,
  Link2,
  Link2Off,
  List,
  ListOrdered,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo2,
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/shared/lib/utils';
import { Button } from '../button';
import { Input } from '../input';

export type RichTextEditorVariant = 'full' | 'compact' | 'chat';

interface RichTextToolbarProps {
  editor: Editor;
  variant: RichTextEditorVariant;
  disabled?: boolean;
}

interface ToolbarButtonProps {
  active?: boolean;
  disabled?: boolean;
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}

function ToolbarButton({
  active = false,
  disabled = false,
  title,
  onClick,
  children,
}: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => {
        // Keep focus inside the editor when clicking formatting buttons
        e.preventDefault();
      }}
      onClick={onClick}
      className={cn(
        'inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-40',
        active
          ? 'bg-primary/15 text-primary'
          : 'hover:bg-muted hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-border/80" />;
}

export function RichTextToolbar({
  editor,
  variant,
  disabled = false,
}: RichTextToolbarProps) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');

  const openLinkInput = () => {
    const existing = (editor.getAttributes('link').href as string) ?? '';
    setLinkUrl(existing);
    setLinkOpen((prev) => !prev);
  };

  const applyLink = () => {
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      setLinkOpen(false);
      return;
    }
    const href = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    editor
      .chain()
      .focus()
      .extendMarkRange('link')
      .setLink({ href, target: '_blank', rel: 'noopener noreferrer nofollow' })
      .run();
    setLinkOpen(false);
    setLinkUrl('');
  };

  return (
    <div className="border-b border-border/70 bg-muted/35 px-2 py-1.5">
      <div className="flex flex-wrap items-center gap-0.5">
        {variant === 'full' ? (
          <>
            <ToolbarButton
              title="Heading 2"
              active={editor.isActive('heading', { level: 2 })}
              disabled={disabled}
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 2 }).run()
              }
            >
              <Heading2 className="size-3.5" />
            </ToolbarButton>
            <ToolbarButton
              title="Heading 3"
              active={editor.isActive('heading', { level: 3 })}
              disabled={disabled}
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 3 }).run()
              }
            >
              <Heading3 className="size-3.5" />
            </ToolbarButton>
            <ToolbarDivider />
          </>
        ) : null}

        <ToolbarButton
          title="Bold"
          active={editor.isActive('bold')}
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          title="Italic"
          active={editor.isActive('italic')}
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          title="Underline"
          active={editor.isActive('underline')}
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <Underline className="size-3.5" />
        </ToolbarButton>
        {variant === 'full' || variant === 'chat' ? (
          <>
            <ToolbarButton
              title="Strikethrough"
              active={editor.isActive('strike')}
              disabled={disabled}
              onClick={() => editor.chain().focus().toggleStrike().run()}
            >
              <Strikethrough className="size-3.5" />
            </ToolbarButton>
            <ToolbarButton
              title="Inline code"
              active={editor.isActive('code')}
              disabled={disabled}
              onClick={() => editor.chain().focus().toggleCode().run()}
            >
              <Code className="size-3.5" />
            </ToolbarButton>
          </>
        ) : null}

        <ToolbarDivider />

        <ToolbarButton
          title="Bullet list"
          active={editor.isActive('bulletList')}
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          title="Numbered list"
          active={editor.isActive('orderedList')}
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="size-3.5" />
        </ToolbarButton>
        {variant === 'full' || variant === 'chat' ? (
          <ToolbarButton
            title="Blockquote"
            active={editor.isActive('blockquote')}
            disabled={disabled}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
          >
            <Quote className="size-3.5" />
          </ToolbarButton>
        ) : null}

        {variant === 'full' ? (
          <>
            <ToolbarDivider />
            <ToolbarButton
              title="Align left"
              active={editor.isActive({ textAlign: 'left' })}
              disabled={disabled}
              onClick={() => editor.chain().focus().setTextAlign('left').run()}
            >
              <AlignLeft className="size-3.5" />
            </ToolbarButton>
            <ToolbarButton
              title="Align center"
              active={editor.isActive({ textAlign: 'center' })}
              disabled={disabled}
              onClick={() =>
                editor.chain().focus().setTextAlign('center').run()
              }
            >
              <AlignCenter className="size-3.5" />
            </ToolbarButton>
            <ToolbarButton
              title="Align right"
              active={editor.isActive({ textAlign: 'right' })}
              disabled={disabled}
              onClick={() => editor.chain().focus().setTextAlign('right').run()}
            >
              <AlignRight className="size-3.5" />
            </ToolbarButton>
          </>
        ) : null}

        <ToolbarDivider />

        <ToolbarButton
          title="Add or edit link"
          active={editor.isActive('link') || linkOpen}
          disabled={disabled}
          onClick={openLinkInput}
        >
          <Link2 className="size-3.5" />
        </ToolbarButton>
        {editor.isActive('link') ? (
          <ToolbarButton
            title="Remove link"
            disabled={disabled}
            onClick={() => {
              editor.chain().focus().extendMarkRange('link').unsetLink().run();
              setLinkOpen(false);
            }}
          >
            <Link2Off className="size-3.5" />
          </ToolbarButton>
        ) : null}

        {variant === 'full' ? (
          <ToolbarButton
            title="Clear formatting"
            disabled={disabled}
            onClick={() =>
              editor.chain().focus().clearNodes().unsetAllMarks().run()
            }
          >
            <RemoveFormatting className="size-3.5" />
          </ToolbarButton>
        ) : null}

        <div className="ml-auto flex items-center gap-0.5">
          <ToolbarButton
            title="Undo"
            disabled={disabled || !editor.can().undo()}
            onClick={() => editor.chain().focus().undo().run()}
          >
            <Undo2 className="size-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Redo"
            disabled={disabled || !editor.can().redo()}
            onClick={() => editor.chain().focus().redo().run()}
          >
            <Redo2 className="size-3.5" />
          </ToolbarButton>
        </div>
      </div>

      {linkOpen ? (
        <div className="mt-2 flex items-center gap-2 border-t border-border/60 pt-2">
          <Input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                applyLink();
              } else if (e.key === 'Escape') {
                setLinkOpen(false);
              }
            }}
            placeholder="https://example.com"
            className="h-7 flex-1 text-xs bg-background"
          />
          <Button
            type="button"
            size="sm"
            className="h-7 px-2.5 text-xs"
            onClick={applyLink}
          >
            Apply
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => setLinkOpen(false)}
          >
            Cancel
          </Button>
        </div>
      ) : null}
    </div>
  );
}
