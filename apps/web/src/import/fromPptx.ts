import { unzipSync, strFromU8 } from 'fflate';
import { newBlockId, emptyDocument, type MoxDocument, type Block } from '@multi-office/core';

/**
 * Importa un .pptx a un MoxDocument sin librería dedicada: un .pptx es un ZIP OOXML. Se leen los
 * archivos `ppt/slides/slideN.xml`, ordenados por N, y de cada uno se extrae el texto por
 * párrafos (`<a:p>` → runs `<a:t>`). El primer párrafo de la slide se toma como título
 * (heading), el resto como párrafos. La agrupación se reconstruye en `views.slides.pages`.
 */
export function fromPptx(bytes: Uint8Array, title: string, now: string): MoxDocument {
  const entries = unzipSync(bytes);
  const slideNames = Object.keys(entries)
    .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => slideNum(a) - slideNum(b));

  const doc = emptyDocument(title, now);
  const blocks: Block[] = [];
  const pages: string[][] = [];

  for (const name of slideNames) {
    const xml = strFromU8(entries[name]);
    const paragraphs = extractParagraphs(xml);
    if (paragraphs.length === 0) {
      pages.push([]);
      continue;
    }
    const ids: string[] = [];
    paragraphs.forEach((text, i) => {
      const block: Block =
        i === 0
          ? { id: newBlockId('h'), type: 'heading', level: 1, text }
          : { id: newBlockId('p'), type: 'paragraph', text };
      blocks.push(block);
      ids.push(block.id);
    });
    pages.push(ids);
  }

  doc.blocks = blocks;
  doc.views.slides.pages = pages;
  return doc;
}

function slideNum(name: string): number {
  return Number(name.match(/slide(\d+)\.xml$/)?.[1] ?? 0);
}

/** Extrae el texto de cada párrafo `<a:p>` concatenando sus runs `<a:t>...</a:t>`. */
function extractParagraphs(xml: string): string[] {
  const out: string[] = [];
  const paras = xml.match(/<a:p>[\s\S]*?<\/a:p>/g) ?? [];
  for (const p of paras) {
    const runs = p.match(/<a:t>([\s\S]*?)<\/a:t>/g) ?? [];
    const text = runs
      .map((r) => r.replace(/<a:t>([\s\S]*?)<\/a:t>/, '$1'))
      .join('')
      .trim();
    const decoded = decodeXml(text);
    if (decoded) out.push(decoded);
  }
  return out;
}

function decodeXml(s: string): string {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}
