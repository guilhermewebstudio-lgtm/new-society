# New Society

Site institucional da New Society — estúdio de sites e cartões Google de avaliações.

## Stack
- Node.js + Express + EJS
- PostgreSQL (Neon)
- Sessions com connect-pg-simple

## Desenvolvimento local
```
npm install
cp .env.example .env   # preencher com os valores reais
npm start
```

## Deploy (Render)
- Build command: `npm install`
- Start command: `npm start`
- Variáveis de ambiente: `DATABASE_URL`, `SESSION_SECRET`, `ADMIN_EMAIL`, `NODE_ENV=production`
