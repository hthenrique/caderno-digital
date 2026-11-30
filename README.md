# Caderno Digital — Maria Revendedora

Aplicação web para organização de pedidos multimarcas de cosméticos, controle de clientes, parcelas e consulta pública de débitos.

## Estrutura do Repositório

- [`caderno-digital-backend/`](./caderno-digital-backend) — API REST em Java 21 + Spring Boot 3.3.5 + PostgreSQL + Flyway + JWT
- [`caderno-digital-frontend/`](./caderno-digital-frontend) — SPA em React 18 + TypeScript + Vite + Tailwind CSS

## Tecnologias Principais

- **Backend**: Java 21, Spring Boot 3.3.5 (Web, Data JPA, Security, Validation), Flyway, PostgreSQL, JJWT 0.12.6
- **Frontend**: React 18, TypeScript, Vite 5, Tailwind CSS, React Router 6, Axios, Lucide React
- **Banco de dados**: PostgreSQL (migrations automáticas via Flyway em [`V1__init.sql`](./caderno-digital-backend/src/main/resources/db/migration/V1__init.sql))

## Pré-requisitos para Rodar Localmente

- Java 21 e Maven 3.9+
- Node.js 18+ e npm
- PostgreSQL 16+ (local ou em container Docker)

## Como Rodar Localmente

### 1. Banco de Dados (PostgreSQL)

Crie o banco `maria_revendedora` no seu PostgreSQL local (usuário/senha padrão `postgres` / `postgres` na porta `5432`):

```sql
CREATE DATABASE maria_revendedora;
```

As tabelas (`admins`, `brand_groups`, `customers`, `brand_orders`, `customer_orders`, `installments`) e os grupos iniciais (`Natura / Avon`, `O Boticário / Eudora / O.U.i`) são criados automaticamente pelo Flyway ao iniciar o backend.

### 2. Backend

Entre na pasta `caderno-digital-backend`, crie o arquivo `.env` a partir do `.env.example` e preencha suas variáveis:

```powershell
cd caderno-digital-backend
Copy-Item .env.example .env
```

Carregue as variáveis do `.env` e inicie a API (exemplo no PowerShell):

```powershell
Get-Content .env | ForEach-Object {
  if ($_ -match '^\s*([^#][^=]+?)=(.*)$') {
    [Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim(), 'Process')
  }
}
mvn spring-boot:run
```

> Caso a porta `8080` esteja ocupada, defina `$env:PORT='8081'` antes de rodar `mvn spring-boot:run`.

### 3. Frontend

Em outro terminal, entre na pasta `caderno-digital-frontend`, instale as dependências e inicie o Vite:

```powershell
cd caderno-digital-frontend
npm install
npm run dev
```

Se o backend estiver rodando em outra porta (ex.: `8081`), defina `VITE_API_URL`:

```powershell
$env:VITE_API_URL='http://localhost:8081/api'
npm run dev
```

Acesse `http://localhost:5173/`.

## Primeiro Acesso e Administrador

O usuário administrador não é criado por variáveis de ambiente:

1. Acesse a rota de configuração inicial: `/admin/setup`
2. Cadastre o e-mail e a senha (mínimo 6 caracteres).
3. Após o cadastro do primeiro administrador, `/admin/setup` passa a bloquear novos cadastros (`409 Conflict`).
4. Por segurança, alterações de senha ou exclusão do usuário administrador devem ser feitas diretamente no banco de dados (tabela `admins`).

## Rotas Principais do Frontend

- `/` — Consulta pública de pedidos/parcelas por cliente
- `/admin/setup` — Criação única do usuário administrador
- `/admin/login` — Login administrativo
- `/admin` — Dashboard financeiro
- `/admin/pedidos` — Gestão de pedidos por marca e parcelas
- `/admin/clientes` — Cadastro de clientes
- `/admin/configuracoes` — Gestão de grupos de marcas

## Testes e Build

**Backend:**
```powershell
cd caderno-digital-backend
mvn test
```

**Frontend:**
```powershell
cd caderno-digital-frontend
npm run build
```

## Deploy

### Backend (Render)
- **Root Directory**: `caderno-digital-backend`
- **Runtime**: `Docker` (utiliza [`Dockerfile`](./caderno-digital-backend/Dockerfile))
- **Health Check Path**: `/api/health`
- **Variáveis de ambiente**:
  - `DB_URL` — URL JDBC do PostgreSQL (ex.: Neon com `?sslmode=require`)
  - `DB_USERNAME` — usuário do banco
  - `DB_PASSWORD` — senha do banco
  - `JWT_SECRET` — chave aleatória com pelo menos 32 bytes
  - `CORS_ALLOWED_ORIGINS` — URL do frontend na Vercel (ex.: `https://seu-projeto.vercel.app`)

### Frontend (Vercel)
- **Framework Preset**: `Vite`
- **Root Directory**: `caderno-digital-frontend`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Variável de ambiente**:
  - `VITE_API_URL` — URL pública da API no Render terminando com `/api`
