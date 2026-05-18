@echo off
setlocal EnableExtensions

set "ROOT_DIR=%~dp0"
if "%ROOT_DIR:~-1%"=="\" set "ROOT_DIR=%ROOT_DIR:~0,-1%"

powershell -ExecutionPolicy Bypass -File "%ROOT_DIR%\scripts\ngrok\start-ngrok-stack.ps1" %*
set "PS_EXIT=%ERRORLEVEL%"

endlocal & exit /b %PS_EXIT%
