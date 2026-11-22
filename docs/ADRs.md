# Registros de Decisao Arquitetural (ADRs)

As decisoes abaixo descrevem a implementacao atual do Oficina Pro.

---

## ADR 01 - Backend em camadas com Models e DAOs

**Status:** Aceita e implementada

### Contexto

O sistema precisa manter rotas HTTP, regras de negocio e persistencia organizadas por recurso. Concentrar consultas Supabase e validacoes nos handlers do Express dificultaria evoluir clientes, veiculos, ordens, financeiro, pacotes e previsao do tempo.

### Decisao

Separar o backend em tres responsabilidades:

1. `Backend/server.js` configura Express, middlewares, autenticacao, rotas e respostas HTTP.
2. `Backend/models/` valida e normaliza entradas, aplica regras de dominio e coordena as operacoes do recurso.
3. `Backend/dao/` encapsula as consultas Supabase; `dao/query.js` centraliza erros de persistencia.

O cliente Supabase e criado uma vez em `server.js` e fornecido aos models por `setSupabase`. O model de OS valida que o veiculo pertence ao cliente informado. O mesmo model coordena a geracao e o uso unico dos links de aprovacao, sem expor o hash secreto do token.

### Consequencias

**Positivas**

- Handlers HTTP nao precisam conhecer os detalhes das consultas Supabase.
- Validacoes e regras ficam agrupadas por recurso e podem ser testadas isoladamente com dubles do DAO/Supabase.
- O vinculo cliente-veiculo e verificado na regra de dominio e protegido tambem por constraint no banco para novos registros.
- Novos recursos podem seguir o mesmo caminho de Model e DAO sem concentrar todo o sistema em um unico arquivo.

**Negativas**

- Os models guardam configuracao em variaveis de modulo; esse padrao de processo unico exige cuidado ao testar multiplas configuracoes no mesmo processo.
- Models e DAOs ainda dependem do formato concreto do SDK Supabase; nao ha interface de repositorio, container de injecao ou unidade de trabalho.
- Regras de fluxos maiores podem crescer nos models; uma camada de aplicacao so deve ser introduzida se a complexidade justificar.

---

## ADR 02 - API REST, OpenAPI e frontend desacoplado

**Status:** Aceita e implementada

### Contexto

O frontend React/TypeScript e o backend Node.js sao aplicacoes independentes. Precisam trocar dados de forma previsivel, permitir evolucao separada e oferecer uma forma clara de explorar as operacoes durante desenvolvimento e demonstracao.

### Decisao

Usar JSON sobre HTTP com recursos REST sob `/api`, documentados em `Backend/swagger/openapi.js` e expostos em `/api-docs`. O frontend usa `Frontend/src/services/api.ts` como modulo cliente/fachada para URL base, token de sessao, serializacao e tratamento de erros. Paginas, componentes reutilizaveis, tipos e utilitarios ficam em modulos distintos.

Usuarios internos autenticam-se pelo Supabase Auth. As rotas de negocio validam o Bearer JWT antes de acessar o banco. O endpoint de health check e publico; os endpoints limitados de consulta e resposta de orcamento tambem sao publicos, mas exigem token criptograficamente aleatorio, armazenado como hash, com validade de sete dias e uso unico.

### Consequencias

**Positivas**

- Frontend e backend podem evoluir separadamente se mantiverem o contrato HTTP/JSON.
- A camada cliente HTTP evita espalhar `fetch`, headers e interpretacao de erros pelas paginas.
- OpenAPI facilita inspecionar payloads, explorar rotas e demonstrar o contrato.
- O token publico permite que um cliente aprove ou recuse o orcamento sem criar conta no sistema interno; o hash nao e enviado nas listagens normais de OS.
- Componentes compartilhados favorecem consistencia visual e reduzem duplicacao entre paginas.

**Negativas**

- O contrato e distribuido entre OpenAPI, validacoes JavaScript, tipos TypeScript e tipos/regras PostgreSQL; mudancas em status e campos precisam ser sincronizadas.
- O backend usa service-role, que ignora RLS; a validacao de JWT na API e obrigatoria e a chave nunca pode ir para o frontend.
- As politicas atuais tratam todos os usuarios autenticados como usuarios da mesma oficina; nao existem papeis nem isolamento entre oficinas.
- Links publicos sao credenciais bearer: quem possuir um link valido pode consultar e decidir o orcamento correspondente ate a expiracao ou consumo.

---

## ADR 03 - Supabase/PostgreSQL para persistencia relacional

**Status:** Aceita e implementada

### Contexto

Clientes, veiculos, ordens, financeiro e pacotes possuem relacionamentos e regras de integridade que devem persistir independentemente da interface. O projeto usa PostgreSQL hospedado no Supabase, acessado pelo backend com o SDK oficial.

### Decisao

Persistir os dados em PostgreSQL via Supabase, com UUIDs, chaves estrangeiras, indices, enum de status de OS, validacoes `CHECK`, triggers de atualizacao de data e regras para calcular automaticamente o valor cobrado da OS. `Backend/schema.sql` cria as tabelas e inclui alteracoes idempotentes para atualizar um banco existente.

As tabelas de negocio habilitam RLS e autorizam usuarios autenticados. O backend usa service-role e valida cada sessao antes de operar. A publicacao Supabase Realtime inclui clientes, veiculos e ordens; o Dashboard tambem atualiza por polling como alternativa.

### Consequencias

**Positivas**

- Chaves estrangeiras e constraints protegem relacionamentos e valores mesmo quando a chamada nao vem da interface.
- O banco garante o calculo de `valor_cobrado` para um lancamento financeiro de OS, evitando divergencia entre cliente e API.
- Indices apoiam filtros usados nas telas; Realtime permite atualizar o Dashboard sem depender somente de recarregamento manual.
- Supabase fornece banco gerenciado e autenticacao sem acoplar consultas SQL diretas aos handlers.
- O relacionamento de uma OS com o cliente do veiculo e protegido na aplicacao e por constraint composta no banco.

**Negativas**

- A aplicacao depende do SDK e da disponibilidade/configuracao do Supabase; nao ha adaptador alternativo de banco.
- O script SQL nao e um sistema completo de migracoes versionadas. A constraint composta e `NOT VALID` para permitir dados legados e requer correcao e validacao posterior.
- RLS concede o mesmo acesso a todos os autenticados; papeis, segregacao por oficina e auditoria detalhada ainda nao estao implementados.
- O financeiro nao representa estoque: registra custos, mao de obra, cobrancas, receitas e despesas, sem controlar quantidade de pecas.
