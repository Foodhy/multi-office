import PptxGenJS from 'pptxgenjs';
import { slidesAdapter, type MoxDocument, type Block } from '@multi-office/core';

/**
 * Exporta a .pptx usando el adapter de Slides: cada página se vuelve una diapositiva. El primer
 * heading es el título; el resto, cuerpo (párrafos y listas como bullets, tablas como tablas,
 * imágenes embebidas desde media[]).
 */
export async function toPptxBlob(doc: MoxDocument): Promise<Blob> {
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: 'MO', width: 10, height: 5.625 }); // 16:9
  pptx.layout = 'MO';

  const byId = new Map(doc.blocks.map((b) => [b.id, b]));
  const mediaById = new Map(doc.media.map((m) => [m.id, m]));
  const model = slidesAdapter.blocksToSlides(doc.blocks, doc.views);

  for (const s of model.slides) {
    const slide = pptx.addSlide();
    const blocks = s.blockIds.map((id) => byId.get(id)).filter(Boolean) as Block[];
    const title = blocks.find((b) => b.type === 'heading');
    const body = blocks.filter((b) => b !== title);

    if (title && title.type === 'heading') {
      slide.addText(title.text, { x: 0.5, y: 0.3, w: 9, h: 0.9, fontSize: 30, bold: true });
    }

    let y = 1.4;
    for (const b of body) {
      if (b.type === 'paragraph') {
        slide.addText(b.text, { x: 0.6, y, w: 8.8, h: 0.6, fontSize: 18 });
        y += 0.7;
      } else if (b.type === 'list') {
        slide.addText(
          b.items.map((t) => ({ text: t, options: { bullet: true, fontSize: 18 } })),
          { x: 0.6, y, w: 8.8, h: Math.max(0.6, b.items.length * 0.4) },
        );
        y += Math.max(0.7, b.items.length * 0.45);
      } else if (b.type === 'table') {
        slide.addTable(
          b.rows.map((row) => row.map((cell) => ({ text: cell }))),
          { x: 0.6, y, w: 8.8, fontSize: 14, border: { type: 'solid', pt: 1, color: 'D5DAE1' } },
        );
        y += Math.max(0.7, b.rows.length * 0.35);
      } else if (b.type === 'image') {
        const m = mediaById.get(b.mediaId);
        if (m) {
          const b64 = btoa(String.fromCharCode(...m.data));
          slide.addImage({ data: `data:${m.mime};base64,${b64}`, x: 0.6, y, w: 4, h: 3 });
          y += 3.2;
        }
      }
    }
  }

  // pptxgenjs devuelve un Blob en navegador con outputType 'blob'.
  return (await pptx.write({ outputType: 'blob' })) as Blob;
}
