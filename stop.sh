#!/usr/bin/env bash
# Multi-Office — detiene los procesos arrancados por start.sh.
set -uo pipefail
cd "$(dirname "$0")"

RUN_DIR=".run"

stop_pid() {
  local name="$1" file="$RUN_DIR/$2"
  if [ -f "$file" ]; then
    local pid
    pid="$(cat "$file")"
    if kill -0 "$pid" 2>/dev/null; then
      # Mata el árbol de procesos (pnpm -> node).
      pkill -P "$pid" 2>/dev/null || true
      kill "$pid" 2>/dev/null || true
      echo "[multi-office] $name detenido (pid $pid)"
    fi
    rm -f "$file"
  fi
}

stop_pid "server" "server.pid"
stop_pid "web" "web.pid"

# Red de seguridad: procesos huérfanos de este proyecto.
pkill -f "multi-office.*ts-node-dev" 2>/dev/null || true
pkill -f "multi-office.*vite" 2>/dev/null || true

echo "[multi-office] detenido."
