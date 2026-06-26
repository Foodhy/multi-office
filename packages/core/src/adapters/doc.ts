import type { Block } from '../blocks.js';

/**
 * Vista Documento: el documento es la lista de bloques tal cual, en orden lineal.
 * Es la representación más cercana al modelo, así que el adapter es casi identidad —
 * existe para mantener simetría con sheet/slides y para futuras transformaciones (ej.
 * numeración, estilos de Word).
 */

export interface DocModel {
  blocks: Block[];
}

export function blocksToDoc(blocks: Block[]): DocModel {
  return { blocks };
}

export function docToBlocks(model: DocModel): Block[] {
  return model.blocks;
}
