import { useEffect } from 'react';
import { comboFromEvent } from './combo';
import { useBindings } from './bindings';
import { COMMAND_BY_ID } from './commands';

/**
 * Escucha el teclado global y ejecuta el comando asignado al combo presionado.
 * `capturing` (true durante la reasignación de atajos) desactiva el disparo para poder leer la
 * tecla cruda sin ejecutar nada.
 */
export function useKeybindings(capturing: boolean) {
  const commandForCombo = useBindings((s) => s.commandForCombo);

  useEffect(() => {
    if (capturing) return;
    const onKey = (e: KeyboardEvent) => {
      const combo = comboFromEvent(e);
      if (!combo.includes('+')) return; // ignora teclas sueltas
      const id = commandForCombo(combo);
      if (!id) return;
      const cmd = COMMAND_BY_ID.get(id);
      if (!cmd) return;
      e.preventDefault();
      cmd.run();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [capturing, commandForCombo]);
}
