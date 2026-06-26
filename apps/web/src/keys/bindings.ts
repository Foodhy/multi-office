import { create } from 'zustand';
import { COMMANDS } from './commands';

/**
 * Store de atajos. Mantiene el combo asignado a cada comando (commandId -> combo). Arranca con
 * los defaults y aplica los overrides del usuario guardados en localStorage. Persistir cada
 * cambio mantiene los atajos a gusto entre sesiones.
 */
const LS_KEY = 'mo.keybindings';

function loadOverrides(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) ?? '{}');
  } catch {
    return {};
  }
}

function initialBindings(): Record<string, string> {
  const base: Record<string, string> = {};
  for (const c of COMMANDS) base[c.id] = c.defaultCombo;
  return { ...base, ...loadOverrides() };
}

interface BindingsState {
  /** commandId -> combo */
  bindings: Record<string, string>;
  /** Reasigna un comando a un combo nuevo (lo quita de otro comando si chocaba). */
  rebind: (commandId: string, combo: string) => void;
  /** Restaura todos los atajos a sus valores por defecto. */
  resetAll: () => void;
  /** Devuelve el commandId asociado a un combo, o null. */
  commandForCombo: (combo: string) => string | null;
}

export const useBindings = create<BindingsState>((set, get) => ({
  bindings: initialBindings(),

  rebind: (commandId, combo) =>
    set((s) => {
      const next: Record<string, string> = { ...s.bindings };
      // Si el combo ya estaba en otro comando, lo libera (evita duplicados).
      for (const [id, c] of Object.entries(next)) {
        if (c === combo && id !== commandId) next[id] = '';
      }
      next[commandId] = combo;
      persistOverrides(next);
      return { bindings: next };
    }),

  resetAll: () =>
    set(() => {
      const base: Record<string, string> = {};
      for (const c of COMMANDS) base[c.id] = c.defaultCombo;
      localStorage.removeItem(LS_KEY);
      return { bindings: base };
    }),

  commandForCombo: (combo) => {
    const entry = Object.entries(get().bindings).find(([, c]) => c === combo);
    return entry ? entry[0] : null;
  },
}));

/** Guarda solo lo que difiere del default, para que cambios futuros en defaults se respeten. */
function persistOverrides(bindings: Record<string, string>): void {
  const overrides: Record<string, string> = {};
  for (const c of COMMANDS) {
    if (bindings[c.id] !== c.defaultCombo) overrides[c.id] = bindings[c.id];
  }
  localStorage.setItem(LS_KEY, JSON.stringify(overrides));
}
