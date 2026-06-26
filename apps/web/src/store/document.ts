import { create } from 'zustand';
import {
  type MoxDocument,
  type Block,
  type MoxMedia,
  type ViewKind,
  emptyDocument,
  serializeMox,
  parseMox,
  slidesAdapter,
} from '@multi-office/core';
import { listFiles, readFile, writeFile, type FileEntry } from '../api';

/**
 * Estado global del documento abierto. UNA sola copia de `blocks`: las tres vistas leen y
 * escriben sobre esta misma lista vía los adapters del core, así que editar en cualquier vista
 * se refleja en las otras al instante.
 */
interface DocState {
  doc: MoxDocument;
  fileName: string | null;
  view: ViewKind;
  files: FileEntry[];
  dirty: boolean;
  status: string;
  autoSave: boolean;
  toggleAutoSave: () => void;

  /** Historial para undo/redo (snapshots del doc). */
  past: MoxDocument[];
  future: MoxDocument[];
  undo: () => void;
  redo: () => void;

  setView: (v: ViewKind) => void;
  /** Reemplaza toda la lista de bloques (lo usan los adapters de vista al editar). */
  setBlocks: (blocks: Block[]) => void;
  /** Edita un bloque por id con un patch parcial. */
  updateBlock: (id: string, patch: Partial<Block>) => void;
  /** Agrega un bloque al final (o después de `afterId` si se indica). */
  addBlock: (block: Block, afterId?: string) => void;
  /** Borra un bloque por id (y lo quita de las páginas de slides). */
  removeBlock: (id: string) => void;
  /** Mueve un bloque una posición arriba (-1) o abajo (+1) en la lista global. */
  moveBlock: (id: string, dir: -1 | 1) => void;
  /** Reemplaza las views (agrupación de slides, anchos de columna...). */
  setViews: (views: MoxDocument['views']) => void;
  /** Crea una slide nueva (página vacía) y opcionalmente le asigna bloques. */
  addSlide: (blockIds?: string[]) => void;
  /** Mueve un bloque a otra slide (página). */
  assignBlockToSlide: (blockId: string, pageIndex: number) => void;
  setTitle: (title: string) => void;

  /** Registra un binario (imagen) en media[] y devuelve su id. */
  addMedia: (mime: string, data: Uint8Array) => string;

  newDoc: () => void;
  /** Carga un documento ya construido (ej. importado de Office) como documento sin guardar. */
  loadDoc: (doc: MoxDocument, title?: string) => void;
  refreshFiles: () => Promise<void>;
  open: (name: string) => Promise<void>;
  save: (name?: string) => Promise<void>;
}

const now = () => new Date().toISOString();
const HISTORY_LIMIT = 100;

