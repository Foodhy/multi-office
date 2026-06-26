import * as XLSX from 'xlsx';
import { sheetAdapter, type MoxDocument } from '@multi-office/core';

/**
 * Exporta a .xlsx usando el mismo adapter de la vista Hoja: cada bloque se proyecta a filas de
 * celdas, así el Excel resultante coincide con lo que ves en la pestaña Hoja.
 */
export function toXlsxBlob(doc: MoxDocument): Blob {
  const model = sheetAdapter.blocksToSheet(doc.blocks);
  const aoa = model.rows.map((r) => r.cells);

  const ws = XLSX.utils.aoa_to_sheet(aoa.length ? aoa : [['']]);

  // Anchos de columna desde views.sheet.columnWidths (px → unidades de Excel ≈ px/7).
  const widths = doc.views.sheet.columnWidths;
  if (widths?.length) ws['!cols'] = widths.map((w) => ({ wpx: w }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Hoja');

  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  return new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
