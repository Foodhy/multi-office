import { useState } from 'react';
import { useDoc } from '../store/document';
import { downloadBlob, baseName } from '../export/download';

/**
 * Menú "Exportar" del toolbar. Genera el archivo Office en el navegador (sin backend) a partir
 * del documento actual y lo descarga. Cada formato reusa el adapter de su vista.
 */
export function ExportMenu() {
  const doc = useDoc((s) => s.doc);
  const setStatus = (status: string) => useDoc.setState({ status });
  const [open, setOpen] = useState(false);

  const run = async (fmt: 'docx' | 'xlsx' | 'pptx') => {
    setOpen(false);
    setStatus(`Exportando ${fmt.toUpperCase()}…`);
    try {
      const name = baseName(doc.meta.title);
      // Carga perezosa: las libs Office (~800 KB) solo se descargan al exportar, no en el arranque.
      if (fmt === 'docx') {
        const { toDocxBlob } = await import('../export/toDocx');
        downloadBlob(await toDocxBlob(doc), `${name}.docx`);
      } else if (fmt === 'xlsx') {
        const { toXlsxBlob } = await import('../export/toXlsx');
        downloadBlob(toXlsxBlob(doc), `${name}.xlsx`);
      } else {
        const { toPptxBlob } = await import('../export/toPptx');
        downloadBlob(await toPptxBlob(doc), `${name}.pptx`);
      }
      setStatus(`Exportado ${name}.${fmt}`);
    } catch (e) {
      setStatus(`Error exportando ${fmt}: ${(e as Error).message}`);
    }
  };

  return (
    <div className="export-wrap">
      <button onClick={() => setOpen((o) => !o)} title="Exportar a Office">Exportar ▾</button>
      {open && (
        <>
          <div className="export-backdrop" onClick={() => setOpen(false)} />
          <div className="export-menu">
            <button onClick={() => run('docx')}>📄 Word (.docx)</button>
            <button onClick={() => run('xlsx')}>📊 Excel (.xlsx)</button>
            <button onClick={() => run('pptx')}>📽 PowerPoint (.pptx)</button>
          </div>
        </>
      )}
    </div>
  );
}
