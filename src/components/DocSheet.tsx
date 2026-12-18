import type { ReactNode } from 'react';
import type { RenderedBlock } from '../lib/engine';
import type { BlockEdit } from '../lib/engine';
import Editable from './Editable';
import { IconPlus, IconTrash, IconUndo } from './Icons';

interface Props {
  blocks: RenderedBlock[];
  stampSpace: boolean;
  interactive?: boolean;
  locked?: boolean;
  onEdit?: (id: string, patch: BlockEdit) => void;
  onDelete?: (id: string) => void;
  onAddAfter?: (id: string) => void;
  onRestore?: (id: string) => void;
}

const endsPunct = (s: string) => /[.:;!?]$/.test(s.trim());

export default function DocSheet({ blocks, stampSpace, interactive = false, locked = false, onEdit, onDelete, onAddAfter, onRestore }: Props) {
  const commit = (id: string, patch: BlockEdit) => onEdit?.(id, patch);

  const text = (b: RenderedBlock, className: string, as: 'div' | 'span' = 'div'): ReactNode =>
    interactive ? (
      <Editable as={as} className={className} value={b.text} onCommit={(v) => commit(b.id, { text: v })} ariaLabel="Edit text" />
    ) : (
      <div className={className}>{b.text}</div>
    );

  const toolbar = (b: RenderedBlock) =>
    interactive ? (
      <div
        className="absolute -right-[62px] top-0 z-10 flex w-[56px] flex-wrap justify-end gap-1 opacity-0 transition group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
        style={{ fontFamily: 'Inter Variable, Inter, system-ui, sans-serif' }}
      >
        <button type="button" title="Delete this section" aria-label="Delete this section" onClick={() => onDelete?.(b.id)} className="grid h-6 w-6 place-items-center rounded-md border border-red-200 bg-white text-red-600 shadow-sm hover:bg-red-50">
          <IconTrash width={14} height={14} />
        </button>
        <button type="button" title="Add a paragraph below" aria-label="Add a paragraph below" onClick={() => onAddAfter?.(b.id)} className="grid h-6 w-6 place-items-center rounded-md border border-emerald-200 bg-white text-emerald-700 shadow-sm hover:bg-emerald-50">
          <IconPlus width={14} height={14} />
        </button>
        {b.edited && (
          <button type="button" title="Restore original wording" aria-label="Restore original wording" onClick={() => onRestore?.(b.id)} className="grid h-6 w-6 place-items-center rounded-md border border-slate-300 bg-white text-slate-600 shadow-sm hover:bg-slate-50">
            <IconUndo width={14} height={14} />
          </button>
        )}
      </div>
    ) : null;

  const wrap = (b: RenderedBlock, inner: ReactNode, extra: { keepNext?: boolean; keepPrev?: boolean } = {}) => (
    <div
      key={b.id}
      data-block
      data-keep-next={extra.keepNext ? 'true' : undefined}
      data-keep-prev={extra.keepPrev ? 'true' : undefined}
      className={`doc-block ${interactive ? 'group' : ''}`}
    >
      {inner}
      {toolbar(b)}
    </div>
  );

  const renderBlock = (b: RenderedBlock): ReactNode => {
    switch (b.kind) {
      case 'title':
        return wrap(b, text(b, 'doc-title'), { keepNext: true });
      case 'subtitle':
        return wrap(b, text(b, 'doc-subtitle'), { keepNext: true });
      case 'meta':
        return wrap(b, text(b, 'doc-meta'));
      case 'heading':
        return wrap(b, text(b, 'doc-heading'), { keepNext: true });
      case 'para':
        return wrap(b, text(b, 'doc-para'));
      case 'center':
        return wrap(b, text(b, 'doc-center'));
      case 'note':
        return wrap(b, text(b, 'doc-note'));
      case 'bullet':
        return wrap(
          b,
          <div className="doc-bullet">
            <span className="doc-dot">•</span>
            {text(b, 'doc-body')}
          </div>
        );
      case 'clause':
        return wrap(
          b,
          <div className="doc-clause">
            <span className="doc-num">{b.number}.</span>
            <div className="doc-body">
              {b.lead ? (
                <>
                  {interactive ? (
                    <Editable as="span" multiline={false} className="font-bold" value={b.lead} onCommit={(v) => commit(b.id, { lead: v })} ariaLabel="Edit clause heading" />
                  ) : (
                    <strong>{b.lead}</strong>
                  )}
                  <strong>{endsPunct(b.lead) ? ' ' : '. '}</strong>
                </>
              ) : null}
              {interactive ? (
                <Editable as="span" value={b.text} onCommit={(v) => commit(b.id, { text: v })} ariaLabel="Edit clause text" />
              ) : (
                <span>{b.text}</span>
              )}
            </div>
          </div>
        );
      case 'sign': {
        const two = b.text2 !== undefined && b.text2 !== '';
        return wrap(
          b,
          <div className={`doc-sign ${two ? '' : 'single'}`}>
            <div>
              {interactive ? (
                <Editable className="sig-line" value={b.text} onCommit={(v) => commit(b.id, { text: v })} ariaLabel="Edit signature block" />
              ) : (
                <div className="sig-line">{b.text}</div>
              )}
            </div>
            {two && (
              <div>
                {interactive ? (
                  <Editable className="sig-line" value={b.text2 ?? ''} onCommit={(v) => commit(b.id, { text2: v })} ariaLabel="Edit second signature block" />
                ) : (
                  <div className="sig-line">{b.text2}</div>
                )}
              </div>
            )}
          </div>,
          { keepPrev: true }
        );
      }
      default:
        return null;
    }
  };

  const guard = (e: { preventDefault: () => void }) => {
    if (locked) e.preventDefault();
  };

  return (
    <div
      className={`doc-sheet ${locked ? 'no-copy' : ''}`}
      data-locked={locked ? 'true' : undefined}
      onContextMenu={guard}
      onCopy={guard}
      onCut={guard}
      onDragStart={guard}
    >
      {stampSpace && (
        <div className="doc-stamp-space" data-block>
          <div className="stamp-label no-export">Stamp paper / letterhead area (blank in PDF)</div>
        </div>
      )}
      {blocks.map(renderBlock)}
    </div>
  );
}
