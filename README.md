# 🍷 ADEGA

> Sistema de gestão para adega/distribuidora de bebidas — cadastro de pessoas, produtos, controle de estoque, entrada de mercadorias e pedidos de venda, com **API Django REST** e **frontend React**.

Uma aplicação **full-stack** que separa o backend (Django + Django REST Framework) do frontend (React + Vite), comunicando-se por uma API REST. Ideal para controlar o dia a dia de uma adega: quem compra, o que vende, e quanto tem em estoque.

<p align="center">
  <img alt="Python" src="https://img.shields.io/badge/Python-3.x-3776AB?logo=python&logoColor=white" />
  <img alt="Django" src="https://img.shields.io/badge/Django-092E20?logo=django&logoColor=white" />
  <img alt="DRF" src="https://img.shields.io/badge/Django_REST-A30000?logo=django&logoColor=white" />
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" />
  <img alt="SQLite" src="https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white" />
</p>

---

## 📸 Preview

<!-- As "abas" abaixo usam blocos <details> — clique em cada uma para expandir a imagem.
     Salve os prints na pasta docs/ com os nomes indicados em cada src. -->

<details open>
  <summary><b>🔐 Login</b></summary>
  <br/>
  <img alt="Tela de login do ADEGA" src="docs/Login.png" width="100%" />
</details>

<details>
  <summary><b>📊 Dashboard</b></summary>
  <br/>
  <img alt="Dashboard com indicadores da adega" src="docs/PG_Inicial.png" width="100%" />
</details>

<details>
  <summary><b>👥 Pessoas</b></summary>
  <br/>
  <img alt="Cadastro de clientes, fornecedores e funcionários" src="docs/Pessoas_1.png" width="100%" />
  <img alt="Cadastro de clientes, fornecedores e funcionários" src="docs/Pessoas_2.png" width="100%" />
</details>

<details>
  <summary><b>🍾 Produtos</b></summary>
  <br/>
  <img alt="Cadastro de produtos e itens" src="docs/Produtos.png" width="100%" />
</details>

<details>
  <summary><b>📦 Entrada de Mercadoria</b></summary>
  <br/>
  <img alt="Entrada de mercadoria e atualização de estoque" src="docs/EntradaMercadoria.png" width="100%" />
</details>

---

## ✨ Funcionalidades

- 🔐 **Login** de usuários com controle de tipo/permissão
- 👥 **Cadastro de Pessoas** — clientes, fornecedores, funcionários e empresas (PF/PJ, CPF/CNPJ, endereço completo)
- 🍾 **Produtos e Itens** — descrição, código de barras, categoria, marca, volume, preços de custo/venda
- 📦 **Controle de Estoque** — estoque atual, estoque mínimo e alerta de reposição
- 📥 **Entrada de Mercadoria** — ordens de compra que alimentam o estoque
- 🧾 **Pedidos de Venda** — registro de vendas com itens
- 💳 **Fiado** — marcação de clientes que podem comprar fiado
- 📊 **Dashboard** com visão geral do negócio
- 🔌 **API REST** documentada via Django REST Framework

---

## 🛠️ Tecnologias

| Camada        | Stack                                                            |
| ------------- | ---------------------------------------------------------------- |
| **Backend**   | Python, Django, Django REST Framework, django-cors-headers       |
| **Frontend**  | React 19, Vite, React Router, Axios, Lucide Icons                |
| **Banco**     | SQLite (`db.sqlite3`)                                             |
| **Extras**    | python-dotenv, ngrok (exposição externa opcional), Flet          |

---

## 🏗️ Arquitetura

```
ADEGA/
├── adega_system/       # Configuração do projeto Django (settings, urls, wsgi/asgi)
├── core/               # App principal (models, views, serializers, API)
│   ├── models.py           # Usuario, Pessoa, Item, Produto, Estoque, OrdemCompra, PedidoVenda...
│   ├── serializers.py      # Serializers do DRF
│   ├── views.py            # ViewSets (produtos, pessoas)
│   └── urls.py             # Rotas da API
├── frontend/           # Aplicação React + Vite
│   └── src/
│       ├── pages/          # Login, Dashboard, Pessoas, Produtos, EntradaMercadoria
│       ├── services/       # api.js (Axios)
│       └── routes/         # Rotas do frontend
├── manage.py           # CLI do Django
├── db.sqlite3          # Banco de dados
└── requirements.txt    # Dependências Python
```

O **frontend (porta 5174)** conversa com o **backend Django (porta 7000)** através de um proxy `/api` configurado no `frontend/vite.config.js`.

---

## 🚀 Como rodar

### Pré-requisitos

- [Python 3.x](https://www.python.org/)
- [Node.js 18+](https://nodejs.org/) e npm

### 1️⃣ Backend (Django)

```bash
# Na raiz do projeto ADEGA
python -m venv venv
venv\Scripts\activate           # Windows
# source venv/bin/activate      # Linux/Mac

pip install -r requirements.txt

python manage.py migrate
python manage.py runserver 7000
```

A API ficará disponível em **http://127.0.0.1:7000/api/**

### 2️⃣ Frontend (React)

```bash
cd frontend
npm install
npm run dev
```

O app abrirá em **http://localhost:5174**

> ⚡ **Atalho no Windows:** dê um duplo clique em `start-dev.bat` para subir backend e frontend de uma vez.

---

## 🔌 Endpoints principais da API

| Método            | Rota               | Descrição                    |
| ----------------- | ------------------ | ---------------------------- |
| `GET/POST`        | `/api/produtos/`   | Listar e cadastrar produtos  |
| `GET/PUT/DELETE`  | `/api/produtos/:id/` | Detalhar, editar, excluir  |
| `GET/POST`        | `/api/pessoas/`    | Listar e cadastrar pessoas   |
| `GET/PUT/DELETE`  | `/api/pessoas/:id/`  | Detalhar, editar, excluir  |

> A API é construída com `DefaultRouter` do DRF, então também há a interface navegável do Django REST Framework.

---

## 🗄️ Modelos de dados

`Usuario` · `Pessoa` · `Item` · `Produto` · `Estoque` · `OrdemCompra` · `OrdemCompraItem` · `PedidoVenda` · `PedidoVendaItem`

---

## 🌐 Acesso externo (opcional)

O projeto inclui scripts de **ngrok** para expor a aplicação temporariamente:

- `start-ngrok.bat` — inicia o túnel
- `stop-ngrok.bat` — encerra o túnel

---

<p align="center">
  Feito com 🍷 para simplificar a gestão da adega.
</p>
