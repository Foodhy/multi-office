import { describe, it, expect } from 'vitest';
import { serializeMox, parseMox } from '../mox.js';
import { emptyDocument } from '../document.js';
import type { Block } from '../blocks.js';

function sampleDoc() {
  const doc = emptyDocument('Demo', '2026-01-01T00:00:00.000Z');
  const blocks: Block[] = [
    { id: 'h1', type: 'heading', level: 1, text: 'Título' },
    { id: 'p1', type: 'paragraph', text: 'Un párrafo de texto.' },
    { id: 'l1', type: 'list', ordered: false, items: ['uno', 'dos', 'tres'] },
    { id: 't1', type: 'table', rows: [['a', 'b'], ['c', 'd']] },
    { id: 'i1', type: 'image', mediaId: 'm1', alt: 'pic' },
  ];
  doc.blocks = blocks;
  doc.media = [{ id: 'm1', mime: 'image/png', data: new Uint8Array([1, 2, 3, 4]) }];
  doc.views.slides.pages = [['h1', 'p1'], ['l1', 't1']];
  return doc;
}

describe('mox round-trip', () => {
  it('serializa y parsea preservando bloques, views y media', () => {
    const doc = sampleDoc();
    const bytes = serializeMox(doc);
    const back = parseMox(bytes);

    expect(back.meta.title).toBe('Demo');
    expect(back.blocks).toEqual(doc.blocks);
    expect(back.views).toEqual(doc.views);
    expect(back.media[0].mime).toBe('image/png');
    expect(Array.from(back.media[0].data)).toEqual([1, 2, 3, 4]);
  });

  it('falla si falta document.json', () => {
    expect(() => parseMox(new Uint8Array([0, 1, 2]))).toThrow();
  });
});
