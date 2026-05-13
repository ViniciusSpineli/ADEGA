# Frontend - ADEGA DO SIX

Este frontend foi criado com **React + Vite** e fica separado do backend Django.

## 1) Instalar dependências
No CMD, a partir da raiz do projeto ADEGA:

```bash
cd frontend
npm install
```

## 2) Rodar o frontend

```bash
npm run dev
```

Por padrão, o Vite abrirá o navegador em:

```text
http://localhost:5173
```

## 3) Build de produção

```bash
npm run build
npm run preview
```

## 4) Rotas disponíveis
- `/login` -> Tela de login
- `/dashboard` -> Tela inicial do sistema
- `/` -> redireciona automaticamente para `/login`

## 5) Integração futura com backend Django
O ponto de API já está preparado em:

```text
src/services/api.js
```

Base URL configurada:

```text
http://127.0.0.1:8000/api
```

No login, o local para chamada de autenticação já está comentado em:

```text
src/pages/Login.jsx
```

Exemplo futuro:

```js
await api.post('/login/', { email, senha });
```

## 6) Subir frontend e backend juntos
Terminal 1 (frontend):

```bash
cd frontend
npm run dev
```

Terminal 2 (backend Django):

```bash
python manage.py runserver
```
