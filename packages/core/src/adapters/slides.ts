import type { Block } from '../blocks.js';
import type { MoxViews } from '../document.js';

/**
 * Vista Slides: agrupa los bloques en páginas. La agrupación NO es contenido — vive en
 * `views.slides.pages` como listas de ids de bloque. Si un bloque no está asignado a ninguna
 * página (ej. recién creado en Doc), cae en una página implícita al final, así nada se pierde.
 *
 * Convención de presentación dentro de cada slide:
 *   - el primer `heading` de la página es el título;
 *   - el resto son cuerpo (párrafos -> bullets, listas -> bullets, etc.).
 */

export interface Slide {
  /** Ids de bloque que componen esta página, en orden. */
  blockIds: string[];
}

export interface SlidesModel {
  slides: Slide[];
}

/** Construye el modelo de slides a partir de los bloques + la agrupación guardada. */
export function blocksToSlides(blocks: Block[], views: MoxViews): SlidesModel {
  const byId = new Map(blocks.map((b) => [b.id, b]));
  const assigned = new Set<string>();
  const slides: Slide[] = [];

  // Páginas declaradas explícitamente en views: se conservan AUNQUE estén vacías (el usuario
  // las creó con "+ Slide" para llenarlas después).
  const hasExplicitPages = views.slides.pages.length > 0;
  for (const page of views.slides.pages) {
    const blockIds = page.filter((id) => byId.has(id));
    blockIds.forEach((id) => assigned.add(id));
    slides.push({ blockIds });
  }

  // Bloques huérfanos (sin página asignada): solo se auto-agrupan cuando NO hay páginas
  // explícitas (doc nuevo). Con páginas explícitas, un bloque nuevo de Doc va a la última.
  const leftover = blocks.filter((b) => !assigned.has(b.id));
  if (leftover.length) {
    if (hasExplicitPages) {
      // Mete los huérfanos en la última slide existente (o crea una si no hay).
      if (slides.length === 0) slides.push({ blockIds: [] });
      slides[slides.length - 1].blockIds.push(...leftover.map((b) => b.id));
    } else {
      let current: string[] = [];
      for (const b of leftover) {
        if (b.type === 'heading' && current.length) {
          slides.push({ blockIds: current });
          current = [];
        }
        current.push(b.id);
      }
      if (current.length) slides.push({ blockIds: current });
    }
  }

  return { slides };
}

/**
 * Devuelve la agrupación actualizada para guardar en `views`. Los bloques en sí no cambian al
 * editar slides salvo su contenido (eso se hace sobre la lista de bloques directamente); aquí
 * solo persiste qué bloque está en qué página.
 */
export function slidesToViews(model: SlidesModel, prev: MoxViews): MoxViews {
  return { ...prev, slides: { pages: model.slides.map((s) => [...s.blockIds]) } };
}
