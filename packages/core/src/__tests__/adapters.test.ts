import { describe, it, expect } from 'vitest';
import type { Block } from '../blocks.js';
import { blocksToSheet, sheetToBlocks } from '../adapters/sheet.js';
import { blocksToDoc, docToBlocks } from '../adapters/doc.js';
import { blocksToSlides, slidesToViews } from '../adapters/slides.js';
import type { MoxViews } from '../document.js';

const blocks: Block[] = [
  { id: 'h1', type: 'heading', level: 1, text: 'Título' },
  { id: 'p1', type: 'paragraph', text: 'Párrafo.' },
  { id: 'l1', type: 'list', ordered: false, items: ['uno', 'dos'] },
  { id: 't1', type: 'table', rows: [['a', 'b'], ['c', 'd']] },
  { id: 'i1', type: 'image', mediaId: 'm1', alt: 'pic' },
];

describe('doc adapter', () => {
  it('round-trip identidad', () => {
    expect(docToBlocks(blocksToDoc(blocks))).toEqual(blocks);
  });
});

describe('sheet adapter', () => {
  it('blocks -> sheet -> blocks preserva contenido e ids', () => {
    const sheet = blocksToSheet(blocks);
    expect(sheetToBlocks(sheet)).toEqual(blocks);
  });

  it('editar una celda se refleja en el bloque correcto', () => {
    const sheet = blocksToSheet(blocks);
    // primera fila = heading h1
    sheet.rows[0].cells[0] = 'Nuevo título';
    const out = sheetToBlocks(sheet);
    const h = out.find((b) => b.id === 'h1');
    expect(h).toMatchObject({ type: 'heading', text: 'Nuevo título' });
  });
});

describe('slides adapter', () => {
  const views: MoxViews = { slides: { pages: [['h1', 'p1'], ['l1', 't1', 'i1']] }, sheet: {} };

  it('agrupa según views.slides.pages', () => {
    const model = blocksToSlides(blocks, views);
    expect(model.slides.map((s) => s.blockIds)).toEqual([['h1', 'p1'], ['l1', 't1', 'i1']]);
  });

  it('bloques huérfanos caen en slides nuevas y no se pierden', () => {
    const emptyViews: MoxViews = { slides: { pages: [] }, sheet: {} };
    const model = blocksToSlides(blocks, emptyViews);
    const all = model.slides.flatMap((s) => s.blockIds);
    expect(new Set(all)).toEqual(new Set(blocks.map((b) => b.id)));
  });

  it('slidesToViews persiste la agrupación', () => {
    const model = blocksToSlides(blocks, views);
    const out = slidesToViews(model, views);
    expect(out.slides.pages).toEqual([['h1', 'p1'], ['l1', 't1', 'i1']]);
  });

  it('conserva una slide vacía declarada explícitamente (+ Slide)', () => {
    const withEmpty: MoxViews = { slides: { pages: [['h1', 'p1'], ['l1', 't1', 'i1'], []] }, sheet: {} };
    const model = blocksToSlides(blocks, withEmpty);
    expect(model.slides.length).toBe(3);
    expect(model.slides[2].blockIds).toEqual([]);
  });

  it('con páginas explícitas, un bloque huérfano va a la última slide (no consolida todo)', () => {
    // h1,p1 asignados; el resto (l1,t1,i1) huérfanos → caen en la última slide existente.
    const partial: MoxViews = { slides: { pages: [['h1', 'p1']] }, sheet: {} };
    const model = blocksToSlides(blocks, partial);
    expect(model.slides.length).toBe(1);
    expect(model.slides[0].blockIds).toEqual(['h1', 'p1', 'l1', 't1', 'i1']);
  });
});
