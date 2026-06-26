# CLAUDE.md

Guía para trabajar en **Multi-Office**. Lee esto antes de tocar código.

## Qué es

Word + Excel + PowerPoint en una sola app web local. Un formato único `.mox` (bloques
universales) que se abre y edita en 3 vistas: **Documento**, **Hoja**, **Slides**. Hay UNA sola
fuente de verdad (`blocks`); cada vista la interpreta vía adapters. Ver `ROADMAP.md` para estado
y plan.

## Comandos

```bash
./start.sh        # levanta server (7701) + web (7700) y abre el navegador
./stop.sh         # detiene ambos (úsalo SIEMPRE antes de re-arrancar)
pnpm dev          # alternativa: ambos en foreground

pnpm --filter @multi-office/core test     # tests del núcleo (vitest)
pnpm --filter @multi-office/web exec tsc --noEmit   # typecheck web
pnpm --filter @multi-office/web exec vite build     # build web
```

Puertos: **web 7700**, **server 7701** (NO 3000/5173 — están en uso en esta máquina).
El frontend llama `/api/*` → proxy de Vite → server `:7701`.

## Estructura

```
packages/core      Modelo de bloques + formato .mox + adapters (compartido, ESM, .ts directo)
apps/server        NestJS + Fastify. Solo guarda/lee bytes .mox en ./data (NO parsea)
apps/web           Vite + React + Zustand. Toda la lógica de vista/import/export vive aquí
```

## Arquitectura — reglas que NO se rompen

- **Una fuente de verdad**: el contenido vive solo en `doc.blocks`. `doc.views` guarda *cómo*
  presentar (agrupación de slides en `views.slides.pages`, anchos en `views.sheet.columnWidths`),
  nunca *qué* contenido. Editar en cualquier vista muta los mismos `blocks`.
- **Adapters** (`packages/core/src/adapters/`): funciones puras `blocksToX` / `xToBlocks`. Si una
  vista necesita transformar bloques, va aquí, no en el componente.
- **El server NO conoce el formato**: solo persiste bytes. Serialize/parse de `.mox` vive en
  `packages/core` y corre en el cliente.
- **Tipos de bloque**: heading, paragraph, list, table, image. `size?` (S/M/L/XL) es opcional en
  todos (BaseBlock). Campos nuevos: hazlos opcionales para no romper `.mox` existentes.

## Store (Zustand) — `apps/web/src/store/document.ts`

- Toda mutación del doc pasa por el helper `commit(producer)` → registra undo, limpia redo, marca
  `dirty`. NO mutes `doc` con `set` directo salvo en open/save/newDoc/loadDoc (que resetean historial).
- `setView` NO es undo-able (navegación, no contenido).
- Acciones clave: `setBlocks`, `updateBlock`, `addBlock`, `removeBlock`, `moveBlock`, `setViews`,
  `addSlide`, `assignBlockToSlide`, `addMedia`, `undo`, `redo`, `loadDoc`.

## Import/Export Office

- Viven en `apps/web/src/export/` y `apps/web/src/import/`, **lazy-loaded** (dynamic import) para
  no inflar el bundle inicial — mantenlo así.
- Export: `docx` (lib `docx`), `xlsx` (SheetJS), `pptx` (`pptxgenjs`). Reusan los adapters.
- Import: `docx` (`mammoth/mammoth.browser`), `xlsx` (SheetJS), `pptx` (parse ZIP OOXML con
  `fflate`, sin lib dedicada).
- Best-effort: hoy texto plano, sin imágenes en docx/pptx import, sin estilos finos. Ver Roadmap A/B.

## Convenciones

- Comentarios y UI en **español** (es el idioma del proyecto). Código/identificadores en inglés.
- Imports de `@multi-office/core` usan extensión `.js` en el source aunque el archivo sea `.ts`
  (resolución ESM). Vite/vitest lo resuelven; Node puro NO (no rewrite `.js`→`.ts`).
- No uses `Date.now()`/`new Date()` dentro de `packages/core` — el tiempo se inyecta como ISO
  string desde el caller (mantiene los tests deterministas).

## Verificación antes de dar algo por hecho

Corre y confirma salida (no asumas):
1. `pnpm --filter @multi-office/core test` — núcleo verde
2. `tsc --noEmit` en web — sin errores de tipo
3. `vite build` — compila y hace code-splitting
4. Para flujos de runtime (auto-fit, blob URLs, DOMParser): arranca la app y verifica los módulos
   cargan (`curl http://localhost:7700/src/...` da 200, log sin errores).

## Gotchas

- **Siempre `./stop.sh` antes de re-arrancar**: dos `start.sh` chocan y Vite muere con exit 143.
- En esta máquina hay otros Vite corriendo en 5173 — ignóralos, no son de este proyecto.
- `mammoth` y `DOMParser` solo corren en navegador → el round-trip de import `.docx` no se prueba
  en Node; valídalo en la app.
- `.mox` es ZIP: la firma `PK\x03\x04` confirma archivos OOXML válidos en tests de export.
- No hay git en este repo aún (`git init` si se necesita versionado).
