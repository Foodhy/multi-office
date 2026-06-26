import { useDoc } from '../store/document';

/** Un comando invocable por atajo. El handler lee/acciona el store. */
export interface Command {
  id: string;
  label: string;
  /** Combo por defecto (ver combo.ts). */
  defaultCombo: string;
  run: () => void;
}

/** Catálogo de comandos. El handler se resuelve contra el store en el momento de ejecutar. */
export const COMMANDS: Command[] = [
  {
    id: 'save',
    label: 'Guardar',
    defaultCombo: 'mod+s',
    run: () => useDoc.getState().save(),
  },
  {
    id: 'undo',
    label: 'Deshacer',
    defaultCombo: 'mod+z',
    run: () => useDoc.getState().undo(),
  },
  {
    id: 'redo',
    label: 'Rehacer',
    defaultCombo: 'mod+shift+z',
    run: () => useDoc.getState().redo(),
  },
  {
    id: 'new',
    label: 'Documento nuevo',
    defaultCombo: 'mod+alt+n',
    run: () => useDoc.getState().newDoc(),
  },
  {
    id: 'view-doc',
    label: 'Ir a Documento',
    defaultCombo: 'mod+1',
    run: () => useDoc.getState().setView('doc'),
  },
  {
    id: 'view-sheet',
    label: 'Ir a Hoja',
    defaultCombo: 'mod+2',
    run: () => useDoc.getState().setView('sheet'),
  },
  {
    id: 'view-slides',
    label: 'Ir a Slides',
    defaultCombo: 'mod+3',
    run: () => useDoc.getState().setView('slides'),
  },
  {
    id: 'toggle-autosave',
    label: 'Activar/desactivar auto-save',
    defaultCombo: 'mod+alt+s',
    run: () => useDoc.getState().toggleAutoSave(),
  },
];

export const COMMAND_BY_ID = new Map(COMMANDS.map((c) => [c.id, c]));
