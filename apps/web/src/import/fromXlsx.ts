import * as XLSX from 'xlsx';
import { newBlockId, emptyDocument, type MoxDocument, type Block } from '@multi-office/core';

/**
 * Importa un .xlsx a un MoxDocument. Cada hoja del libro se vuelve un bloque `table`. Si hay
 * varias hojas, cada una lleva un heading con su nombre delante.
 */
export function fromXlsx(bytes: Uint8Array, title: string, now: string): MoxDocument {
  const wb = XLSX.read(bytes, { type: 'array' });
  const doc = emptyDocument(title, now);
  const blocks: Block[] = [];

  for (const name of wb.SheetNames) {
    const ws = wb.Sheets[name];
    const aoa = XLSX.utils.sheet_to_json<string[]>(ws, { header: 1, defval: '', raw: false });
    const rows = aoa.map((r) => r.map((c) => String(c ?? '')));
    if (wb.SheetNames.length > 1) {
      blocks.push({ id: newBlockId('h'), type: 'heading', level: 2, text: name });
    }
    blocks.push({ id: newBlockId('t'), type: 'table', rows: rows.length ? rows : [['']] });
  }

  doc.blocks = blocks;
  return doc;
}
