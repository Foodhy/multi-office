import { useMemo, useRef } from 'react';
import { sheetAdapter } from '@multi-office/core';
import { useDoc } from '../store/document';
import { MediaImage } from '../components/MediaImage';

/**
 * Vista Hoja: proyecta los bloques a un grid de celdas con el adapter `sheet`. Al editar una
 * celda, reconstruye los bloques (`sheetToBlocks`) y los escribe en el store → Doc y Slides ven
 * el cambio. Los anchos de columna se arrastran desde el header y se guardan en
 * `views.sheet.columnWidths`.
 */
const PAD_ROWS = 4;
const DEFAULT_COL_WIDTH = 140;
const MIN_COL_WIDTH = 48;

export function SheetView() {
  const { doc, setBlocks, setViews } = useDoc();
  const model = useMemo(() => sheetAdapter.blocksToSheet(doc.blocks), [doc.blocks]);

  const maxCols = Math.max(1, ...model.rows.map((r) => r.cells.length));
  const colLabels = Array.from({ length: maxCols }, (_, i) => String.fromCharCode(65 + i));
  const widths = doc.views.sheet.columnWidths ?? [];
  const widthOf = (c: number) => widths[c] ?? DEFAULT_COL_WIDTH;

  // Estado del arrastre vivo, sin re-render por cada pixel.
  const drag = useRef<{ col: number; startX: number; startW: number } | null>(null);

  const editCell = (rowIdx: number, colIdx: number, value: string) => {
    const rows = model.rows.map((r) => ({ ...r, cells: [...r.cells] }));
    while (rows[rowIdx].cells.length <= colIdx) rows[rowIdx].cells.push('');
    rows[rowIdx].cells[colIdx] = value;
    setBlocks(sheetAdapter.sheetToBlocks({ rows }));
  };

  const setWidth = (col: number, w: number) => {
    const next = [...widths];
    while (next.length <= col) next.push(DEFAULT_COL_WIDTH);
    next[col] = Math.max(MIN_COL_WIDTH, Math.round(w));
    setViews({ ...doc.views, sheet: { ...doc.views.sheet, columnWidths: next } });
  };

  const startResize = (col: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    drag.current = { col, startX: e.clientX, startW: widthOf(col) };
    const onMove = (ev: MouseEvent) => {
      if (!drag.current) return;
      setWidth(drag.current.col, drag.current.startW + (ev.clientX - drag.current.startX));
    };
    const onUp = () => {
      drag.current = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <table className="grid">
      <colgroup>
        <col style={{ width: 40 }} />
        {colLabels.map((_, c) => (
          <col key={c} style={{ width: widthOf(c) }} />
        ))}
      </colgroup>
      <thead>
        <tr>
          <th />
          {colLabels.map((c, ci) => (
            <th key={c} className="colhead">
              {c}
              <span
                className="col-resize"
                title="Arrastra para ajustar el ancho"
                onMouseDown={(e) => startResize(ci, e)}
              />
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {model.rows.map((row, r) => (
          <tr key={`${row.blockId}-${r}`}>
            <td className="rowhead">{r + 1}</td>
            {row.origin.kind === 'image' ? (
              <td colSpan={maxCols} className="cell-img">
                <MediaImage mediaId={row.origin.mediaId} alt={row.origin.alt} className="sheet-img" />
              </td>
            ) : (
              colLabels.map((_, c) => (
                <td key={c}>
                  <input
                    defaultValue={row.cells[c] ?? ''}
                    key={`${row.blockId}-${r}-${c}-${row.cells[c] ?? ''}`}
                    onBlur={(e) => {
                      if (e.target.value !== (row.cells[c] ?? '')) editCell(r, c, e.target.value);
                    }}
                  />
                </td>
              ))
            )}
          </tr>
        ))}
        {Array.from({ length: PAD_ROWS }, (_, i) => (
          <tr key={`pad-${i}`}>
            <td className="rowhead">{model.rows.length + i + 1}</td>
            {colLabels.map((_, c) => (
              <td key={c}>
                <input disabled placeholder="" />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
