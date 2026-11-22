# Oficina Pro - Frontend

Aplicacao React, TypeScript e Vite. O guia completo de banco, backend, autenticacao, instalacao, uso e demonstracao esta no [README principal](../README.md).

## Executar localmente

Requer Node.js 20.19+ ou 22.12+ e npm. Configure a API e o Supabase:

```powershell
Copy-Item .env.example .env.local
```

Edite `Frontend/.env.local` com `VITE_API_URL`, `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. Use apenas a chave publica anon no frontend; nunca coloque a service-role key em variaveis `VITE_*`.

Instale dependencias e inicie:

```powershell
npm install
npm run dev
```

O endereco local normalmente e `http://localhost:5173`. A origem deve estar permitida em `CORS_ORIGINS` no backend.

## Scripts

```powershell
npm run lint
npm run build
npm run preview
```

O build executa a verificacao TypeScript e gera a aplicacao em `dist/`. O preview serve esse build localmente; ele nao substitui a configuracao de implantacao.

## Organizacao

- `src/pages/`: Dashboard, Clientes, Veiculos, Ordens de Servico, Calendario, Financeiro e aprovacao publica de orcamento.
- `src/components/`: campos, listagem, navegacao, layout, selecao pesquisavel, paginacao e apresentacao de status reutilizaveis.
- `src/services/api.ts`: funcoes HTTP, token de sessao e tratamento uniforme das respostas da API.
- `src/auth/`: contexto, provider e hook da sessao Supabase Auth.
- `src/types.ts` e `src/utils/status.ts`: tipos do frontend e rotulos legiveis dos status.
- `src/data/veiculosBrasil.ts`: catalogo de marcas e modelos usado pelo cadastro de veiculos.
- `src/App.tsx`: rotas protegidas e rota publica para aprovacao de orcamento.

As previsoes do calendario sao persistidas na OS; os lancamentos do Financeiro nao representam controle de estoque. As listas longas apresentam ate 20 registros por pagina no navegador.
