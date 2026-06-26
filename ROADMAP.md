# Roadmap — Multi-Office

Word + Excel + PowerPoint en una sola app. Un formato único `.mox` (bloques universales) que se
abre y edita en 3 vistas: **Documento**, **Hoja** y **Slides**. Una sola fuente de verdad; cada
vista interpreta los mismos bloques.

---

## ✅ Hecho

### Núcleo (`packages/core`)
- [x] Modelo de **bloques universales** (heading, paragraph, list, table, image)
- [x] Formato `.mox` = ZIP con `document.json` + `media/` (vía `fflate`)
- [x] Adapters por vista: `doc`, `sheet`, `slides` (bloques ↔ representación de cada vista)
- [x] `size` por bloque (S/M/L/XL), opcional y backward-compatible
- [x] Tests: round-trip `.mox`, adapters bidireccionales, slides vacías/huérfanos (10/10)

### Backend (`apps/server` — NestJS + Fastify)
- [x] `FilesModule`: listar / leer / guardar `.mox` en `./data`
- [x] Validación de nombre (rechaza path-traversal y no-`.mox`)

### Frontend (`apps/web` — Vite + React + Zustand)
- [x] Shell con selector de vista + sidebar de archivos
- [x] **3 vistas** sobre los mismos bloques:
  - Documento: edición lineal in-place
  - Hoja: grid editable + **resize de columnas** (persistido en `views.sheet.columnWidths`)
  - Slides: lienzo 16:9 con **auto-encajar** (escala el contenido para no cortarse)
- [x] **Editor de bloques real**: crear, borrar, mover ↑/↓, filas/columnas de tabla, items de lista
- [x] **Slides**: crear slide (incl. vacías), mover bloques entre slides desde panel lateral
- [x] **Imágenes**: subir (drag/picker) → `media[]`, render real en las 3 vistas
- [x] **Undo/redo** (historial 100 estados) + botones + `⌘Z` / `⌘⇧Z`
- [x] **Auto-save** con debounce (1.5s)
- [x] **Atajos personalizables** (rebind + persist en localStorage)
- [x] **Tamaño de fuente por bloque** (S/M/L/XL)

### Interoperabilidad Office
- [x] **Export** `.docx` (lib `docx`), `.xlsx` (SheetJS), `.pptx` (`pptxgenjs`)
- [x] **Import** `.docx` (`mammoth`), `.xlsx` (SheetJS), `.pptx` (parse OOXML directo con `fflate`)
- [x] Parsers/exporters **lazy-loaded** (no inflan el bundle inicial)
- [x] Round-trip verificado: xlsx (tabla idéntica) y pptx (slides reconstruidas)

### Tooling
- [x] Monorepo pnpm; `start.sh`/`stop.sh` (+ `.ps1` Windows); `pnpm dev`
- [x] Puertos 7700 (web) / 7701 (server); `start.sh` abre el navegador
- [x] Icono `assets/multi-office.svg`

---

## 🔜 Próximo

### Fidelidad de import/export
- [ ] Importar **imágenes** desde `.docx` y `.pptx` (mammoth las da como data URLs; pptx vía media del ZIP)
- [ ] Preservar **estilos básicos** (negrita, cursiva, color) — hoy solo texto plano
- [ ] Mapear listas anidadas y tablas con celdas combinadas
- [ ] Importar **anchos de columna** reales del `.xlsx`

### Editor
- [ ] **Rich text** dentro de bloques (negrita/cursiva/enlaces) — el modelo solo guarda texto plano
- [ ] **Drag & drop** de bloques (reordenar arrastrando, no solo ↑/↓)
- [ ] Reordenar **slides** arrastrando thumbnails
- [ ] **Zoom** del lienzo de slides (además del auto-fit)
- [ ] Más tipos de bloque: cita, código, separador, checkbox

### Hoja de cálculo
- [ ] **Fórmulas** básicas (`=A1+B2`, SUM, etc.) — motor de cálculo mínimo
- [ ] Formato de celda (número, moneda, fecha)
- [ ] Resize de **filas**; insertar/borrar fila o columna por posición

### Persistencia y colaboración
- [ ] **Carpetas** y organización de archivos en el sidebar
- [ ] Renombrar / borrar archivos desde la UI
- [ ] Historial de versiones del `.mox`
- [ ] (Lejano) edición colaborativa en tiempo real

