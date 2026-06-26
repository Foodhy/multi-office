import { useEffect, useState } from 'react';
import { COMMANDS } from '../keys/commands';
import { useBindings } from '../keys/bindings';
import { comboFromEvent, comboLabel } from '../keys/combo';

/**
 * Panel modal para ver y personalizar los atajos. Al pulsar "Cambiar" en un comando, captura la
 * siguiente combinación de teclas y la asigna. `onCapturingChange` avisa al padre para que
 * desactive el listener global mientras se captura.
 */
export function ShortcutsPanel({
  onClose,
  onCapturingChange,
}: {
  onClose: () => void;
  onCapturingChange: (capturing: boolean) => void;
}) {
  const { bindings, rebind, resetAll } = useBindings();
  const [capturingId, setCapturingId] = useState<string | null>(null);

  useEffect(() => {
    onCapturingChange(capturingId !== null);
  }, [capturingId, onCapturingChange]);

  useEffect(() => {
    if (!capturingId) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      if (e.key === 'Escape') {
        setCapturingId(null);
        return;
      }
      // Espera a una tecla "real" (no solo modificadores).
      if (['Control', 'Meta', 'Alt', 'Shift'].includes(e.key)) return;
      const combo = comboFromEvent(e);
      if (combo.includes('+')) {
        rebind(capturingId, combo);
        setCapturingId(null);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [capturingId, rebind]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <header className="modal-head">
          <h2>Atajos de teclado</h2>
          <button className="mini" onClick={onClose}>Cerrar</button>
        </header>

        <table className="shortcuts">
          <tbody>
            {COMMANDS.map((c) => (
              <tr key={c.id}>
                <td>{c.label}</td>
                <td className="combo">
                  {capturingId === c.id ? (
                    <span className="capturing">Pulsa una combinación… (Esc cancela)</span>
                  ) : (
                    <kbd>{comboLabel(bindings[c.id])}</kbd>
                  )}
                </td>
                <td>
                  <button className="mini" onClick={() => setCapturingId(c.id)}>Cambiar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <footer className="modal-foot">
          <button className="mini" onClick={resetAll}>Restaurar valores por defecto</button>
        </footer>
      </div>
    </div>
  );
}
