@echo off
setlocal EnableExtensions

set "ROOT_DIR=%~dp0"
if "%ROOT_DIR:~-1%"=="\" set "ROOT_DIR=%ROOT_DIR:~0,-1%"
set "BACKEND_DIR=%ROOT_DIR%"
set "FRONTEND_DIR=%ROOT_DIR%\frontend"
set "CHECK_ONLY=0"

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

where python >nul 2>&1
if errorlevel 1 (
    echo [erro] Python nao encontrado no PATH.
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [erro] npm nao encontrado no PATH. Instale o Node.js.
    exit /b 1
)

if not exist "%BACKEND_DIR%\venv\Scripts\python.exe" (
    echo [info] Ambiente virtual nao encontrado. Criando venv...
    cd /d "%BACKEND_DIR%"
    python -m venv venv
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
start "ADEGA Backend" cmd.exe /k "pushd ""%BACKEND_DIR%"" && call ""%BACKEND_DIR%\venv\Scripts\activate.bat"" && python manage.py runserver"
start "ADEGA Frontend" cmd.exe /k "pushd ""%FRONTEND_DIR%"" && npm run dev"

echo [ok] Servicos iniciados:
echo       Backend : http://127.0.0.1:8000
echo       Frontend: http://localhost:5173

endlocal
