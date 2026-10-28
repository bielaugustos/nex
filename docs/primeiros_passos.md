configuracão de rotas:

preencha com as rotas do banco e na pasta server/.env:

VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:

NEXO_PUSH_ADMIN_TOKEN=
NEXO_PUSH_ALLOWED_ORIGIN=
NEXO_PUSH_PORT=
NEXO_SUPABASE_URL=
NEXO_SUPABASE_PUBLISHABLE_KEY=
NEXO_SUPABASE_SERVICE_ROLE_KEY=

--
dashboard administrativo de moderação:

abra `/?nexoAdmin=1` e informe o valor de `NEXO_PUSH_ADMIN_TOKEN`.
O token `service_role` permanece somente no servidor e nunca deve ser usado no frontend.

`NEXO_SUPABASE_PUBLISHABLE_KEY` é a chave pública usada pelo gate de autenticação do
servidor; ela pode ter o mesmo valor de `VITE_SUPABASE_PUBLISHABLE_KEY`.

Em desenvolvimento, mantenha dois terminais ativos:

```bash
# terminal 1
npm run dev

# terminal 2
cd server
npm install
npm start
```

O servidor precisa estar ouvindo em `127.0.0.1:8787` para o proxy do Vite funcionar.

--
preencha com os dados da supabase na pasta root/.env:

VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=