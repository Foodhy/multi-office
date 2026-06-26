/**
 * Representa un atajo como string normalizado: modificadores ordenados + tecla, ej "mod+shift+s".
 * `mod` = Cmd en macOS, Ctrl en el resto — así un solo binding sirve cross-OS.
 */

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/** Construye el combo normalizado desde un evento de teclado. */
export function comboFromEvent(e: KeyboardEvent): string {
  const parts: string[] = [];
  const mod = isMac ? e.metaKey : e.ctrlKey;
  if (mod) parts.push('mod');
  // El modificador "secundario" (Ctrl en mac / Meta en win) se trata aparte para no perderlo.
  if (isMac ? e.ctrlKey : e.metaKey) parts.push('ctrl');
  if (e.altKey) parts.push('alt');
  if (e.shiftKey) parts.push('shift');

  const key = normalizeKey(e.key);
  if (key && !['mod', 'ctrl', 'alt', 'shift'].includes(key)) parts.push(key);
  return parts.join('+');
}

function normalizeKey(key: string): string {
  if (key === ' ') return 'space';
  if (key === 'Control' || key === 'Meta' || key === 'Alt' || key === 'Shift') return '';
  return key.length === 1 ? key.toLowerCase() : key.toLowerCase();
}

/** Texto bonito para mostrar: "⌘S" en mac, "Ctrl+S" en win. */
export function comboLabel(combo: string): string {
  if (!combo) return '—';
  const map: Record<string, string> = isMac
    ? { mod: '⌘', ctrl: '⌃', alt: '⌥', shift: '⇧' }
    : { mod: 'Ctrl', ctrl: 'Win', alt: 'Alt', shift: 'Shift' };
  return combo
    .split('+')
    .map((p) => map[p] ?? p.toUpperCase())
    .join(isMac ? '' : '+');
}
