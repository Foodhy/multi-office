# Multi-Office - detiene los procesos arrancados por start.ps1 (Windows).
Set-Location -Path $PSScriptRoot
$runDir = ".run"

function Stop-Pid($name, $file) {
  $path = Join-Path $runDir $file
  if (Test-Path $path) {
    $procId = Get-Content $path
    try {
      Stop-Process -Id $procId -Force -ErrorAction Stop
      Write-Host "[multi-office] $name detenido (pid $procId)"
    } catch {
      Write-Host "[multi-office] $name ya no corría"
    }
    Remove-Item $path -Force
  }
}

Stop-Pid "server" "server.pid"
Stop-Pid "web" "web.pid"
Write-Host "[multi-office] detenido."