### Empaquetado
- [ ] Build de producción servida por el backend (un solo proceso)
- [ ] Empaquetar como app de escritorio (Tauri/Electron) — opcional, hoy es web local
- [ ] Asociar la extensión `.mox` al sistema operativo

### Calidad
- [ ] Tests de componentes (Vitest + Testing Library) para las 3 vistas
- [ ] Tests e2e del backend (NestJS)
- [ ] Test de import `.docx` en entorno con DOM (jsdom) — hoy solo se valida en navegador

---

## 🧭 Plan de ejecución (orden sugerido)

Iteraciones ordenadas por valor y dependencia. Cada una es un bloque entregable y verificable
(tsc + build + tests + smoke) antes de pasar a la siguiente.

### Iteración A — Rich text en bloques
*Por qué primero:* desbloquea fidelidad de import/export y mejora la edición real.
1. Extender el modelo: `text` pasa de `string` a runs con marcas (`bold`, `italic`, `link`).
   Mantener compatibilidad (string plano = un run sin marcas).
2. Editor: toolbar contextual (negrita/cursiva/enlace) en Doc y Slides.
3. Adapters: serializar runs en `.mox`; degradar a texto plano en Hoja.
4. Export/import: mapear marcas a/desde `docx`/`pptx`.
5. Tests: round-trip de runs en `.mox` + export→import preservando negrita.

### Iteración B — Imágenes y estilos en import/export Office
*Depende de A para estilos.*
1. Import `.docx`: extraer imágenes (data URLs de mammoth) → `media[]` + bloque image.
2. Import `.pptx`: leer `ppt/media/*` del ZIP, asociar por relación (`rels`).
3. Export: ya inserta imágenes; verificar negrita/cursiva tras Iteración A.
4. Importar anchos de columna del `.xlsx` → `views.sheet.columnWidths`.
5. Tests: round-trip con imagen embebida en los 3 formatos.

### Iteración C — Fórmulas en Hoja
*Aislada, no depende de A/B.*
1. Modelo: celda puede guardar fórmula (`=A1+B2`). Decidir si en `table` o nuevo tipo.
2. Motor mínimo: parser + evaluación de refs `A1`, `+ - * /`, `SUM/AVG`.
3. Recalcular al editar; mostrar valor, editar fórmula.
4. Export `.xlsx`: escribir fórmula real (SheetJS soporta `f`).
5. Tests: evaluación + ciclos detectados + export de fórmula.

### Iteración D — UX de edición (drag & drop, zoom)
1. Drag & drop de bloques en Doc (reordenar arrastrando).
2. Reordenar slides arrastrando thumbnails.
3. Mover bloque entre slides por drag (además del menú lateral).
4. Zoom del lienzo de slides (50–150%) junto al auto-fit.
5. Más bloques: cita, código, separador, checkbox.

### Iteración E — Gestión de archivos
1. Backend: renombrar / borrar / mover `.mox`; soporte de subcarpetas.
2. UI sidebar: árbol de carpetas, renombrar inline, borrar con confirmación.
3. Historial de versiones (guardar snapshots `.mox` con timestamp).

### Iteración F — Empaquetado y distribución
1. Servir el build de producción desde el backend (un solo proceso/puerto).
2. Asociar extensión `.mox` al SO (abrir con doble clic).
3. (Opcional) Empaquetar escritorio con Tauri o Electron.

### Iteración G — Calidad continua (transversal)
- Tests de componentes (Vitest + Testing Library) de las 3 vistas.
- Test de import `.docx` con jsdom (hoy solo se valida en navegador).
- E2e del backend (NestJS).
- CI: correr tsc + build + tests en cada cambio.

> Regla: terminar y verificar una iteración antes de empezar la siguiente. A y C son
> independientes — se pueden intercambiar según prioridad del momento.

---

## Notas de diseño
- **Una fuente de verdad**: el contenido vive solo en `blocks`; `views` guarda *cómo* presentar
  (agrupación de slides, anchos de columna), nunca *qué* contenido.
- **Sin lock-in de formato**: `.mox` es ZIP + JSON inspeccionable; import/export Office para no
  encerrar los datos.
- **Local-first**: corre en local con pnpm; sin nube por ahora.
