import {
  Document,
  Packer,
  Paragraph,
  HeadingLevel,
  TextRun,
  Table,
  TableRow,
  TableCell,
  ImageRun,
  WidthType,
} from 'docx';
import type { MoxDocument, Block } from '@multi-office/core';

/**
 * Exporta el documento a .docx mapeando los bloques universales a elementos de Word:
 *   heading -> Heading 1/2/3   paragraph -> párrafo   list -> bullets
 *   table -> tabla              image -> imagen embebida (desde media[])
 */
const HEADINGS = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3];

export async function toDocxBlob(doc: MoxDocument): Promise<Blob> {
  const mediaById = new Map(doc.media.map((m) => [m.id, m]));
  const children: (Paragraph | Table)[] = [];

  for (const b of doc.blocks) {
    children.push(...blockToDocx(b, mediaById));
  }

  const document = new Document({
    sections: [{ children: children.length ? children : [new Paragraph('')] }],
  });
  return Packer.toBlob(document);
}

function blockToDocx(b: Block, media: Map<string, { mime: string; data: Uint8Array }>): (Paragraph | Table)[] {
  switch (b.type) {
    case 'heading':
      return [new Paragraph({ text: b.text, heading: HEADINGS[Math.min(b.level, 3) - 1] ?? HeadingLevel.HEADING_3 })];
    case 'paragraph':
      return [new Paragraph({ children: [new TextRun(b.text)] })];
    case 'list':
      return b.items.map((it) => new Paragraph({ text: it, bullet: { level: 0 } }));
    case 'table':
      return [
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: b.rows.map(
            (row) =>
              new TableRow({
                children: row.map((cell) => new TableCell({ children: [new Paragraph(cell)] })),
              }),
          ),
        }),
      ];
    case 'image': {
      const m = media.get(b.mediaId);
      if (!m) return [new Paragraph(`[imagen ${b.mediaId}]`)];
      return [
        new Paragraph({
          children: [
            new ImageRun({
              data: m.data,
              transformation: { width: 400, height: 300 },
              type: m.mime.includes('png') ? 'png' : 'jpg',
            }),
          ],
        }),
      ];
    }
  }
}
