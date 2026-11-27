# Oficina Pro

Sistema web para organizar clientes, veiculos, ordens de servico, agenda e financeiro de uma oficina. O frontend React/TypeScript conversa com uma API REST Node.js/Express; os dados ficam em PostgreSQL via Supabase.

## Funcionalidades

- Dashboard com indicadores operacionais e atualizacao por Realtime, com polling de 15 segundos como alternativa.
- CRUD de clientes e veiculos; e-mail do cliente opcional e pesquisa de cliente sem diferenciar caixa ou acentos.
- Ordens de servico com validacao do vinculo cliente-veiculo, catalogo de pacotes demonstrativos, previsao de datas e duracao, Kanban e historico de finalizadas.
- Link temporario para o cliente consultar, aprovar ou recusar um orcamento. O link expira em sete dias e so pode ser usado uma vez.
- Calendario mensal ligado as previsoes das OS, filtros, atualizacao de status/data e previsao meteorologica opcional.
- Ao finalizar uma OS, o banco registra o orçamento como cobrança pendente na data da conclusão. O total sem detalhamento não é contabilizado como mão de obra. OS gratuitas (valor zero) não geram cobrança. Lançamentos já existentes, inclusive pagos, são preservados. A regra vale para novas finalizações após a aplicação do schema no Supabase.
- Financeiro para custos de conserto, mao de obra, valores cobrados e lancamentos avulsos. **O sistema nao controla estoque.**
- Listas paginadas em lotes de ate 20 registros.
- Swagger UI para explorar a API.

## Requisitos

- Node.js 20.19+ ou 22.12+ e npm (exigencia do Vite 8).
- Projeto Supabase com Auth habilitado e banco PostgreSQL.
- Chave OpenWeather para habilitar a previsao do tempo (opcional; sem ela, o endpoint informa que a configuracao esta ausente).

## Configuracao

### 1. Banco Supabase

1. Crie um projeto Supabase e abra o SQL Editor.
2. Execute o conteudo completo de [`Backend/schema.sql`](Backend/schema.sql). O script cria/atualiza as tabelas, indices, triggers, politicas RLS e colunas de migracao. Ele pode ser reaplicado.
3. O script mantem uma constraint `NOT VALID` para o relacionamento OS-veiculo-cliente: novos registros ja sao verificados, mas linhas antigas divergentes podem permanecer. Antes de validar a constraint, procure inconsistencias:

   ```sql
   select os.id, os.cliente_id, os.veiculo_id, v.cliente_id as cliente_do_veiculo
   from ordens_servico os
   join veiculos v on v.id = os.veiculo_id
   where os.cliente_id <> v.cliente_id;
   ```

   Corrija os registros encontrados antes de validar essa constraint no Supabase.
4. No Supabase Auth, crie manualmente os usuarios internos da oficina. Nao ha cadastro publico de usuarios.
5. Os pacotes inseridos pelo schema sao exemplos editaveis, nao uma tabela oficial de precos.

As politicas RLS permitem acesso a todos os usuarios autenticados, pois o projeto considera uma unica oficina. O backend usa a chave service-role, que ignora RLS, e valida o JWT do Supabase em cada rota de negocio. Nao exponha nem coloque essa chave no frontend.

### 2. Backend

Em um terminal:

```powershell
cd Backend
npm install
Copy-Item .env.example .env
```

Edite `Backend/.env`:

```env
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sua-chave-service-role
OPENWEATHER_API_KEY=sua-chave-openweather
OPENWEATHER_CITY=Sao Bento do Sul,SC,BR
CORS_ORIGINS=http://localhost:5173
PORT=3001
```

`SUPABASE_SERVICE_ROLE_KEY` e `OPENWEATHER_API_KEY` sao segredos somente do backend. Se nao configurar a chave de clima, o restante do sistema funciona, mas a previsao da agenda mostrara um erro explicito. Para trocar a porta do Vite, atualize `CORS_ORIGINS` com a origem local usada.

Inicie a API:

```powershell
npm run dev
```

Para executar sem reinicio automatico, use `npm start`.

