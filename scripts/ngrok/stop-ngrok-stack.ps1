$ErrorActionPreference = "Stop"

$existingNgrok = Get-CimInstance Win32_Process -Filter "name='ngrok.exe'" -ErrorAction SilentlyContinue
if (-not $existingNgrok) {
  Write-Host "[info] Nenhum processo ngrok em execucao."
  exit 0
}

$killed = 0
foreach ($proc in $existingNgrok) {
  try {
    Stop-Process -Id $proc.ProcessId -Force -ErrorAction Stop
    $killed++
  } catch {
    # ignora se processo terminou antes
  }
}

Write-Host "[ok] Processos ngrok finalizados: $killed"
