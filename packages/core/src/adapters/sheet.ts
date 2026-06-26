import type { Block, TableBlock } from '../blocks.js';

/**
 * Vista Hoja de cálculo: proyecta cada bloque a fila(s) de un grid.
 *
 * - `table`     -> sus filas se vuelcan directo al grid (el caso natural de una hoja).
 * - `heading`   -> una fila con el texto en la primera celda.
 * - `paragraph` -> una fila con el texto en la primera celda.
 * - `list`      -> una fila por item.
 * - `image`     -> una fila marcador `[img:<mediaId>]`.
 *
 * Cada fila recuerda de qué bloque salió (`blockId`) y su rol, para reconstruir los bloques
 * al editar. Así editar una celda modifica el MISMO bloque que ven Doc y Slides.
 */

export interface SheetRow {
  blockId: string;
  /** Texto de cada celda de la fila. */
  cells: string[];
  /** Cómo reconstruir: a qué bloque pertenece y qué representa. */
  origin:
    | { kind: 'heading'; level: number }
    | { kind: 'paragraph' }
    | { kind: 'list'; ordered: boolean; itemIndex: number; itemCount: number }
    | { kind: 'table'; rowIndex: number; rowCount: number }
    | { kind: 'image'; mediaId: string; alt?: string };
}

export interface SheetModel {
  rows: SheetRow[];
}

export function blocksToSheet(blocks: Block[]): SheetModel {
  const rows: SheetRow[] = [];
  for (const b of blocks) {
    switch (b.type) {
      case 'heading':
        rows.push({ blockId: b.id, cells: [b.text], origin: { kind: 'heading', level: b.level } });
        break;
      case 'paragraph':
        rows.push({ blockId: b.id, cells: [b.text], origin: { kind: 'paragraph' } });
        break;
      case 'list':
        b.items.forEach((item, i) =>
          rows.push({
            blockId: b.id,
            cells: [item],
            origin: { kind: 'list', ordered: b.ordered, itemIndex: i, itemCount: b.items.length },
          }),
        );
        break;
      case 'table':
        b.rows.forEach((row, i) =>
          rows.push({
            blockId: b.id,
            cells: [...row],
            origin: { kind: 'table', rowIndex: i, rowCount: b.rows.length },
          }),
        );
        break;
      case 'image':
        rows.push({
          blockId: b.id,
          cells: [`[img:${b.mediaId}]`],
          origin: { kind: 'image', mediaId: b.mediaId, alt: b.alt },
        });
        break;
    }
  }
  return { rows };
}

export function sheetToBlocks(model: SheetModel): Block[] {
  const blocks: Block[] = [];
  let i = 0;
  const rows = model.rows;
  while (i < rows.length) {
    const row = rows[i];
    const o = row.origin;
    switch (o.kind) {
      case 'heading':
        blocks.push({ id: row.blockId, type: 'heading', level: o.level, text: row.cells[0] ?? '' });
        i += 1;
        break;
      case 'paragraph':
        blocks.push({ id: row.blockId, type: 'paragraph', text: row.cells[0] ?? '' });
        i += 1;
        break;
      case 'image':
        blocks.push({ id: row.blockId, type: 'image', mediaId: o.mediaId, alt: o.alt });
        i += 1;
        break;
      case 'list': {
        // Consume todas las filas contiguas del mismo bloque de lista.
        const items: string[] = [];
        const blockId = row.blockId;
        const ordered = o.ordered;
        while (i < rows.length && rows[i].blockId === blockId && rows[i].origin.kind === 'list') {
          items.push(rows[i].cells[0] ?? '');
          i += 1;
        }
        blocks.push({ id: blockId, type: 'list', ordered, items });
        break;
      }
      case 'table': {
        const tableRows: string[][] = [];
        const blockId = row.blockId;
        while (i < rows.length && rows[i].blockId === blockId && rows[i].origin.kind === 'table') {
          tableRows.push([...rows[i].cells]);
          i += 1;
        }
        const block: TableBlock = { id: blockId, type: 'table', rows: tableRows };
        blocks.push(block);
        break;
      }
    }
  }
  return blocks;
}
