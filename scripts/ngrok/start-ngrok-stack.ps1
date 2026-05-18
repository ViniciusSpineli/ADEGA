param(
  [int]$FrontendPort = 0,
  [int]$BackendPort = 8000
)

$ErrorActionPreference = "Stop"

$projectRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$ngrokExe = Join-Path $projectRoot "tools\ngrok\ngrok.exe"
$ngrokConfigPath = Join-Path $PSScriptRoot "ngrok.yml"
$envLocalPath = Join-Path $projectRoot "frontend\.env.local"
$ngrokUrlPath = Join-Path $projectRoot "tools\ngrok\ngrok-last-urls.txt"
$ngrokStdoutLogPath = Join-Path $projectRoot "tools\ngrok\ngrok-last-stdout.log"
$ngrokStderrLogPath = Join-Path $projectRoot "tools\ngrok\ngrok-last-stderr.log"

$detectPort = {
  param([int[]]$Candidates)
  foreach ($port in $Candidates) {
    $listening = Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue
    if ($listening) { return $port }
  }
  return $null
}

if ($FrontendPort -le 0) {
  $detectedFrontendPort = & $detectPort @(5173, 5174)
  if ($detectedFrontendPort) {
    $FrontendPort = $detectedFrontendPort
  } else {
    $FrontendPort = 5173
  }
}

if (!(Test-Path -LiteralPath $ngrokExe)) {
  Write-Host "[erro] ngrok nao encontrado em: $ngrokExe"
  Write-Host "[acao] Execute primeiro:"
  Write-Host "  powershell -ExecutionPolicy Bypass -File `"$PSScriptRoot\install-ngrok-local.ps1`""
  exit 1
}

$existingNgrok = Get-CimInstance Win32_Process -Filter "name='ngrok.exe'" -ErrorAction SilentlyContinue
if ($existingNgrok) {
  foreach ($proc in $existingNgrok) {
    try {
      Stop-Process -Id $proc.ProcessId -Force -ErrorAction Stop
    } catch {
      # ignore race condition when process already exited
    }
  }
  Start-Sleep -Milliseconds 800
}

$ngrokConfig = @"
version: 2
tunnels:
  frontend:
    proto: http
    addr: $FrontendPort
  backend:
    proto: http
    addr: $BackendPort
"@

Set-Content -LiteralPath $ngrokConfigPath -Value $ngrokConfig -Encoding ASCII
Remove-Item -LiteralPath $ngrokUrlPath -ErrorAction SilentlyContinue
Remove-Item -LiteralPath $ngrokStdoutLogPath -ErrorAction SilentlyContinue
Remove-Item -LiteralPath $ngrokStderrLogPath -ErrorAction SilentlyContinue

Write-Host "[info] Iniciando ngrok..."
Write-Host "[info] Frontend port: $FrontendPort"
Write-Host "[info] Backend port : $BackendPort"

$proc = Start-Process `
  -FilePath $ngrokExe `
  -ArgumentList "start --all --config `"$ngrokConfigPath`"" `
  -PassThru `
  -WindowStyle Hidden `
  -RedirectStandardOutput $ngrokStdoutLogPath `
  -RedirectStandardError $ngrokStderrLogPath

$tunnelsResponse = $null
for ($i = 0; $i -lt 30; $i++) {
  Start-Sleep -Seconds 1
  try {
    $tunnelsResponse = Invoke-RestMethod -Uri "http://127.0.0.1:4040/api/tunnels" -Method Get -TimeoutSec 3
    if ($tunnelsResponse.tunnels) { break }
  } catch {
    if (!(Get-Process -Id $proc.Id -ErrorAction SilentlyContinue)) {
      break
    }
  }
}

if (-not $tunnelsResponse -or -not $tunnelsResponse.tunnels) {
  Write-Host "[erro] Nao foi possivel ler os tuneis do ngrok."
  Write-Host "[dica] Verifique se seu authtoken foi configurado:"
  Write-Host "  & `"$ngrokExe`" config add-authtoken SEU_TOKEN_AQUI"

  if (Test-Path -LiteralPath $ngrokStderrLogPath) {
    $errTail = (Get-Content -LiteralPath $ngrokStderrLogPath -Tail 12 -ErrorAction SilentlyContinue) -join [Environment]::NewLine
    if ($errTail) {
      Write-Host ""
      Write-Host "[detalhe] Ultimas linhas de erro do ngrok:"
      Write-Host $errTail
    }
  }

  if (Test-Path -LiteralPath $ngrokStdoutLogPath) {
    $outTail = (Get-Content -LiteralPath $ngrokStdoutLogPath -Tail 8 -ErrorAction SilentlyContinue) -join [Environment]::NewLine
    if ($outTail) {
      Write-Host ""
      Write-Host "[detalhe] Ultimas linhas de saida do ngrok:"
      Write-Host $outTail
    }
  }

  Write-Host ""
  Write-Host "[info] Logs:"
  Write-Host "  $ngrokStdoutLogPath"
  Write-Host "  $ngrokStderrLogPath"
  exit 1
}

$frontendTunnel = $tunnelsResponse.tunnels | Where-Object { $_.name -eq "frontend" -and $_.proto -eq "https" } | Select-Object -First 1
if (-not $frontendTunnel) {
  $frontendTunnel = $tunnelsResponse.tunnels | Where-Object { $_.name -eq "frontend" } | Select-Object -First 1
}

$backendTunnel = $tunnelsResponse.tunnels | Where-Object { $_.name -eq "backend" -and $_.proto -eq "https" } | Select-Object -First 1
if (-not $backendTunnel) {
  $backendTunnel = $tunnelsResponse.tunnels | Where-Object { $_.name -eq "backend" } | Select-Object -First 1
}

if (-not $frontendTunnel) {
  Write-Host "[erro] Tunel do frontend nao foi criado."
  exit 1
}

if ($backendTunnel) {
  $backendApiPublic = "$($backendTunnel.public_url)/api"
  $envContent = @"
VITE_API_BASE_URL=$backendApiPublic
"@
  Set-Content -LiteralPath $envLocalPath -Value $envContent -Encoding ASCII
}

Write-Host ""
Write-Host "[ok] Tunel ativo."
Write-Host "Frontend publico: $($frontendTunnel.public_url)"
if ($backendTunnel) {
  Write-Host "Backend publico : $($backendTunnel.public_url)"
  Write-Host "API publica     : $($backendTunnel.public_url)/api/"
}
Write-Host ""
Write-Host "[importante] Se o frontend ja estiver rodando, reinicie o npm run dev para aplicar o .env.local atualizado."

$urlLines = @(
  "Frontend=$($frontendTunnel.public_url)"
)
if ($backendTunnel) {
  $urlLines += "Backend=$($backendTunnel.public_url)"
  $urlLines += "Api=$($backendTunnel.public_url)/api/"
}
Set-Content -LiteralPath $ngrokUrlPath -Value ($urlLines -join [Environment]::NewLine) -Encoding ASCII

try {
  Set-Clipboard -Value $frontendTunnel.public_url
  Write-Host "[ok] Link do frontend copiado para a area de transferencia."
} catch {
  # ignore environments without clipboard support
}

Write-Host "[ok] Link salvo em: $ngrokUrlPath"
