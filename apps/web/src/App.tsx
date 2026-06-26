import { useEffect, useState } from 'react';
import type { ViewKind } from '@multi-office/core';
import { useDoc } from './store/document';
import { DocView } from './views/DocView';
import { SheetView } from './views/SheetView';
import { SlidesView } from './views/SlidesView';
import { useAutoSave } from './hooks/useAutoSave';
import { useKeybindings } from './keys/useKeybindings';
import { ShortcutsPanel } from './components/ShortcutsPanel';
import { ExportMenu } from './components/ExportMenu';
import { ImportButton } from './components/ImportButton';

const VIEWS: { kind: ViewKind; label: string; accent: string }[] = [
  { kind: 'doc', label: 'Documento', accent: 'var(--doc)' },
  { kind: 'sheet', label: 'Hoja', accent: 'var(--sheet)' },
  { kind: 'slides', label: 'Slides', accent: 'var(--slides)' },
];

export function App() {
  const { doc, view, fileName, files, dirty, status, autoSave, past, future, undo, redo, toggleAutoSave, setView, setTitle, newDoc, open, save, refreshFiles } = useDoc();
  const [saveAs, setSaveAs] = useState('');
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [capturing, setCapturing] = useState(false);

  useEffect(() => {
    refreshFiles();
  }, [refreshFiles]);

  useAutoSave();
  useKeybindings(capturing);

  const activeAccent = VIEWS.find((v) => v.kind === view)!.accent;

  return (
    <div className="app" style={{ ['--accent' as string]: activeAccent }}>
      <header className="topbar">
        <div className="brand">
          <img src="/multi-office.svg" width={26} height={26} alt="" />
          <input
            className="title"
            value={doc.meta.title}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="Título del documento"
          />
          {dirty && <span className="dot" title="Cambios sin guardar" />}
        </div>

        <nav className="tabs">
          {VIEWS.map((v) => (
            <button
              key={v.kind}
              className={view === v.kind ? 'tab active' : 'tab'}
              style={{ ['--tab-accent' as string]: v.accent }}
              onClick={() => setView(v.kind)}
            >
              {v.label}
            </button>
          ))}
        </nav>

        <div className="actions">
          <button className="icon-btn" disabled={past.length === 0} onClick={undo} title="Deshacer (⌘Z)">↺</button>
          <button className="icon-btn" disabled={future.length === 0} onClick={redo} title="Rehacer (⌘⇧Z)">↻</button>
          <button
            className={autoSave ? 'toggle on' : 'toggle'}
            onClick={toggleAutoSave}
            title={fileName ? '' : 'Guarda el archivo una vez para activar el auto-guardado'}
          >
            Auto-save {autoSave ? 'ON' : 'OFF'}
          </button>
          <button onClick={() => setShowShortcuts(true)} title="Atajos de teclado">⌨</button>
          <ImportButton />
          <ExportMenu />
          <button onClick={() => newDoc()}>Nuevo</button>
          <button onClick={() => save()}>{fileName ? 'Guardar' : 'Guardar como…'}</button>
        </div>
      </header>

      <div className="body">
        <aside className="sidebar">
          <div className="side-head">Archivos</div>
          <ul className="files">
            {files.length === 0 && <li className="muted">Sin archivos aún</li>}
            {files.map((f) => (
              <li key={f.name}>
                <button
                  className={f.name === fileName ? 'file active' : 'file'}
                  onClick={() => open(f.name)}
                  title={`${(f.size / 1024).toFixed(1)} KB · ${f.name}`}
                >
                  {f.name}
                </button>
              </li>
            ))}
          </ul>
          <div className="save-as">
            <input
              placeholder="nombre.mox"
              value={saveAs}
              onChange={(e) => setSaveAs(e.target.value)}
            />
            <button
              disabled={!saveAs.trim()}
              onClick={() => {
                const n = saveAs.trim().endsWith('.mox') ? saveAs.trim() : `${saveAs.trim()}.mox`;
                save(n);
                setSaveAs('');
              }}
            >
              Guardar
            </button>
          </div>
        </aside>

        <main className="canvas">
          {view === 'doc' && <DocView />}
          {view === 'sheet' && <SheetView />}
          {view === 'slides' && <SlidesView />}
        </main>
      </div>

      <footer className="statusbar">
        <span>{status}</span>
        {autoSave && <span className="auto-ind">{dirty ? '○ auto-guardando…' : '● auto-save activo'}</span>}
      </footer>

      {showShortcuts && (
        <ShortcutsPanel onClose={() => setShowShortcuts(false)} onCapturingChange={setCapturing} />
      )}
    </div>
  );
}
