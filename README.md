
# Diário de Transporte de Pacientes

Projeto frontend em Vite/React com backend JS simples no mesmo repositório.

## Rodando localmente

1. Rode `npm install`
2. Rode `npm run dev`

O comando acima sobe:

- frontend Vite em `http://localhost:5173`
- API local em `http://localhost:3001`

O frontend usa `/api/*` e, em desenvolvimento, o Vite faz proxy para a API local.

## Banco Neon

As variáveis locais estão em `.env` e um modelo sem segredos está em `.env.example`.

Rotas disponíveis:

- `GET /api/health`
- `GET /api/travels`
- `POST /api/travels`
- `DELETE /api/travels/:id`

Na Vercel, as rotas em `api/` usam as mesmas variáveis de ambiente do projeto.
