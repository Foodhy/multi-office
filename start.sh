#!/usr/bin/env bash
# Multi-Office — arranca backend (NestJS) y frontend (Vite) en local y abre el navegador.
set -euo pipefail
cd "$(dirname "$0")"

WEB_PORT=7700
SERVER_PORT=7701
RUN_DIR=".run"
mkdir -p "$RUN_DIR"

# Instala dependencias si faltan.
if [ ! -d "node_modules" ] || [ ! -d "apps/web/node_modules" ]; then
  echo "[multi-office] instalando dependencias..."
  pnpm install
fi

# Evita arrancar dos veces.
if [ -f "$RUN_DIR/server.pid" ] && kill -0 "$(cat "$RUN_DIR/server.pid")" 2>/dev/null; then
  echo "[multi-office] ya está corriendo. Usa ./stop.sh primero."
  exit 1
fi

echo "[multi-office] iniciando server (NestJS) :$SERVER_PORT ..."
PORT=$SERVER_PORT pnpm --filter @multi-office/server dev > "$RUN_DIR/server.log" 2>&1 &
echo $! > "$RUN_DIR/server.pid"

echo "[multi-office] iniciando web (Vite) :$WEB_PORT ..."
pnpm --filter @multi-office/web dev > "$RUN_DIR/web.log" 2>&1 &
echo $! > "$RUN_DIR/web.pid"

# Espera a que el frontend responda, luego abre el navegador.
URL="http://localhost:$WEB_PORT"
echo "[multi-office] esperando a $URL ..."
for _ in $(seq 1 40); do
  if curl -s -o /dev/null "$URL" 2>/dev/null; then break; fi
  sleep 0.5
done

if command -v open >/dev/null 2>&1; then
  open "$URL"            # macOS
elif command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$URL"        # Linux
fi

echo ""
echo "  Frontend: $URL  (abierto en el navegador)"
echo "  Backend:  http://localhost:$SERVER_PORT"
echo ""
echo "  Logs:  $RUN_DIR/server.log  /  $RUN_DIR/web.log"
echo "  Parar: ./stop.sh"
