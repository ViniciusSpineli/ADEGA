param(
  [string]$NgrokExe
)

$ErrorActionPreference = "Stop"

if (-not $NgrokExe) {
  $projectRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
  $NgrokExe = Join-Path $projectRoot "tools\ngrok\ngrok.exe"
}

if (!(Test-Path -LiteralPath $NgrokExe)) {
  Write-Host "[aviso] ngrok nao encontrado. Instalando localmente..."
  & "$PSScriptRoot\install-ngrok-local.ps1"
  if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $NgrokExe)) {
    Write-Host "[erro] Falha ao instalar ngrok localmente."
    exit 1
  }
}

$configPath = Join-Path $env:LOCALAPPDATA "ngrok\ngrok.yml"
$needsToken = $true

if (Test-Path -LiteralPath $configPath) {
  $content = Get-Content -Raw -LiteralPath $configPath
  $match = [regex]::Match($content, "authtoken:\s*[""`']?([^""'`\r`\n]+)[""`']?")

  if ($match.Success) {
    $currentToken = $match.Groups[1].Value.Trim()
    if ($currentToken -and $currentToken -ne "SEU_TOKEN_AQUI") {
      $needsToken = $false
    }
  }
}

if (-not $needsToken) {
  Write-Host "[ok] Authtoken do ngrok ja configurado."
  exit 0
}

Write-Host "[acao] Configure o authtoken do ngrok para gerar link publico."
Write-Host "[info] Pegue o token em: https://dashboard.ngrok.com/get-started/your-authtoken"
$token = $env:NGROK_AUTHTOKEN
if (-not $token -or -not $token.Trim()) {
  $token = Read-Host "Cole aqui seu authtoken do ngrok"
}

if (-not $token -or -not $token.Trim()) {
  Write-Host "[erro] Nenhum token informado."
  exit 1
}

& $NgrokExe config add-authtoken $token.Trim()
if ($LASTEXITCODE -ne 0) {
  Write-Host "[erro] Falha ao salvar authtoken no ngrok."
  exit 1
}

Write-Host "[ok] Authtoken configurado com sucesso."
exit 0
