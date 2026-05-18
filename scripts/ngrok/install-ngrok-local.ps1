param(
  [string]$Version = "v3-stable",
  [string]$Arch = "windows-amd64"
)

$ErrorActionPreference = "Stop"

$projectRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$targetDir = Join-Path $projectRoot "tools\ngrok"
$zipPath = Join-Path $targetDir "ngrok.zip"
$downloadUrl = "https://bin.equinox.io/c/bNyj1mQVY4c/ngrok-$Version-$Arch.zip"

if (!(Test-Path -LiteralPath $targetDir)) {
  New-Item -ItemType Directory -Path $targetDir | Out-Null
}

Write-Host "[info] Baixando ngrok de: $downloadUrl"
Invoke-WebRequest -Uri $downloadUrl -OutFile $zipPath

Write-Host "[info] Extraindo ngrok para: $targetDir"
Expand-Archive -Path $zipPath -DestinationPath $targetDir -Force
Remove-Item -LiteralPath $zipPath -Force

$ngrokExe = Join-Path $targetDir "ngrok.exe"
if (!(Test-Path -LiteralPath $ngrokExe)) {
  throw "Falha ao instalar ngrok. ngrok.exe nao foi encontrado."
}

Write-Host "[ok] ngrok instalado localmente em: $ngrokExe"
Write-Host "[proximo passo] Configure o authtoken:"
Write-Host "  & `"$ngrokExe`" config add-authtoken SEU_TOKEN_AQUI"
