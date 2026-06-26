import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { slidesAdapter, type Block, type BlockSize } from '@multi-office/core';
import { useDoc } from '../store/document';
import { MediaImage } from '../components/MediaImage';
import { sizeClass, SIZES } from '../components/sizeClass';

/**
 * Vista Slides. Cada slide es un lienzo de proporción fija 16:9 (como PowerPoint). El contenido
 * se mide y se reduce con `transform: scale()` para caber sin cortarse (auto-encajar). Los
 * controles para mover bloques entre slides viven en un panel lateral, fuera del lienzo, así no
 * estorban. Cada bloque tiene tamaño de fuente propio (S/M/L/XL).
 */
const SLIDE_W = 960;
const SLIDE_H = 540;

export function SlidesView() {
  const { doc, updateBlock, addSlide, assignBlockToSlide } = useDoc();
  const [active, setActive] = useState(0);

  const model = useMemo(
    () => slidesAdapter.blocksToSlides(doc.blocks, doc.views),
    [doc.blocks, doc.views],
  );
  const byId = useMemo(() => new Map(doc.blocks.map((b) => [b.id, b])), [doc.blocks]);

  const slides = model.slides;
  if (slides.length === 0) {
    return (
      <div className="muted slides-empty">
        Sin slides. <button className="mini" onClick={() => addSlide()}>+ Nueva slide</button> o agrega bloques en Documento.
      </div>
    );
  }
  const idx = Math.min(active, slides.length - 1);
  const current = slides[idx];
  const blocks = current.blockIds.map((id) => byId.get(id)).filter(Boolean) as Block[];
  const titleBlock = blocks.find((b) => b.type === 'heading');
  const bodyBlocks = blocks.filter((b) => b !== titleBlock);

  return (
    <div className="slides-wrap">
      <div className="slide-rail">
        {slides.map((s, i) => {
          const head = s.blockIds.map((id) => byId.get(id)).find((b) => b?.type === 'heading');
          return (
            <button key={i} className={i === idx ? 'thumb active' : 'thumb'} onClick={() => setActive(i)}>
              <div className="thumb-title">{head && head.type === 'heading' ? head.text : `Slide ${i + 1}`}</div>
              {s.blockIds.length} bloque(s)
            </button>
          );
        })}
        <button className="thumb add-slide" onClick={() => addSlide()} title="Nueva slide">
          + Slide
        </button>
      </div>

      <div className="stage">
        <SlideCanvas>
          {blocks.length === 0 && (
            <div className="muted slide-hint">Slide vacía. Mueve bloques aquí desde el panel derecho, o agrega bloques en Documento.</div>
          )}
          {titleBlock && titleBlock.type === 'heading' && (
            <SlideTitle block={titleBlock} onChange={(p) => updateBlock(titleBlock.id, p)} />
          )}
          <div className="slide-body">
            {bodyBlocks.map((b) => (
              <SlideBody key={b.id} block={b} onChange={(patch) => updateBlock(b.id, patch)} />
            ))}
          </div>
        </SlideCanvas>

        <div className="slide-nav">
          <button disabled={idx === 0} onClick={() => setActive(idx - 1)}>‹ Anterior</button>
          <span>{idx + 1} / {slides.length}</span>
          <button disabled={idx === slides.length - 1} onClick={() => setActive(idx + 1)}>Siguiente ›</button>
        </div>
      </div>

      {/* Panel lateral: organizar bloques de esta slide (tamaño + mover a otra). */}
      <aside className="slide-panel">
        <div className="side-head">Bloques de esta slide</div>
        {blocks.length === 0 && <div className="muted">Vacía</div>}
        <ul className="panel-blocks">
          {blocks.map((b) => (
            <li key={b.id}>
              <span className="pb-label" title={blockPreview(b)}>{blockPreview(b)}</span>
              <SizeControl size={b.size} onChange={(size) => updateBlock(b.id, { size } as Partial<Block>)} />
              {slides.length > 1 && (
                <select
                  className="move-menu"
                  value=""
                  title="Mover a otra slide"
                  onChange={(e) => {
                    const i = Number(e.target.value);
                    if (!Number.isNaN(i)) assignBlockToSlide(b.id, i);
                    e.target.value = '';
                  }}
                >
                  <option value="">→</option>
                  {slides.map((_, i) => (i === idx ? null : <option key={i} value={i}>Slide {i + 1}</option>))}
                </select>
              )}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

/** Lienzo 16:9 que escala su contenido para que quepa sin cortarse. */
function SlideCanvas({ children }: { children: React.ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const measure = () => {
      // Escala para que el contenido natural (scrollHeight) quepa en SLIDE_H.
      const contentH = el.scrollHeight;
      const next = contentH > SLIDE_H ? SLIDE_H / contentH : 1;
      setScale(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  });

  return (
    <div className="slide" style={{ aspectRatio: `${SLIDE_W} / ${SLIDE_H}` }}>
      <div
        className="slide-fit"
        ref={inner}
        style={{ width: SLIDE_W, transform: `scale(${scale})`, transformOrigin: 'top left' }}
      >
        {children}
      </div>
    </div>
  );
}

function blockPreview(b: Block): string {
  switch (b.type) {
    case 'heading': return `▤ ${b.text || 'Título'}`;
    case 'paragraph': return `¶ ${b.text || 'Párrafo'}`;
    case 'list': return `• ${b.items[0] ?? 'Lista'}…`;
    case 'table': return `▦ Tabla ${b.rows.length}×${b.rows[0]?.length ?? 0}`;
    case 'image': return '🖼 Imagen';
  }
}

function SizeControl({ size, onChange }: { size?: BlockSize; onChange: (s: BlockSize) => void }) {
  return (
    <div className="size-control">
      {SIZES.map((s) => (
        <button
          key={s.value}
          className={(size ?? 'md') === s.value ? 'sz-btn on' : 'sz-btn'}
          onClick={() => onChange(s.value)}
          title={`Tamaño ${s.label}`}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}

function SlideTitle({ block, onChange }: { block: Block & { type: 'heading' }; onChange: (p: Partial<Block>) => void }) {
  return (
    <h1
      className={sizeClass(block.size)}
      contentEditable
      suppressContentEditableWarning
      onBlur={(e) => {
        const v = e.currentTarget.textContent ?? '';
        if (v !== block.text) onChange({ text: v } as Partial<Block>);
      }}
    >
      {block.text}
    </h1>
  );
}

function SlideBody({ block, onChange }: { block: Block; onChange: (patch: Partial<Block>) => void }) {
  const cls = sizeClass(block.size);
  switch (block.type) {
    case 'paragraph':
      return (
        <p
          className={cls}
          contentEditable
          suppressContentEditableWarning
          onBlur={(e) => {
            const v = e.currentTarget.textContent ?? '';
            if (v !== block.text) onChange({ text: v } as Partial<Block>);
          }}
        >
          {block.text}
        </p>
      );
    case 'list':
      return (
        <ul className={cls}>
          {block.items.map((it, i) => (
            <li
              key={i}
              contentEditable
              suppressContentEditableWarning
              onBlur={(e) => {
                const v = e.currentTarget.textContent ?? '';
                if (v !== it) {
                  const items = [...block.items];
                  items[i] = v;
                  onChange({ items } as Partial<Block>);
                }
              }}
            >
              {it}
            </li>
          ))}
        </ul>
      );
    case 'heading':
      return <h2 className={cls}>{block.text}</h2>;
    case 'table':
      return (
        <table className={`doc-table ${cls}`}>
          <tbody>
            {block.rows.map((row, r) => (
              <tr key={r}>{row.map((c, ci) => <td key={ci}>{c}</td>)}</tr>
            ))}
          </tbody>
        </table>
      );
    case 'image':
      return <MediaImage mediaId={block.mediaId} alt={block.alt} className="slide-img" />;
  }
}
