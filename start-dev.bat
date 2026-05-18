@echo off
setlocal EnableExtensions

set "ROOT_DIR=%~dp0"
if "%ROOT_DIR:~-1%"=="\" set "ROOT_DIR=%ROOT_DIR:~0,-1%"
set "BACKEND_DIR=%ROOT_DIR%"
set "FRONTEND_DIR=%ROOT_DIR%\frontend"
set "BACKEND_PORT=8000"
set "FRONTEND_PORT=5173"
set "CHECK_ONLY=0"
set "PYTHON_CMD="

if exist "%ROOT_DIR%\backend\manage.py" (
    set "BACKEND_DIR=%ROOT_DIR%\backend"
)

for %%A in (%*) do (
    if /I "%%~A"=="--check-only" set "CHECK_ONLY=1"
)

echo [info] Projeto raiz: %ROOT_DIR%
echo [info] Backend dir: %BACKEND_DIR%
echo [info] Frontend dir: %FRONTEND_DIR%

if not exist "%BACKEND_DIR%\manage.py" (
    echo [erro] manage.py nao encontrado. Verifique em:
    echo        "%ROOT_DIR%"
    echo        "%ROOT_DIR%\backend"
    exit /b 1
)

if not exist "%FRONTEND_DIR%\package.json" (
    echo [erro] package.json nao encontrado em "%FRONTEND_DIR%".
    exit /b 1
)

call :resolve_python
if errorlevel 1 exit /b 1

where npm >nul 2>&1
if errorlevel 1 (
    echo [erro] npm nao encontrado no PATH. Instale o Node.js.
    exit /b 1
)

call :check_port_available %BACKEND_PORT% backend
if errorlevel 1 exit /b 1

call :check_port_available %FRONTEND_PORT% frontend
if errorlevel 1 exit /b 1

if not exist "%BACKEND_DIR%\venv\Scripts\python.exe" (
    echo [info] Ambiente virtual nao encontrado. Criando venv...
    cd /d "%BACKEND_DIR%"
    %PYTHON_CMD% -m venv venv
    if errorlevel 1 (
        echo [erro] Falha ao criar o ambiente virtual.
        exit /b 1
    )
)

if not exist "%BACKEND_DIR%\requirements.txt" (
    echo [erro] requirements.txt nao encontrado em "%BACKEND_DIR%".
    exit /b 1
)

echo [info] Atualizando dependencias do backend...
pushd "%BACKEND_DIR%"
call "%BACKEND_DIR%\venv\Scripts\activate.bat"
python -m pip install --upgrade pip
pip install -r requirements.txt
if errorlevel 1 (
    echo [erro] Falha ao instalar dependencias do backend.
    popd
    exit /b 1
)
popd

if not exist "%FRONTEND_DIR%\node_modules" (
    echo [info] Instalando dependencias do frontend...
    pushd "%FRONTEND_DIR%"
    npm install
    if errorlevel 1 (
        echo [erro] Falha ao instalar dependencias do frontend.
        popd
        exit /b 1
    )
    popd
)

if "%CHECK_ONLY%"=="1" (
    echo [ok] Preflight concluido com sucesso.
    exit /b 0
)

echo [info] Iniciando backend e frontend...
start "ADEGA Backend" cmd.exe /k call "%ROOT_DIR%\scripts\run-backend-dev.bat" "%BACKEND_DIR%" "%BACKEND_PORT%"
start "ADEGA Frontend" cmd.exe /k call "%ROOT_DIR%\scripts\run-frontend-dev.bat" "%FRONTEND_DIR%" "%FRONTEND_PORT%"

echo [ok] Servicos iniciados:
echo       Backend : http://127.0.0.1:%BACKEND_PORT%
echo       Frontend: http://127.0.0.1:%FRONTEND_PORT%

endlocal
exit /b 0

:resolve_python
where py >nul 2>&1
if not errorlevel 1 (
    set "PYTHON_CMD=py -3"
    exit /b 0
)

where python >nul 2>&1
if errorlevel 1 (
    echo [erro] Python nao encontrado no PATH.
    exit /b 1
)

set "PYTHON_CMD=python"
exit /b 0

:check_port_available
setlocal EnableDelayedExpansion
set "PORT=%~1"
set "SERVICE=%~2"
set "PORT_PID="
set "PROC_NAME="

for /f "tokens=5" %%P in ('netstat -ano ^| findstr /R /C:":!PORT! .*LISTENING"') do (
    set "PORT_PID=%%P"
    goto port_found
)

endlocal & exit /b 0

:port_found
for /f "tokens=1 delims=," %%N in ('tasklist /FI "PID eq !PORT_PID!" /FO CSV /NH') do (
    set "PROC_NAME=%%~N"
)

if not defined PROC_NAME set "PROC_NAME=desconhecido"
echo [erro] Porta !PORT! ja esta em uso por !PROC_NAME! (PID !PORT_PID!).
echo        Finalize o processo atual ou altere a porta antes de iniciar o !SERVICE!.
endlocal & exit /b 1
