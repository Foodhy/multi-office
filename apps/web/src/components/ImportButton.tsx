import { useRef } from 'react';
import { parseMox } from '@multi-office/core';
import { useDoc } from '../store/document';

/**
 * Botón "Importar": abre el selector de archivos y carga .mox / .docx / .xlsx / .pptx al store.
 * Los parsers de Office se cargan de forma perezosa (solo al importar ese tipo).
 */
export function ImportButton() {
  const ref = useRef<HTMLInputElement>(null);
  const loadDoc = useDoc((s) => s.loadDoc);
  const setStatus = (status: string) => useDoc.setState({ status });

  const handle = async (file: File) => {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const now = new Date().toISOString();
    const ext = file.name.toLowerCase().split('.').pop();
    const title = file.name.replace(/\.[^.]+$/, '');
    setStatus(`Importando ${file.name}…`);
    try {
      if (ext === 'mox') {
        loadDoc(parseMox(bytes), title);
      } else if (ext === 'xlsx') {
        const { fromXlsx } = await import('../import/fromXlsx');
        loadDoc(fromXlsx(bytes, title, now));
      } else if (ext === 'docx') {
        const { fromDocx } = await import('../import/fromDocx');
        loadDoc(await fromDocx(bytes, title, now));
      } else if (ext === 'pptx') {
        const { fromPptx } = await import('../import/fromPptx');
        loadDoc(fromPptx(bytes, title, now));
      } else {
        setStatus(`Formato no soportado: .${ext}`);
      }
    } catch (e) {
      setStatus(`Error importando: ${(e as Error).message}`);
    }
  };

  return (
    <>
      <button onClick={() => ref.current?.click()} title="Importar archivo">Importar</button>
      <input
        ref={ref}
        type="file"
        accept=".mox,.docx,.xlsx,.pptx"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handle(f);
          e.target.value = '';
        }}
      />
    </>
  );
}
