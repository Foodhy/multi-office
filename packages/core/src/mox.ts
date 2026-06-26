import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import type { Block } from './blocks.js';
import type { MoxDocument, MoxMeta, MoxViews, MoxMedia } from './document.js';
import { FORMAT_VERSION } from './document.js';

/**
 * Formato .mox = archivo ZIP con:
 *   document.json   -> { meta, blocks, views, media: [{id, mime}] }   (sin bytes)
 *   media/<id>      -> bytes crudos de cada binario
 *
 * Los bytes de media van fuera del JSON para no inflarlo con base64 y mantener el .mox
 * compacto. El JSON solo guarda la referencia (id + mime).
 */

interface DocumentJson {
  meta: MoxMeta;
  blocks: Block[];
  views: MoxViews;
  media: { id: string; mime: string }[];
}

/** Serializa un MoxDocument a bytes .mox (ZIP). */
export function serializeMox(doc: MoxDocument): Uint8Array {
  const json: DocumentJson = {
    meta: { ...doc.meta, formatVersion: FORMAT_VERSION },
    blocks: doc.blocks,
    views: doc.views,
    media: doc.media.map((m) => ({ id: m.id, mime: m.mime })),
  };

  const files: Record<string, Uint8Array> = {
    'document.json': strToU8(JSON.stringify(json, null, 2)),
  };
  for (const m of doc.media) {
    files[`media/${m.id}`] = m.data;
  }

  return zipSync(files, { level: 6 });
}

/** Parsea bytes .mox (ZIP) a un MoxDocument. */
export function parseMox(bytes: Uint8Array): MoxDocument {
  const entries = unzipSync(bytes);
  const raw = entries['document.json'];
  if (!raw) throw new Error('mox inválido: falta document.json');

  const json = JSON.parse(strFromU8(raw)) as DocumentJson;

  const media: MoxMedia[] = (json.media ?? []).map((ref) => {
    const data = entries[`media/${ref.id}`];
    if (!data) throw new Error(`mox inválido: falta media/${ref.id}`);
    return { id: ref.id, mime: ref.mime, data };
  });

  return {
    meta: json.meta,
    blocks: json.blocks ?? [],
    views: json.views ?? { slides: { pages: [] }, sheet: {} },
    media,
  };
}
