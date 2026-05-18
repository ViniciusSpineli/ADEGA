@echo off
setlocal EnableExtensions

set "BACKEND_DIR=%~1"
set "BACKEND_PORT=%~2"

if not defined BACKEND_DIR (
    echo [erro] BACKEND_DIR nao informado.
    exit /b 1
)

if not defined BACKEND_PORT (
    set "BACKEND_PORT=8000"
)

if not exist "%BACKEND_DIR%\manage.py" (
    echo [erro] manage.py nao encontrado em "%BACKEND_DIR%".
    exit /b 1
)

if not exist "%BACKEND_DIR%\venv\Scripts\python.exe" (
    echo [erro] Python da venv nao encontrado em "%BACKEND_DIR%\venv\Scripts\python.exe".
    exit /b 1
)

pushd "%BACKEND_DIR%"
"%BACKEND_DIR%\venv\Scripts\python.exe" manage.py runserver 127.0.0.1:%BACKEND_PORT%
popd

endlocal