### 3. Frontend

Em outro terminal:

```powershell
cd Frontend
npm install
Copy-Item .env.example .env.local
```

Edite `Frontend/.env.local` com a URL e a chave **publica anon** do Supabase:

```env
VITE_API_URL=http://localhost:3001/api
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-publica-anon
```

Somente a chave publica anon pode ser usada no frontend. Reinicie o Vite depois de mudar variaveis e inicie:

```powershell
npm run dev
```

O endereco local e normalmente `http://localhost:5173`. A porta que o Vite informar no terminal deve estar permitida em `CORS_ORIGINS`.

## Enderecos locais

| Servico | Endereco | Observacao |
| --- | --- | --- |
| Frontend | `http://localhost:5173` | Use a origem realmente exibida pelo Vite |
| API | `http://localhost:3001` | Porta definida por `PORT` |
| Health check | `http://localhost:3001/api/health` | Confirma que o processo HTTP responde |
| Swagger UI | `http://localhost:3001/api-docs` | Contrato OpenAPI interativo |

O health check nao testa banco, autenticacao ou clima.

## Uso

1. Entre com um usuario interno criado no Supabase Auth.
2. Cadastre o cliente; o e-mail e opcional. Edite ou remova registros pela propria tela quando nao houver relacionamentos que impecam a exclusao.
3. Cadastre o veiculo pesquisando o cliente; selecione marca/modelo ou marque "Outros" para digitar valores fora do catalogo.
4. Abra a OS vinculando cliente e veiculo. Opcionalmente selecione um pacote demonstrativo e ajuste valor, data prevista e horas.
5. Avance a OS pelo Kanban. Em `orcamento_pendente`, gere o link para o cliente; o cliente pode aprovar ou recusar sem login. As respostas alteram o status e invalidam o link.
6. Consulte previsoes no Calendario e ajuste a data/status. A previsao de clima e informativa e depende da chave OpenWeather.
7. Em Financeiro, lance o custo de pecas/conserto e mao de obra da OS. O valor total cobrado e calculado como custo + mao de obra. Tambem e possivel registrar receita ou despesa avulsa. O modulo nao tem inventario.
8. Use os filtros por periodo/status, marque pagamentos e consulte o comparativo de ganhos e gastos.

## API principal

As rotas de negocio usam `/api` e exigem `Authorization: Bearer <access_token>` do Supabase Auth, exceto o health check e os links publicos de aprovacao.

| Metodo | Rota | Uso |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `GET`, `POST` | `/api/clientes` | Listar e criar clientes |
| `GET`, `PUT`, `DELETE` | `/api/clientes/:id` | Consultar, editar e remover cliente |
| `GET`, `POST` | `/api/veiculos` | Listar (opcionalmente por `cliente_id`) e criar veiculo |
| `GET`, `PUT`, `DELETE` | `/api/veiculos/:id` | Consultar, editar e remover veiculo |
| `GET`, `POST` | `/api/ordens-servico` | Listar e criar OS |
| `GET`, `PUT`, `DELETE` | `/api/ordens-servico/:id` | Consultar, editar e remover OS |
| `PATCH` | `/api/ordens-servico/:id/status` | Atualizar status |
| `POST` | `/api/ordens-servico/:id/aprovacao-link` | Gerar token temporario para o cliente |
| `GET`, `POST` | `/api/public/aprovacoes/:token` | Consultar e responder orcamento sem login |
| `GET` | `/api/pacotes-servico` | Listar pacotes ativos |
| `GET` | `/api/weather/forecast` | Consultar previsao OpenWeather |
| `GET`, `POST` | `/api/financeiro` | Listar e criar lancamentos |
| `GET` | `/api/financeiro/resumo` | Consultar resumo por filtros |
| `GET`, `PUT`, `DELETE` | `/api/financeiro/:id` | Consultar, editar e remover lancamento |
| `PATCH` | `/api/financeiro/:id/pagamento` | Atualizar situacao de pagamento |

## Arquitetura e padroes

