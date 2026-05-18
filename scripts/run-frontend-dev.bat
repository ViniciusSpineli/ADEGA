@echo off
setlocal EnableExtensions

set "FRONTEND_DIR=%~1"
set "FRONTEND_PORT=%~2"

if not defined FRONTEND_DIR (
    echo [erro] FRONTEND_DIR nao informado.
    exit /b 1
)

if not defined FRONTEND_PORT (
    set "FRONTEND_PORT=5173"
)

if not exist "%FRONTEND_DIR%\package.json" (
    echo [erro] package.json nao encontrado em "%FRONTEND_DIR%".
    exit /b 1
)

pushd "%FRONTEND_DIR%"
npm run dev -- --host 0.0.0.0 --port %FRONTEND_PORT% --strictPort
popd

endlocal
