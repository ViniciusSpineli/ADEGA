# NGROK no ADEGA

## 1) Instalar ngrok local (sem admin)
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\ngrok\install-ngrok-local.ps1
```

## 2) Configurar authtoken (uma vez só)
1. Pegue seu token em: https://dashboard.ngrok.com/get-started/your-authtoken
2. Rode:
```powershell
.\tools\ngrok\ngrok.exe config add-authtoken SEU_TOKEN_AQUI
```

## 3) Subir backend e frontend
```bat
start-dev.bat
```

## 4) Subir túneis
```bat
start-ngrok.bat
```
Por padrão ele detecta automaticamente frontend em `5173` ou `5174`.

Se quiser forçar portas:
```bat
start-ngrok.bat -FrontendPort 5174 -BackendPort 8000
```

## Fluxo rápido (projeto + túnel)
```bat
start-demo.bat
```
Esse comando sobe `start-dev.bat` e depois `start-ngrok.bat`.

## 5) Parar túneis
```bat
stop-ngrok.bat
```

## Observações
- O script cria dois túneis:
  - frontend (detecção automática 5173/5174)
  - backend (porta 8000)
- O script também atualiza `frontend/.env.local` com `VITE_API_BASE_URL` apontando para a URL pública do backend.
- Se o frontend já estiver aberto, reinicie `npm run dev` para aplicar o novo `.env.local`.
