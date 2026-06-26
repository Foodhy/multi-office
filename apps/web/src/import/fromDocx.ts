import mammoth from 'mammoth/mammoth.browser';
import { newBlockId, emptyDocument, type MoxDocument, type Block } from '@multi-office/core';

/**
 * Importa un .docx a un MoxDocument. mammoth convierte el Word a HTML semántico y luego se
 * recorre el DOM para mapear cada elemento a un bloque universal:
 *   h1..h6 -> heading   p -> paragraph   ul/ol -> list   table -> table
 * Las imágenes se ignoran en v1 (mammoth las inserta como data URLs; soporte futuro).
 */
export async function fromDocx(bytes: Uint8Array, title: string, now: string): Promise<MoxDocument> {
  const { value: html } = await mammoth.convertToHtml({ arrayBuffer: bytes.slice().buffer });
  const doc = emptyDocument(title, now);
  doc.blocks = htmlToBlocks(html);
  return doc;
}

function htmlToBlocks(html: string): Block[] {
  const root = new DOMParser().parseFromString(html, 'text/html').body;
  const blocks: Block[] = [];

  for (const el of Array.from(root.children)) {
    const tag = el.tagName.toLowerCase();
    const text = (el.textContent ?? '').trim();

    if (/^h[1-6]$/.test(tag)) {
      blocks.push({ id: newBlockId('h'), type: 'heading', level: Number(tag[1]), text });
    } else if (tag === 'p') {
      if (text) blocks.push({ id: newBlockId('p'), type: 'paragraph', text });
    } else if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(el.querySelectorAll('li')).map((li) => (li.textContent ?? '').trim());
      blocks.push({ id: newBlockId('l'), type: 'list', ordered: tag === 'ol', items });
    } else if (tag === 'table') {
      const rows = Array.from(el.querySelectorAll('tr')).map((tr) =>
        Array.from(tr.querySelectorAll('td,th')).map((td) => (td.textContent ?? '').trim()),
      );
      if (rows.length) blocks.push({ id: newBlockId('t'), type: 'table', rows });
    } else if (text) {
      blocks.push({ id: newBlockId('p'), type: 'paragraph', text });
    }
  }

  return blocks.length ? blocks : [{ id: newBlockId('p'), type: 'paragraph', text: '' }];
}
