import type { BlockSize } from '@multi-office/core';

/** Clase CSS para el tamaño de un bloque (ausente = md). Ver styles.css `.sz-*`. */
export function sizeClass(size?: BlockSize): string {
  return `sz-${size ?? 'md'}`;
}

export const SIZES: { value: BlockSize; label: string }[] = [
  { value: 'sm', label: 'S' },
  { value: 'md', label: 'M' },
  { value: 'lg', label: 'L' },
  { value: 'xl', label: 'XL' },
];
