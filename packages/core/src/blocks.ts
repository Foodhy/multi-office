/**
 * Bloque universal — la única fuente de verdad del documento.
 *
 * Cada vista (Documento / Hoja / Slides) interpreta estos bloques a su manera mediante los
 * adapters de `src/adapters/`. Editar en una vista modifica los mismos bloques que leen las
 * otras, así que NO existen tres copias del contenido: existe una sola lista de bloques.
 */

export type BlockType =
  | 'heading'
  | 'paragraph'
  | 'list'
  | 'table'
  | 'image';

/** Tamaño relativo del contenido de un bloque. Opcional; ausente = 'md'. */
export type BlockSize = 'sm' | 'md' | 'lg' | 'xl';

/** Campos comunes a todo bloque. */
export interface BaseBlock {
  /** Identificador estable; sobrevive entre vistas y ediciones. */
  id: string;
  type: BlockType;
  /** Tamaño del texto/contenido. Ausente = 'md'. */
  size?: BlockSize;
}

/** Título. `level` 1–6 (como H1–H6 / título de slide). */
export interface HeadingBlock extends BaseBlock {
  type: 'heading';
  level: number;
  text: string;
}

/** Párrafo de texto plano (en slides = bullet de cuerpo). */
export interface ParagraphBlock extends BaseBlock {
  type: 'paragraph';
  text: string;
}

/** Lista de items (bullets). */
export interface ListBlock extends BaseBlock {
  type: 'list';
  ordered: boolean;
  items: string[];
}

/** Tabla / grid. En la vista Hoja es el grid principal de celdas. */
export interface TableBlock extends BaseBlock {
  type: 'table';
  /** Filas de celdas (texto). `rows[r][c]`. */
  rows: string[][];
}

/** Imagen. `mediaId` referencia un binario en `media/` dentro del .mox. */
export interface ImageBlock extends BaseBlock {
  type: 'image';
  mediaId: string;
  alt?: string;
}

export type Block =
  | HeadingBlock
  | ParagraphBlock
  | ListBlock
  | TableBlock
  | ImageBlock;

/** Genera un id de bloque sin depender de crypto del entorno. */
let counter = 0;
export function newBlockId(seed?: string): string {
  counter += 1;
  return `b_${seed ?? ''}${counter.toString(36)}_${(counter * 2654435761 % 0xffffffff).toString(36)}`;
}