```text
Frontend: paginas -> componentes -> services/api.ts -> API REST
Backend: Express (server.js) -> models/ (validacao e regras) -> dao/ -> Supabase/PostgreSQL
```

- **DAO:** cada arquivo em `Backend/dao/` encapsula consultas; `dao/query.js` centraliza erros de persistencia.
- **Model de dominio:** `Backend/models/` valida, normaliza e coordena as operacoes do recurso; nao existe camada backend chamada `Service`.
- **Cliente HTTP/fachada:** `Frontend/src/services/api.ts` centraliza URL, token, serializacao e tratamento de erros.
- **Composicao de componentes:** paginas React combinam formularios, tabelas, seletores, badges, calendario e paginacao reutilizaveis.
- **Lookup de status:** `Frontend/src/utils/status.ts` mapeia codigos para rotulos; e uma tabela de consulta, nao Strategy.
- **Modulo compartilhado:** `server.js` cria o cliente Supabase uma vez e injeta nos models. E um padrao de instancia unica no processo, sem ser um Singleton GoF formal.
- **OpenAPI:** `Backend/swagger/openapi.js` documenta o contrato consumido pelo frontend e pela Swagger UI.

Para adicionar um modulo, siga o caminho tabela/relacoes -> DAO -> model/validacao -> rotas Express/OpenAPI -> tipo e funcao HTTP -> pagina/componentes. A separacao ajuda a conter acoplamento, embora status e regras ainda precisem ser sincronizados entre banco, backend, OpenAPI e TypeScript.

As decisoes estao em [`docs/ADRs.md`](docs/ADRs.md) e no PDF unico [`docs/ADRs.pdf`](docs/ADRs.pdf).

## Testes e verificacoes

Backend:

```powershell
cd Backend
npm test
```

Frontend:

```powershell
cd Frontend
npm run lint
npm run build
```

Os testes automatizados de backend usam dubles do Supabase e nao substituem uma verificacao com projeto Supabase real. As migracoes SQL precisam ser aplicadas no proprio projeto antes de iniciar os fluxos persistentes.

## Roteiro de demonstracao (9 minutos, sem slides)

| Tempo | Demonstracao |
| --- | --- |
| 0:00-0:40 | Login, Dashboard e navegacao principal. |
| 0:40-1:30 | Cadastro de cliente sem e-mail; feedback e listagem. |
| 1:30-2:20 | Cadastro de veiculo com pesquisa de cliente e selecao de marca/modelo. |
| 2:20-3:30 | Abertura da OS com pacote, estimativa e previsao. |
| 3:30-4:30 | Mudanca para `orcamento_pendente`; gere e mostre o link publico. |
| 4:30-5:30 | Abra o link em janela anonima, aprove ou recuse e confira o status atualizado. |
| 5:30-6:20 | Kanban, pesquisa de finalizadas e Calendario; mostre uma previsao e a opcao de clima. |
| 6:20-7:50 | Lance valores financeiros, mostre calculo automatico do total, pendencia e acao de pagamento. |
| 7:50-9:00 | Dashboard e `/api-docs`; explique o fluxo rota -> model -> DAO -> banco e frontend -> API. |

Antes da apresentacao, entre com um usuario de teste, confirme `/api/health`, a conexao ao banco e tenha uma OS preparada para contingencia. Verifique a chave de clima com antecedencia ou deixe claro que esse recurso e opcional.

## Limites conhecidos

- A aplicacao foi preparada para a demonstracao de uma oficina e nao implementa papeis/permissoes diferentes entre usuarios internos autenticados.
- Os precos dos pacotes sao demonstrativos e devem ser ajustados para a realidade da oficina.
- A previsao do tempo depende de servico externo e de chave configurada.
- O relacionamento composto OS/veiculo/cliente foi adicionado como `NOT VALID` para nao bloquear a migracao por dados antigos; corrija inconsistencias antes de validar integralmente.
- O schema pode ser executado no Supabase, mas a aplicacao deste arquivo no banco real e uma etapa manual.
- A lista de clientes, veiculos e OS e carregada pela API sem paginacao de servidor; a paginacao atual e no frontend.
