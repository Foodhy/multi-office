import { useEffect, useRef } from 'react';
import { useDoc } from '../store/document';

/**
 * Auto-save con debounce: cuando hay cambios sin guardar (`dirty`), el documento ya tiene
 * nombre (`fileName`) y el auto-save está activo, guarda 1.5s después de la última edición.
 * Cada nueva edición reinicia el temporizador, así no guarda en mitad de la escritura.
 */
const DEBOUNCE_MS = 1500;

export function useAutoSave() {
  const dirty = useDoc((s) => s.dirty);
  const fileName = useDoc((s) => s.fileName);
  const autoSave = useDoc((s) => s.autoSave);
  const save = useDoc((s) => s.save);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!autoSave || !dirty || !fileName) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      save().catch(() => {
        /* save ya refleja el error en status */
      });
    }, DEBOUNCE_MS);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [dirty, fileName, autoSave, save]);
}
