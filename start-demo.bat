@echo off
setlocal EnableExtensions

set "ROOT_DIR=%~dp0"
if "%ROOT_DIR:~-1%"=="\" set "ROOT_DIR=%ROOT_DIR:~0,-1%"
set "NGROK_EXE=%ROOT_DIR%\tools\ngrok\ngrok.exe"
set "DEMO_NO_PAUSE=0"

for %%A in (%*) do (
    if /I "%%~A"=="--no-pause" set "DEMO_NO_PAUSE=1"
)

echo [info] Etapa 0/3 - Validando ngrok...
powershell -ExecutionPolicy Bypass -File "%ROOT_DIR%\scripts\ngrok\ensure-ngrok-auth.ps1" -NgrokExe "%NGROK_EXE%"
if errorlevel 1 (
    echo [erro] Falha na validacao do ngrok.
    set "EXIT_CODE=1"
    goto finish
)

echo [info] Etapa 1/3 - Iniciando backend + frontend...
call "%ROOT_DIR%\start-dev.bat"
if errorlevel 1 (
    call :is_port_listening 8000
    if errorlevel 1 (
        echo [erro] Falha ao iniciar os servicos locais.
        set "EXIT_CODE=1"
        goto finish
    )

    call :is_port_listening 5173
    if errorlevel 1 (
        call :is_port_listening 5174
        if errorlevel 1 (
            echo [erro] Falha ao iniciar os servicos locais.
            set "EXIT_CODE=1"
            goto finish
        )
    )

    echo [aviso] Servicos ja estavam em execucao. Continuando com ngrok...
)

echo [info] Aguardando servicos estabilizarem...
timeout /t 6 /nobreak >nul

echo [info] Etapa 2/3 - Iniciando tunel ngrok...
call "%ROOT_DIR%\start-ngrok.bat"
if errorlevel 1 (
    echo [erro] Falha ao iniciar ngrok.
    echo [dica] Execute novamente start-demo.bat e informe o authtoken quando solicitado.
    set "EXIT_CODE=1"
    goto finish
)

echo [info] Etapa 3/3 - Finalizado.
echo [ok] Demo online. Compartilhe o link do Frontend publico exibido acima.
set "EXIT_CODE=0"

:finish
if not "%DEMO_NO_PAUSE%"=="1" (
    echo.
    echo [info] Pressione qualquer tecla para fechar esta janela...
    pause >nul
)

endlocal & exit /b %EXIT_CODE%

:is_port_listening
setlocal EnableDelayedExpansion
set "PORT=%~1"
netstat -ano | findstr /R /C:":!PORT! .*LISTENING" >nul
if errorlevel 1 (
    endlocal & exit /b 1
)
endlocal & exit /b 0
