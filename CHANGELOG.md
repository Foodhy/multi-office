# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es/1.0.0/) y
[Versionado Semántico](https://semver.org/lang/es/).

## [0.1.0] — 2026-06-25

Primera versión. Word + Excel + PowerPoint en una sola app web local sobre un formato único
`.mox` (bloques universales): un mismo archivo se abre y edita en 3 vistas.

### Añadido

**Núcleo (`packages/core`)**
- Modelo de bloques universales: heading, paragraph, list, table, image.
- Formato `.mox` = ZIP con `document.json` + `media/` (vía `fflate`).
- Adapters por vista (`doc`, `sheet`, `slides`): bloques ↔ representación de cada vista.
- Tamaño por bloque (`size`: S/M/L/XL), opcional y backward-compatible.

**Backend (`apps/server` — NestJS + Fastify)**
- API de archivos: listar / leer / guardar `.mox` en `./data`.
- Validación de nombre (rechaza path-traversal y no-`.mox`).

**Frontend (`apps/web` — Vite + React + Zustand)**
- 3 vistas sobre los mismos bloques: Documento, Hoja, Slides.
- Editor de bloques real: crear, borrar, mover, filas/columnas de tabla, items de lista.
- Hoja: grid editable con redimensionado de columnas.
- Slides: lienzo 16:9 con auto-encajar, panel lateral para mover bloques, crear slides.
- Imágenes: subir y renderizar en las 3 vistas (modelo `media/`).
- Undo/redo (historial), auto-save con debounce, atajos de teclado personalizables.

**Interoperabilidad Office**
- Export `.docx` / `.xlsx` / `.pptx` (libs `docx`, SheetJS, `pptxgenjs`).
- Import `.docx` / `.xlsx` / `.pptx` (`mammoth`, SheetJS, parse OOXML directo para pptx).
- Parsers/exporters cargados de forma perezosa.

**Tooling**
- Monorepo pnpm; scripts `start.sh`/`stop.sh` (+ `.ps1` Windows); `pnpm dev`.
- Puertos: web 7700, server 7701; `start.sh` abre el navegador.
- Icono `assets/multi-office.svg`. Documentación: `README.md`, `ROADMAP.md`, `CLAUDE.md`.

[0.1.0]: https://example.com/multi-office/releases/tag/v0.1.0
