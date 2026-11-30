# GDT Insights

App React + Vite com servidor Express (`server.ts`), Firebase (login e Firestore) e Gemini (IA).

## Rodar localmente

1. `npm install`
2. Crie `.env.local` com `GEMINI_API_KEY=sua_chave`
3. `npm run dev` → http://localhost:3000

## Segurança da chave do Gemini

A `GEMINI_API_KEY` fica **somente no servidor**. O navegador chama `POST /api/gemini/generate`
enviando o token de login do Firebase; o servidor valida o token e só então chama o Gemini.

## Colocar no ar

Em qualquer opção, configure a variável de ambiente `GEMINI_API_KEY` no serviço e adicione o
domínio final em **Firebase Console → Authentication → Settings → Authorized domains**.

### Opção A — Render (mais simples)
1. Em https://render.com → **New → Blueprint** → escolha este repositório (usa o `render.yaml`).
2. Informe o valor de `GEMINI_API_KEY` quando pedir.

### Opção B — Google Cloud Run
```bash
gcloud run deploy gdt-insights --source . --region southamerica-east1 --allow-unauthenticated --set-env-vars GEMINI_API_KEY=sua_chave
```
(usa o `Dockerfile`)

### Comandos
- `npm run build` — gera `dist/`
- `npm start` — servidor de produção (porta `PORT`, padrão 3000)
