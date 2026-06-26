import type { Block } from './blocks.js';

export type ViewKind = 'doc' | 'sheet' | 'slides';

/** Metadatos del documento. */
export interface MoxMeta {
  title: string;
  /** Última vista usada; al reabrir se restaura. */
  lastView: ViewKind;
  /** ISO string. Se pasa desde el exterior (el core no usa Date.now). */
  createdAt: string;
  updatedAt: string;
  /** Versión del formato .mox. */
  formatVersion: number;
}

/**
 * Presentación por vista. NO guarda contenido — solo cómo mostrarlo.
 * El contenido siempre vive en `blocks`.
 */
export interface MoxViews {
  /** Slides: agrupación de bloques en páginas, por id de bloque. */
  slides: { pages: string[][] };
  /** Hoja: anchos de columna opcionales por índice. */
  sheet: { columnWidths?: number[] };
}

/** Binario embebido (imagen). `data` se serializa aparte en media/. */
export interface MoxMedia {
  id: string;
  /** ej. "image/png" */
  mime: string;
  data: Uint8Array;
}

export interface MoxDocument {
  meta: MoxMeta;
  blocks: Block[];
  views: MoxViews;
  media: MoxMedia[];
}

export const FORMAT_VERSION = 1;

/** Crea un documento vacío. `now` se inyecta (ISO string). */
export function emptyDocument(title = 'Sin título', now = '1970-01-01T00:00:00.000Z'): MoxDocument {
  return {
    meta: {
      title,
      lastView: 'doc',
      createdAt: now,
      updatedAt: now,
      formatVersion: FORMAT_VERSION,
    },
    blocks: [],
    views: { slides: { pages: [] }, sheet: {} },
    media: [],
  };
}
