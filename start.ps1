# Multi-Office - arranca backend (NestJS) y frontend (Vite) en local y abre el navegador (Windows).
$ErrorActionPreference = "Stop"
Set-Location -Path $PSScriptRoot

$webPort = 7700
$serverPort = 7701
$runDir = ".run"
New-Item -ItemType Directory -Force -Path $runDir | Out-Null

if (-not (Test-Path "node_modules") -or -not (Test-Path "apps/web/node_modules")) {
  Write-Host "[multi-office] instalando dependencias..."
  pnpm install
}

Write-Host "[multi-office] iniciando server (NestJS) :$serverPort ..."
$env:PORT = $serverPort
$server = Start-Process pnpm -ArgumentList "--filter","@multi-office/server","dev" `
  -PassThru -RedirectStandardOutput "$runDir/server.log" -RedirectStandardError "$runDir/server.err.log"
$server.Id | Out-File "$runDir/server.pid"

Write-Host "[multi-office] iniciando web (Vite) :$webPort ..."
$web = Start-Process pnpm -ArgumentList "--filter","@multi-office/web","dev" `
  -PassThru -RedirectStandardOutput "$runDir/web.log" -RedirectStandardError "$runDir/web.err.log"
$web.Id | Out-File "$runDir/web.pid"

$url = "http://localhost:$webPort"
Write-Host "[multi-office] esperando a $url ..."
for ($i = 0; $i -lt 40; $i++) {
  try { Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 1 | Out-Null; break } catch { Start-Sleep -Milliseconds 500 }
}
Start-Process $url

Write-Host ""
Write-Host "  Frontend: $url  (abierto en el navegador)"
Write-Host "  Backend:  http://localhost:$serverPort"
Write-Host ""
Write-Host "  Parar: ./stop.ps1"