export const useDoc = create<DocState>((set, get) => {
  /**
   * Aplica una mutación al `doc` registrando el estado previo en la pila de undo y limpiando
   * la de redo. Toda edición del documento pasa por aquí para que undo/redo funcione en las
   * tres vistas con una sola implementación.
   */
  const commit = (producer: (doc: MoxDocument) => MoxDocument) =>
    set((s) => {
      const past = [...s.past, s.doc].slice(-HISTORY_LIMIT);
      return { doc: producer(s.doc), past, future: [], dirty: true };
    });

  return {
  doc: seedDocument(),
  fileName: null,
  view: 'doc',
  files: [],
  dirty: false,
  status: 'Listo',
  autoSave: localStorage.getItem('mo.autoSave') === '1',
  past: [],
  future: [],

  undo: () =>
    set((s) => {
      if (s.past.length === 0) return s;
      const previous = s.past[s.past.length - 1];
      return {
        doc: previous,
        past: s.past.slice(0, -1),
        future: [s.doc, ...s.future].slice(0, HISTORY_LIMIT),
        dirty: true,
        status: 'Deshecho',
      };
    }),

  redo: () =>
    set((s) => {
      if (s.future.length === 0) return s;
      const next = s.future[0];
      return {
        doc: next,
        past: [...s.past, s.doc].slice(-HISTORY_LIMIT),
        future: s.future.slice(1),
        dirty: true,
        status: 'Rehecho',
      };
    }),

  toggleAutoSave: () =>
    set((s) => {
      const autoSave = !s.autoSave;
      localStorage.setItem('mo.autoSave', autoSave ? '1' : '0');
      return { autoSave };
    }),

  setView: (view) => {
    set((s) => ({ view, doc: { ...s.doc, meta: { ...s.doc.meta, lastView: view } } }));
  },

  setBlocks: (blocks) => commit((doc) => ({ ...doc, blocks })),

  updateBlock: (id, patch) =>
    commit((doc) => ({
      ...doc,
      blocks: doc.blocks.map((b) => (b.id === id ? ({ ...b, ...patch } as Block) : b)),
    })),

  addBlock: (block, afterId) =>
    commit((doc) => {
      const blocks = [...doc.blocks];
      if (afterId) {
        const i = blocks.findIndex((b) => b.id === afterId);
        blocks.splice(i < 0 ? blocks.length : i + 1, 0, block);
      } else {
        blocks.push(block);
      }
      return { ...doc, blocks };
    }),

  removeBlock: (id) =>
    commit((doc) => {
      const blocks = doc.blocks.filter((b) => b.id !== id);
      // Quita el bloque de cualquier página de slides; descarta páginas vacías.
      const pages = doc.views.slides.pages
        .map((p) => p.filter((bid) => bid !== id))
        .filter((p) => p.length > 0);
      return { ...doc, blocks, views: { ...doc.views, slides: { pages } } };
    }),

  moveBlock: (id, dir) =>
    commit((doc) => {
      const blocks = [...doc.blocks];
      const i = blocks.findIndex((b) => b.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= blocks.length) return doc;
      [blocks[i], blocks[j]] = [blocks[j], blocks[i]];
      return { ...doc, blocks };
    }),

  setViews: (views) => commit((doc) => ({ ...doc, views })),

  addSlide: (blockIds = []) =>
    commit((doc) => {
      // Materializa la agrupación actual (incluye páginas auto-generadas por el adapter) para
      // que la nueva slide no rompa la consistencia, luego añade la página nueva.
      const current = slidesAdapter.blocksToSlides(doc.blocks, doc.views).slides.map((sl) => sl.blockIds);
      const pages = [...current, blockIds];
      return { ...doc, views: { ...doc.views, slides: { pages } } };
    }),

  assignBlockToSlide: (blockId, pageIndex) =>
    commit((doc) => {
      // Materializa primero, luego mueve el bloque a la página destino. NO descarta páginas
      // vacías: una slide sin bloques sigue siendo una slide válida.
      const current = slidesAdapter.blocksToSlides(doc.blocks, doc.views).slides.map((sl) => sl.blockIds);
      const pages = current.map((p) => p.filter((b) => b !== blockId));
      while (pages.length <= pageIndex) pages.push([]);
      pages[pageIndex] = [...pages[pageIndex], blockId];
      return { ...doc, views: { ...doc.views, slides: { pages } } };
    }),

  addMedia: (mime, data) => {
    const id = `m_${Math.random().toString(36).slice(2, 10)}`;
    commit((doc) => ({ ...doc, media: [...doc.media, { id, mime, data } as MoxMedia] }));
    return id;
  },

  setTitle: (title) => commit((doc) => ({ ...doc, meta: { ...doc.meta, title } })),

  newDoc: () => set({ doc: seedDocument(), fileName: null, view: 'doc', dirty: false, status: 'Documento nuevo', past: [], future: [] }),

  loadDoc: (doc, title) =>
    set({
      doc: title ? { ...doc, meta: { ...doc.meta, title } } : doc,
      fileName: null,
      view: doc.meta.lastView,
      dirty: true,
      status: `Importado ${title ?? doc.meta.title}`,
      past: [],
      future: [],
    }),

  refreshFiles: async () => {
    try {
      set({ files: await listFiles() });
    } catch (e) {
      set({ status: `Error listando: ${(e as Error).message}` });
    }
  },

  open: async (name) => {
    set({ status: `Abriendo ${name}...` });
    const bytes = await readFile(name);
    const doc = parseMox(bytes);
    // Abrir un archivo reinicia el historial: no se deshace "hacia" otro documento.
    set({ doc, fileName: name, view: doc.meta.lastView, dirty: false, status: `Abierto ${name}`, past: [], future: [] });
  },

  save: async (name) => {
    const target = name ?? get().fileName ?? `${slug(get().doc.meta.title)}.mox`;
    const doc = { ...get().doc, meta: { ...get().doc.meta, updatedAt: now() } };
    const bytes = serializeMox(doc);
    await writeFile(target, bytes);
    set({ doc, fileName: target, dirty: false, status: `Guardado ${target}` });
    await get().refreshFiles();
  },
  };
});

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'documento';
}

/** Documento de ejemplo para arrancar con contenido visible en las 3 vistas. */
function seedDocument(): MoxDocument {
  const doc = emptyDocument('Bienvenido a Multi-Office', now());
  doc.blocks = [
    { id: 'b_intro_h', type: 'heading', level: 1, text: 'Bienvenido a Multi-Office' },
    { id: 'b_intro_p', type: 'paragraph', text: 'Un mismo archivo, tres formas de trabajarlo: documento, hoja y slides.' },
    { id: 'b_feat_h', type: 'heading', level: 2, text: 'Características' },
    { id: 'b_feat_l', type: 'list', ordered: false, items: ['Bloques universales', 'Formato .mox', 'Cambia de vista cuando quieras'] },
    { id: 'b_tab_h', type: 'heading', level: 2, text: 'Datos de ejemplo' },
    { id: 'b_tab_t', type: 'table', rows: [['Vista', 'Rol'], ['Documento', 'Texto'], ['Hoja', 'Grid'], ['Slides', 'Presentación']] },
  ];
  doc.views.slides.pages = [
    ['b_intro_h', 'b_intro_p'],
    ['b_feat_h', 'b_feat_l'],
    ['b_tab_h', 'b_tab_t'],
  ];
  return doc;
}
