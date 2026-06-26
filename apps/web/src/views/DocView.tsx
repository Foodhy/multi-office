import { newBlockId, type Block } from '@multi-office/core';
import { useDoc } from '../store/document';
import { ImagePicker } from '../components/ImagePicker';
import { MediaImage } from '../components/MediaImage';
import { sizeClass, SIZES } from '../components/sizeClass';

/**
 * Vista Documento: bloques en orden lineal, tipo Word. Cada bloque es editable in-place
 * (contentEditable) y trae controles (subir/bajar/borrar). Editar/mover/borrar actualiza la
 * lista global → se refleja en Hoja y Slides.
 */
export function DocView() {
  const { doc, updateBlock, addBlock, removeBlock, moveBlock, addMedia } = useDoc();

  return (
    <div className="doc-sheet">
      {doc.blocks.map((b, i) => (
        <div className="doc-block" key={b.id}>
          <div className="block-tools">
            <button title="Subir" disabled={i === 0} onClick={() => moveBlock(b.id, -1)}>↑</button>
            <button title="Bajar" disabled={i === doc.blocks.length - 1} onClick={() => moveBlock(b.id, 1)}>↓</button>
            <button title="Borrar" className="danger" onClick={() => removeBlock(b.id)}>✕</button>
          </div>
          <div className="doc-block-main">
            <BlockEditor block={b} onChange={(patch) => updateBlock(b.id, patch)} />
            <div className="size-control doc-size">
              {SIZES.map((s) => (
                <button
                  key={s.value}
                  className={(b.size ?? 'md') === s.value ? 'sz-btn on' : 'sz-btn'}
                  onClick={() => updateBlock(b.id, { size: s.value } as Partial<Block>)}
                  title={`Tamaño ${s.label}`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      ))}

      <div className="block-add">
        <button onClick={() => addBlock({ id: newBlockId('h'), type: 'heading', level: 2, text: 'Nuevo título' })}>+ Título</button>
        <button onClick={() => addBlock({ id: newBlockId('p'), type: 'paragraph', text: 'Nuevo párrafo' })}>+ Párrafo</button>
        <button onClick={() => addBlock({ id: newBlockId('l'), type: 'list', ordered: false, items: ['Item'] })}>+ Lista</button>
        <button onClick={() => addBlock({ id: newBlockId('t'), type: 'table', rows: [['', ''], ['', '']] })}>+ Tabla</button>
        <ImagePicker
          label="+ Imagen"
          onPick={(mime, data) => {
            const mediaId = addMedia(mime, data);
            addBlock({ id: newBlockId('i'), type: 'image', mediaId });
          }}
        />
      </div>
    </div>
  );
}

function BlockEditor({ block, onChange }: { block: Block; onChange: (patch: Partial<Block>) => void }) {
  // Si el bloque define tamaño, se aplica `.sz-*` (gana al tamaño base por especificidad CSS).
  const sz = block.size ? ` ${sizeClass(block.size)}` : '';
  switch (block.type) {
    case 'heading': {
      const cls = block.level <= 1 ? 'doc-h1' : block.level === 2 ? 'doc-h2' : 'doc-h3';
      return <Editable className={cls + sz} text={block.text} onCommit={(text) => onChange({ text } as Partial<Block>)} />;
    }
    case 'paragraph':
      return <Editable className={'doc-p' + sz} text={block.text} onCommit={(text) => onChange({ text } as Partial<Block>)} />;
    case 'list':
      return (
        <ul className={'doc-list' + sz}>
          {block.items.map((it, i) => (
            <li key={i}>
              <Editable
                className=""
                text={it}
                inline
                onCommit={(text) => {
                  const items = [...block.items];
                  items[i] = text;
                  onChange({ items } as Partial<Block>);
                }}
              />
              {block.items.length > 1 && (
                <button
                  className="mini danger"
                  title="Quitar item"
                  onClick={() => onChange({ items: block.items.filter((_, k) => k !== i) } as Partial<Block>)}
                >
                  ✕
                </button>
              )}
            </li>
          ))}
          <li>
            <button className="mini" onClick={() => onChange({ items: [...block.items, 'Item'] } as Partial<Block>)}>
              + item
            </button>
          </li>
        </ul>
      );
    case 'table':
      return <TableEditor rows={block.rows} onChange={(rows) => onChange({ rows } as Partial<Block>)} />;
    case 'image':
      return <MediaImage mediaId={block.mediaId} alt={block.alt} className="doc-img" />;
  }
}

function TableEditor({ rows, onChange }: { rows: string[][]; onChange: (rows: string[][]) => void }) {
  const cols = Math.max(1, ...rows.map((r) => r.length));
  const setCell = (r: number, c: number, v: string) => {
    const next = rows.map((row) => [...row]);
    next[r][c] = v;
    onChange(next);
  };
  const addRow = () => onChange([...rows, Array(cols).fill('')]);
  const addCol = () => onChange(rows.map((row) => [...row, '']));
  const delRow = (r: number) => onChange(rows.filter((_, k) => k !== r));
  const delCol = (c: number) => onChange(rows.map((row) => row.filter((_, k) => k !== c)));

  return (
    <div className="table-wrap">
      <table className="doc-table">
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              {Array.from({ length: cols }, (_, c) => (
                <td key={c}>
                  <Editable className="" text={row[c] ?? ''} inline onCommit={(v) => setCell(r, c, v)} />
                </td>
              ))}
              <td className="table-ctl">
                {rows.length > 1 && <button className="mini danger" title="Borrar fila" onClick={() => delRow(r)}>✕</button>}
              </td>
            </tr>
          ))}
          <tr>
            {Array.from({ length: cols }, (_, c) => (
              <td key={c} className="table-ctl">
                {cols > 1 && <button className="mini danger" title="Borrar columna" onClick={() => delCol(c)}>✕</button>}
              </td>
            ))}
            <td />
          </tr>
        </tbody>
      </table>
      <div className="table-add">
        <button className="mini" onClick={addRow}>+ fila</button>
        <button className="mini" onClick={addCol}>+ columna</button>
      </div>
    </div>
  );
}

/** Texto editable in-place. Commitea onBlur para no re-renderizar en cada tecla. */
function Editable({
  text,
  className,
  inline,
  onCommit,
}: {
  text: string;
  className: string;
  inline?: boolean;
  onCommit: (text: string) => void;
}) {
  const Tag = inline ? 'span' : 'div';
  return (
    <Tag
      className={className}
      contentEditable
      suppressContentEditableWarning
      onBlur={(e) => {
        const v = e.currentTarget.textContent ?? '';
        if (v !== text) onCommit(v);
      }}
    >
      {text}
    </Tag>
  );
}
