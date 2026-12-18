import { useLayoutEffect, useRef } from 'react';
import type { ElementType } from 'react';

interface Props {
  value: string;
  onCommit: (next: string) => void;
  as?: 'div' | 'span';
  className?: string;
  /** Allow multi-line (Enter inserts a line break). Single-line commits on Enter. */
  multiline?: boolean;
  ariaLabel?: string;
}

/**
 * contentEditable that never lets React own its children, so browser edits and React renders cannot conflict.
 * The DOM text is synced from `value` whenever it is not being typed into.
 */
export default function Editable({ value, onCommit, as = 'div', className, multiline = true, ariaLabel }: Props) {
  const ref = useRef<HTMLElement | null>(null);
  const Tag = as as ElementType;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (document.activeElement === el) return;
    if (el.textContent !== value) el.textContent = value;
  }, [value]);

  const read = (el: HTMLElement) => (el.innerText ?? el.textContent ?? '').replace(/\u00a0/g, ' ').replace(/\n+$/g, '');

  return (
    <Tag
      ref={ref}
      className={className}
      contentEditable
      suppressContentEditableWarning
      spellCheck
      role="textbox"
      aria-label={ariaLabel ?? 'Editable text'}
      aria-multiline={multiline}
      onBlur={(e: React.FocusEvent<HTMLElement>) => {
        const next = read(e.currentTarget);
        if (next !== value) onCommit(next);
        else if (e.currentTarget.textContent !== value) e.currentTarget.textContent = value;
      }}
      onKeyDown={(e: React.KeyboardEvent<HTMLElement>) => {
        if (e.key === 'Enter' && !multiline) {
          e.preventDefault();
          e.currentTarget.blur();
        }
        if (e.key === 'Escape') {
          e.currentTarget.textContent = value;
          e.currentTarget.blur();
        }
      }}
      onPaste={(e: React.ClipboardEvent<HTMLElement>) => {
        // paste as plain text only
        e.preventDefault();
        const text = e.clipboardData.getData('text/plain');
        document.execCommand('insertText', false, text);
      }}
    />
  );
}
