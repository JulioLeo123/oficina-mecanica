const swaggerDefinition = {
  openapi: '3.0.3',
  info: {
    title: 'Oficina Pro',
    version: '1.0.0',
    description: `## Teste um atendimento completo

Abra a operação indicada, escolha o exemplo em **Examples**, ajuste os campos e clique em **Execute**. Confira o código em **Server response** e copie os identificadores em **Response body**.

1. **Verifique a conexão.** Execute **GET /api/health**. A resposta esperada é **200** com \`{"status":"ok"}\`.
2. **Autorize sua sessão.** Entre no sistema com um usuário de teste. Na aba **Rede / Network** do navegador, abra a requisição **GET /api/clientes** ao visitar Clientes. Copie apenas o token do cabeçalho **Authorization**, após a palavra **Bearer**. No Swagger, clique em **Authorize**, cole o token e confirme. As operações usam o banco deste servidor.
3. **Cadastre o cliente e o veículo.** Em **POST /api/clientes**, execute o exemplo “Cliente com todos os campos”. Copie o **id** da resposta **201** para **cliente_id** em **POST /api/veiculos**. Execute e guarde também o **id** do veículo.
4. **Abra a OS.** Em **POST /api/ordens-servico**, selecione “Orçamento para aprovação · R$ 250”. Substitua **cliente_id** e **veiculo_id** pelos dois IDs obtidos. Guarde o **id** da OS retornado com **201**.
5. **Teste a aprovação.** Use o ID da OS em **POST /api/ordens-servico/{id}/aprovacao-link**. Copie o **token** retornado para **GET /api/public/aprovacoes/{token}**. Depois execute **POST** no mesmo caminho com \`{"decisao":"aprovada"}\`. A decisão consome o link.
6. **Confira o financeiro.** Em **PATCH /api/ordens-servico/{id}/status**, escolha “Finalizar serviço”. Em **GET /api/financeiro**, filtre por **tipo** igual a **ordem_servico** e procure o **ordem_servico_id** do teste. Com o schema atualizado, o valor cobrado será **250** e o pagamento estará **pendente**. Use o **id do lançamento** em **PATCH /api/financeiro/{id}/pagamento** para marcá-lo como pago.

Para repetir em um banco de testes limpo, exclua apenas os registros do seu teste, nesta ordem: lançamento, OS, veículo e cliente. [Abrir contrato OpenAPI em JSON](./openapi.json).`,
    license: {
      name: 'MIT',
      url: 'https://opensource.org/licenses/MIT',
    },
  },
  servers: [
    {
      url: '/',
      description: 'Servidor desta documentação',
    },
  ],
  security: [{ BearerAuth: [] }],
  tags: [
    {
      name: 'Health',
      description: 'Verificação de saúde e disponibilidade da API',
    },
    {
      name: 'Clientes',
      description: 'Gerenciamento completo de clientes da oficina',
    },
    {
      name: 'Veículos',
      description: 'Gerenciamento de veículos vinculados aos clientes',
    },
    {
      name: 'Ordens de Serviço',
      description: 'Controle de ordens de serviço com fluxo de status',
    },
    {
      name: 'Financeiro',
      description: 'Lançamentos, pagamentos e resumo financeiro da oficina',
    },
    {
      name: 'Pacotes de Serviço',
      description: 'Catálogo de pacotes com valores e tempos estimados',
    },
    {
      name: 'Clima',
      description: 'Previsão meteorológica da oficina',
    },
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Cole apenas o access_token da sessão do usuário autenticado no Supabase.',
      },
    },
    schemas: {
      PacoteServico: {
        type: 'object',
        required: ['id', 'codigo', 'nome', 'descricao', 'valor_estimado', 'tempo_estimado_horas'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          codigo: { type: 'string' },
          nome: { type: 'string' },
          descricao: { type: 'string' },
          valor_estimado: { type: 'number', minimum: 0 },
          tempo_estimado_horas: { type: 'number', exclusiveMinimum: true, minimum: 0 },
          demonstrativo: { type: 'boolean' },
        },
      },
      WeatherForecast: {
        type: 'object',
        required: ['location', 'country', 'forecast'],
        properties: {
          location: { type: 'string' },
          country: { type: 'string' },
          timezone_offset_seconds: { type: 'integer' },
          forecast: {
            type: 'array',
            items: {
              type: 'object',
              required: ['at', 'temperature_c', 'description', 'precipitation_probability'],
              properties: {
                at: { type: 'string', format: 'date-time' },
                local_at: { type: 'string' },
                temperature_c: { type: 'number' },
                description: { type: 'string' },
                icon: { type: 'string' },
                precipitation_probability: { type: 'integer', minimum: 0, maximum: 100 },
              },
            },
          },
        },
      },
      CustomerApproval: {
        type: 'object',
        required: ['id', 'status', 'valor_estimado', 'aprovacao_expira_em'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          status: { type: 'string', enum: ['orcamento_pendente'] },
          descricao: { type: 'string', nullable: true },
          pacote_nome: { type: 'string', nullable: true },
          valor_estimado: { type: 'number', minimum: 0 },
          tempo_estimado_horas: { type: 'number', nullable: true },
          aprovacao_expira_em: { type: 'string', format: 'date-time' },
          clientes: { type: 'object', properties: { nome: { type: 'string' } } },
          veiculos: {
            type: 'object',
            properties: {
              placa: { type: 'string' },
              marca: { type: 'string' },
              modelo: { type: 'string' },
            },
          },
        },
      },
      ClienteInput: {
        type: 'object',
        required: ['nome', 'telefone'],
        properties: {
          nome: {
            type: 'string',
            description: 'Nome completo do cliente',
            example: 'João da Silva',
            minLength: 1,
          },
          telefone: {
            type: 'string',
            description: 'Telefone de contato do cliente',
            example: '(11) 99999-1234',
            minLength: 1,
          },
          email: {
            type: 'string',
            format: 'email',
            nullable: true,
            description: 'E-mail do cliente (opcional)',
            example: 'joao.silva@email.com',
          },
        },
        example: {
          nome: 'João da Silva',
          telefone: '(11) 99999-1234',
          email: 'joao.silva@email.com',
        },
      },

      VeiculoInput: {
        type: 'object',
        required: ['cliente_id', 'placa', 'marca', 'modelo'],
        properties: {
          cliente_id: {
            type: 'string',
            format: 'uuid',
            description: 'UUID do cliente proprietário do veículo',
            example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          },
          placa: {
            type: 'string',
            description: 'Placa do veículo (formato brasileiro)',
            example: 'ABC-1234',
            minLength: 1,
          },
          marca: {
            type: 'string',
            description: 'Fabricante/marca do veículo',
            example: 'Volkswagen',
            minLength: 1,
          },
          modelo: {
            type: 'string',
            description: 'Modelo do veículo',
            example: 'Gol 1.0',
            minLength: 1,
          },
          ano: {
            type: 'integer',
            nullable: true,
            description: 'Ano de fabricação (entre 1886 e ano atual+1)',
            example: 2020,
            minimum: 1886,
          },
        },
        example: {
          cliente_id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          placa: 'ABC-1234',
          marca: 'Volkswagen',
          modelo: 'Gol 1.0',
          ano: 2020,
        },
      },

      OrdemServicoInput: {
        type: 'object',
        required: ['cliente_id', 'veiculo_id'],
        properties: {
          cliente_id: {
            type: 'string',
            format: 'uuid',
            description: 'UUID do cliente responsável pela ordem',
            example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          },
          veiculo_id: {
            type: 'string',
            format: 'uuid',
            description: 'UUID do veículo objeto da ordem de serviço',
            example: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
          },
          descricao: {
            type: 'string',
            nullable: true,
            description: 'Descrição do serviço solicitado (opcional)',
            example: 'Troca de óleo e filtro de ar',
          },
          pacote_servico_id: {
            type: 'string',
            format: 'uuid',
            nullable: true,
            description: 'Pacote de servico selecionado (opcional)',
          },
          valor_estimado: {
            type: 'number',
            minimum: 0,
            nullable: true,
            description: 'Estimativa editavel; por padrao usa o preco do pacote selecionado',
          },
          data_prevista_inicio: {
            type: 'string',
            format: 'date',
            nullable: true,
            description: 'Data prevista de início ou agendamento',
            example: '2026-11-24',
          },
          data_prevista_entrega: {
            type: 'string',
            format: 'date',
            nullable: true,
            description: 'Data prevista para entrega',
            example: '2026-11-26',
          },
          tempo_estimado_horas: {
            type: 'number',
            format: 'float',
            nullable: true,
            minimum: 0.01,
            description: 'Tempo estimado de serviço em horas',
            example: 4.5,
          },
          status: {
            type: 'string',
            description: 'Status inicial da ordem (padrão: aberta)',
            enum: ['aberta', 'diagnostico', 'orcamento_pendente', 'aprovada', 'nao_aprovada', 'em_execucao', 'finalizada'],
            default: 'aberta',
            example: 'aberta',
          },
        },
        example: {
          cliente_id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          veiculo_id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
          descricao: 'Troca de óleo e filtro de ar. Verificar freios.',
          status: 'aberta',
        },
      },

      OrdemServicoUpdateInput: {
        type: 'object',
        required: ['cliente_id', 'veiculo_id', 'status'],
        properties: {
          cliente_id: {
            type: 'string',
            format: 'uuid',
            description: 'UUID do cliente responsável',
            example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          },
          veiculo_id: {
            type: 'string',
            format: 'uuid',
            description: 'UUID do veículo',
            example: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
          },
          descricao: {
            type: 'string',
            nullable: true,
            description: 'Descrição do serviço',
            example: 'Troca de óleo, filtro de ar e alinhamento.',
          },
          pacote_servico_id: { type: 'string', format: 'uuid', nullable: true },
          pacote_nome: { type: 'string', nullable: true },
          valor_estimado: { type: 'number', minimum: 0, nullable: true },
          data_prevista_inicio: {
            type: 'string',
            format: 'date',
            nullable: true,
            example: '2026-11-24',
          },
          data_prevista_entrega: {
            type: 'string',
            format: 'date',
            nullable: true,
            example: '2026-11-26',
          },
          tempo_estimado_horas: {
            type: 'number',
            format: 'float',
            nullable: true,
            minimum: 0.01,
            example: 4.5,
          },
          status: {
            type: 'string',
            description: 'Status atual da ordem (obrigatório no PUT)',
            enum: ['aberta', 'diagnostico', 'orcamento_pendente', 'aprovada', 'nao_aprovada', 'em_execucao', 'finalizada'],
            example: 'em_execucao',
          },
        },
        example: {
          cliente_id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          veiculo_id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
          descricao: 'Troca de óleo, filtro de ar e alinhamento.',
          status: 'em_execucao',
        },
      },

      StatusInput: {
        type: 'object',
        required: ['status'],
        properties: {
          valor_estimado: {
            type: 'number',
            minimum: 0,
            description: 'Valor em reais, opcional na finalização. Se omitido, usa o orçamento da OS.',
          },
          status: {
            type: 'string',
            description: 'Novo status para a ordem de serviço',
            enum: ['aberta', 'diagnostico', 'orcamento_pendente', 'aprovada', 'nao_aprovada', 'em_execucao', 'finalizada'],
            example: 'aprovada',
          },
        },
        example: {
          status: 'aprovada',
        },
      },

      Cliente: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            format: 'uuid',
            description: 'Identificador único do cliente (UUID gerado automaticamente)',
            example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          },
          nome: {
            type: 'string',
            description: 'Nome completo do cliente',
            example: 'João da Silva',
          },
          telefone: {
            type: 'string',
            description: 'Telefone de contato',
            example: '(11) 99999-1234',
          },
          email: {
            type: 'string',
            nullable: true,
            description: 'E-mail do cliente',
            example: 'joao.silva@email.com',
          },
          criado_em: {
            type: 'string',
            format: 'date-time',
            description: 'Data e hora de criação do registro (UTC)',
            example: '2024-11-08T10:30:00.000Z',
          },
        },
        example: {
          id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          nome: 'João da Silva',
          telefone: '(11) 99999-1234',
          email: 'joao.silva@email.com',
          criado_em: '2024-11-08T10:30:00.000Z',
        },
      },

      Veiculo: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            format: 'uuid',
            description: 'Identificador único do veículo',
            example: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
          },
          cliente_id: {
            type: 'string',
            format: 'uuid',
            description: 'UUID do cliente proprietário',
            example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          },
          placa: {
            type: 'string',
            description: 'Placa do veículo',
            example: 'ABC-1234',
          },
          marca: {
            type: 'string',
            description: 'Fabricante/marca',
            example: 'Volkswagen',
          },
          modelo: {
            type: 'string',
            description: 'Modelo do veículo',
            example: 'Gol 1.0',
          },
          ano: {
            type: 'integer',
            nullable: true,
            description: 'Ano de fabricação',
            example: 2020,
          },
          criado_em: {
            type: 'string',
            format: 'date-time',
            description: 'Data e hora de criação do registro (UTC)',
            example: '2024-11-08T10:30:00.000Z',
          },
        },
        example: {
          id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
          cliente_id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          placa: 'ABC-1234',
          marca: 'Volkswagen',
          modelo: 'Gol 1.0',
          ano: 2020,
          criado_em: '2024-11-08T10:30:00.000Z',
        },
      },

      OrdemServico: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            format: 'uuid',
            description: 'Identificador único da ordem de serviço',
            example: 'c3d4e5f6-a7b8-9012-cdef-123456789012',
          },
          cliente_id: {
            type: 'string',
            format: 'uuid',
            description: 'UUID do cliente responsável',
            example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          },
          veiculo_id: {
            type: 'string',
            format: 'uuid',
            description: 'UUID do veículo',
            example: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
          },
          status: {
            type: 'string',
            description: 'Status atual da ordem',
            enum: ['aberta', 'diagnostico', 'orcamento_pendente', 'aprovada', 'nao_aprovada', 'em_execucao', 'finalizada'],
            example: 'em_execucao',
          },
          descricao: {
            type: 'string',
            nullable: true,
            description: 'Descrição do serviço',
            example: 'Troca de óleo e filtro de ar',
          },
          pacote_servico_id: { type: 'string', format: 'uuid', nullable: true },
          pacote_nome: { type: 'string', nullable: true },
          valor_estimado: { type: 'number', minimum: 0, nullable: true },
          data_prevista_inicio: {
            type: 'string',
            format: 'date',
            nullable: true,
            example: '2026-11-24',
          },
          data_prevista_entrega: {
            type: 'string',
            format: 'date',
            nullable: true,
            example: '2026-11-26',
          },
          tempo_estimado_horas: {
            type: 'number',
            format: 'float',
            nullable: true,
            minimum: 0.01,
            example: 4.5,
          },
          criado_em: {
            type: 'string',
            format: 'date-time',
            description: 'Data e hora de criação',
            example: '2024-11-08T10:30:00.000Z',
          },
          atualizado_em: {
            type: 'string',
            format: 'date-time',
            description: 'Data e hora da última atualização (atualizado automaticamente)',
            example: '2024-11-08T14:00:00.000Z',
          },
          clientes: {
            description: 'Dados resumidos do cliente (JOIN automático)',
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' },
              nome: { type: 'string', example: 'João da Silva' },
              telefone: { type: 'string', example: '(11) 99999-1234' },
            },
          },
          veiculos: {
            description: 'Dados resumidos do veículo (JOIN automático)',
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid', example: 'b2c3d4e5-f6a7-8901-bcde-f12345678901' },
              placa: { type: 'string', example: 'ABC-1234' },
              marca: { type: 'string', example: 'Volkswagen' },
              modelo: { type: 'string', example: 'Gol 1.0' },
            },
          },
        },
        example: {
          id: 'c3d4e5f6-a7b8-9012-cdef-123456789012',
          cliente_id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          veiculo_id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
          status: 'em_execucao',
          descricao: 'Troca de óleo e filtro de ar. Verificar freios.',
          data_prevista_inicio: '2026-11-24',
          data_prevista_entrega: '2026-11-26',
          tempo_estimado_horas: 4.5,
          criado_em: '2024-11-08T10:30:00.000Z',
          atualizado_em: '2024-11-08T14:00:00.000Z',
          clientes: {
            id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
            nome: 'João da Silva',
            telefone: '(11) 99999-1234',
          },
          veiculos: {
            id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
            placa: 'ABC-1234',
            marca: 'Volkswagen',
            modelo: 'Gol 1.0',
          },
        },
      },

      Erro400: {
        type: 'object',
        properties: {
          erro: {
            type: 'string',
            description: 'Descrição do erro de validação',
            example: 'nome é obrigatório.',
          },
        },
        example: { erro: 'nome é obrigatório.' },
      },

      Erro404: {
        type: 'object',
        properties: {
          erro: {
            type: 'string',
            description: 'Recurso solicitado não encontrado',
            example: 'Cliente não encontrado.',
          },
        },
        example: { erro: 'Cliente não encontrado.' },
      },

      Erro409: {
        type: 'object',
        properties: {
          erro: {
            type: 'string',
            description: 'Conflito — violação de restrição de unicidade',
            example: 'duplicate key value violates unique constraint',
          },
        },
        example: { erro: 'duplicate key value violates unique constraint' },
      },

      Erro500: {
        type: 'object',
        properties: {
          erro: {
            type: 'string',
            description: 'Mensagem de erro interno do servidor',
            example: 'Erro inesperado',
          },
        },
        example: { erro: 'Erro inesperado' },
      },

      HealthResponse: {
        type: 'object',
        properties: {
          status: {
            type: 'string',
            description: 'Estado da API',
            example: 'ok',
          },
        },
        example: { status: 'ok' },
      },

      FinanceiroInput: {
        type: 'object',
        required: ['tipo'],
        properties: {
          ordem_servico_id: {
            type: 'string',
            format: 'uuid',
            nullable: true,
            description: 'OS vinculada; obrigatória quando tipo=ordem_servico',
          },
          tipo: {
            type: 'string',
            enum: ['ordem_servico', 'receita', 'despesa'],
          },
          descricao: { type: 'string', nullable: true, description: 'Descrição opcional do lançamento' },
          custo_pecas: { type: 'number', minimum: 0, default: 0 },
          valor_mao_obra: { type: 'number', minimum: 0, default: 0 },
          valor_cobrado: {
            type: 'number',
            minimum: 0,
            readOnly: true,
            description: 'Total calculado da OS, incluindo o valor sem detalhamento nas finalizações automáticas',
          },
          valor_avulso: {
            type: 'number',
            minimum: 0,
            default: 0,
            description: 'Valor de receita ou despesa avulsa; obrigatório e maior que zero nesses tipos',
          },
          status_pagamento: {
            type: 'string',
            enum: ['pendente', 'pago'],
            default: 'pendente',
          },
          data: { type: 'string', format: 'date', description: 'Padrão: data atual' },
        },
      },
      Financeiro: {
        allOf: [
          { $ref: '#/components/schemas/FinanceiroInput' },
          {
            type: 'object',
            required: ['id', 'status_pagamento', 'data'],
            properties: {
              valor_sem_detalhamento: { type: 'number', minimum: 0, readOnly: true, description: 'Total do orçamento lançado automaticamente sem divisão de peças e mão de obra' },
              id: { type: 'string', format: 'uuid' },
              criado_em: { type: 'string', format: 'date-time' },
              atualizado_em: { type: 'string', format: 'date-time' },
            },
          },
        ],
      },
      FinanceiroResumo: {
        type: 'object',
        properties: {
          total_ganhos: { type: 'number' },
          total_gastos: { type: 'number' },
          total_mao_obra: { type: 'number' },
          lucro_liquido: { type: 'number' },
          pendente_receber: { type: 'number' },
        },
      },
      PagamentoInput: {
        type: 'object',
        required: ['status_pagamento'],
        properties: {
          status_pagamento: { type: 'string', enum: ['pendente', 'pago'] },
        },
      },
    },

    parameters: {
      UuidId: {
        name: 'id',
        in: 'path',
        required: true,
        schema: {
          type: 'string',
          format: 'uuid',
        },
        description: 'Identificador único do recurso no formato UUID',
        example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
      },
    },

    responses: {
      Unauthorized: {
        description: 'Sessão ausente, inválida ou expirada. Renove o token em Authorize.',
        content: { 'application/json': { schema: { type: 'object', properties: { erro: { type: 'string' } } } } },
      },
      BadRequest: {
        description: '**400 Bad Request** — Dados inválidos ou ausentes',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Erro400' },
          },
        },
      },
      NotFound: {
        description: '**404 Not Found** — Recurso não encontrado',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Erro404' },
          },
        },
      },
      Conflict: {
        description: '**409 Conflict** — Violação de unicidade no banco de dados',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Erro409' },
          },
        },
      },
      InternalError: {
        description: '**500 Internal Server Error** — Erro inesperado no servidor',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Erro500' },
          },
        },
      },
    },
  },

  paths: {
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'Verificação de saúde da API',
        description: 'Endpoint simples para verificar se a API está online e respondendo. Útil para monitoramento e healthchecks de infraestrutura.',
        operationId: 'getHealth',
        security: [],
        responses: {
          200: {
            description: '**200 OK** — API funcionando normalmente',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/HealthResponse' },
              },
            },
          },
        },
      },
    },
    '/api/pacotes-servico': {
      get: {
        tags: ['Pacotes de Serviço'],
        summary: 'Listar pacotes ativos de serviço',
        operationId: 'listarPacotes',
        responses: {
          200: {
            description: 'Pacotes ativos, incluindo os valores demonstrativos configurados',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/PacoteServico' } },
              },
            },
          },
        },
      },
    },
    '/api/weather/forecast': {
      get: {
        tags: ['Clima'],
        summary: 'Consultar previsão do tempo para a oficina',
        operationId: 'consultarPrevisao',
        responses: {
          200: {
            description: 'Previsão de cinco dias fornecida pelo OpenWeather',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/WeatherForecast' } } },
          },
          502: { description: 'Falha ao consultar o OpenWeather' },
          503: { description: 'OPENWEATHER_API_KEY não configurada' },
        },
      },
    },
    '/api/public/aprovacoes/{token}': {
      get: {
        tags: ['Ordens de Serviço'],
        summary: 'Consultar orçamento por link temporário',
        operationId: 'consultarAprovacao',
        security: [],
        parameters: [{ name: 'token', in: 'path', required: true, description: 'Token retornado ao gerar o link da OS. Válido por sete dias e até a decisão.', schema: { type: 'string', minLength: 43, maxLength: 43 } }],
        responses: {
          200: {
            description: 'Resumo do orçamento para o cliente',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/CustomerApproval' } } },
          },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      post: {
        tags: ['Ordens de Serviço'],
        summary: 'Registrar aprovação ou recusa do orçamento',
        operationId: 'responderAprovacao',
        security: [],
        parameters: [{ name: 'token', in: 'path', required: true, description: 'Token retornado ao gerar o link da OS. Válido por sete dias e até a decisão.', schema: { type: 'string', minLength: 43, maxLength: 43 } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['decisao'],
                properties: {
                  decisao: { type: 'string', enum: ['aprovada', 'nao_aprovada'] },
                  comentario: { type: 'string', nullable: true },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Decisão registrada',
            content: { 'application/json': { schema: { type: 'object', properties: {
              id: { type: 'string', format: 'uuid' },
              status: { type: 'string', enum: ['aprovada', 'nao_aprovada'] },
              aprovacao_decidida_em: { type: 'string', format: 'date-time' },
            } } } },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/clientes': {
      get: {
        tags: ['Clientes'],
        summary: 'Listar todos os clientes',
        description: 'Retorna uma lista com **todos os clientes** cadastrados, ordenados por data de criação (mais recentes primeiro).',
        operationId: 'listarClientes',
        responses: {
          200: {
            description: '**200 OK** — Lista de clientes retornada com sucesso',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Cliente' },
                },
                examples: {
                  comClientes: {
                    summary: 'Lista com clientes cadastrados',
                    value: [
                      {
                        id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
                        nome: 'João da Silva',
                        telefone: '(11) 99999-1234',
                        email: 'joao.silva@email.com',
                        criado_em: '2024-11-08T10:30:00.000Z',
                      },
                      {
                        id: 'd4e5f6a7-b8c9-0123-def0-123456789abc',
                        nome: 'Maria Oliveira',
                        telefone: '(21) 98888-5678',
                        email: null,
                        criado_em: '2024-11-07T08:15:00.000Z',
                      },
                    ],
                  },
                  listaVazia: {
                    summary: 'Nenhum cliente cadastrado',
                    value: [],
                  },
                },
              },
            },
          },
          500: { $ref: '#/components/responses/InternalError' },
        },
      },

      post: {
        tags: ['Clientes'],
        summary: 'Criar novo cliente',
        description: `Cria um **novo cliente** no sistema.

**Campos obrigatórios:** \`nome\`, \`telefone\`

**Campo opcional:** \`email\` — Se não informado, será armazenado como \`null\`.`,
        operationId: 'criarCliente',
        requestBody: {
          required: true,
          description: 'Dados do cliente a ser criado',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ClienteInput' },
              examples: {
                completo: {
                  summary: 'Cliente com todos os campos',
                  value: {
                    nome: 'João da Silva',
                    telefone: '(11) 99999-1234',
                    email: 'joao.silva@email.com',
                  },
                },
                semEmail: {
                  summary: 'Cliente sem e-mail (mínimo obrigatório)',
                  value: {
                    nome: 'Maria Oliveira',
                    telefone: '(21) 98888-5678',
                  },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: '**201 Created** — Cliente criado com sucesso',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Cliente' },
                example: {
                  id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
                  nome: 'João da Silva',
                  telefone: '(11) 99999-1234',
                  email: 'joao.silva@email.com',
                  criado_em: '2024-11-08T10:30:00.000Z',
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          500: { $ref: '#/components/responses/InternalError' },
        },
      },
    },

    '/api/clientes/{id}': {
      get: {
        tags: ['Clientes'],
        summary: 'Buscar cliente por ID',
        description: 'Retorna os dados de um **cliente específico** pelo seu UUID.',
        operationId: 'buscarClientePorId',
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          200: {
            description: '**200 OK** — Cliente encontrado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Cliente' },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
          500: { $ref: '#/components/responses/InternalError' },
        },
      },

      put: {
        tags: ['Clientes'],
        summary: 'Atualizar cliente',
        description: `Atualiza **todos os dados** de um cliente existente (substituição completa).

> ⚠️ **Atenção:** Esta operação é uma **substituição completa** (PUT). Todos os campos serão sobrescritos com os valores enviados.`,
        operationId: 'atualizarCliente',
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        requestBody: {
          required: true,
          description: 'Dados atualizados do cliente',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ClienteInput' },
              example: {
                nome: 'João da Silva Atualizado',
                telefone: '(11) 97777-9999',
                email: 'joao.novo@email.com',
              },
            },
          },
        },
        responses: {
          200: {
            description: '**200 OK** — Cliente atualizado com sucesso',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Cliente' },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
          500: { $ref: '#/components/responses/InternalError' },
        },
      },

      delete: {
        tags: ['Clientes'],
        summary: 'Remover cliente',
        description: `Remove um cliente do sistema pelo seu UUID.

> ⚠️ **Atenção:** A exclusão é **permanente**. Os veículos associados são excluídos pela regra \`ON DELETE CASCADE\`; porém, se algum deles estiver referenciado por uma ordem de serviço, a chave estrangeira da OS impede a exclusão e a API responde com erro \`400\`.`,
        operationId: 'removerCliente',
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          200: {
            description: '**200 OK** — Cliente removido com sucesso (retorna o registro excluído)',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Cliente' },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
          500: { $ref: '#/components/responses/InternalError' },
        },
      },
    },

    '/api/veiculos': {
      get: {
        tags: ['Veículos'],
        summary: 'Listar veículos',
        description: `Retorna uma lista de veículos cadastrados, ordenados por data de criação (mais recentes primeiro).

**Filtro opcional:** Use o parâmetro \`cliente_id\` para listar apenas os veículos de um cliente específico.`,
        operationId: 'listarVeiculos',
        parameters: [
          {
            name: 'cliente_id',
            in: 'query',
            required: false,
            schema: {
              type: 'string',
              format: 'uuid',
            },
            description: 'Filtra os veículos pelo UUID do cliente proprietário',
            example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          },
        ],
        responses: {
          200: {
            description: '**200 OK** — Lista de veículos retornada com sucesso',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Veiculo' },
                },
                examples: {
                  todosVeiculos: {
                    summary: 'Todos os veículos',
                    value: [
                      {
                        id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
                        cliente_id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
                        placa: 'ABC-1234',
                        marca: 'Volkswagen',
                        modelo: 'Gol 1.0',
                        ano: 2020,
                        criado_em: '2024-11-08T10:30:00.000Z',
                      },
                    ],
                  },
                  listaVazia: {
                    summary: 'Nenhum veículo encontrado',
                    value: [],
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          500: { $ref: '#/components/responses/InternalError' },
        },
      },

      post: {
        tags: ['Veículos'],
        summary: 'Cadastrar novo veículo',
        description: `Cadastra um **novo veículo** vinculado a um cliente existente.

**Campos obrigatórios:** \`cliente_id\`, \`placa\`, \`marca\`, \`modelo\`

**Campo opcional:** \`ano\` — Deve ser um inteiro entre 1886 e o ano atual + 1.`,
        operationId: 'criarVeiculo',
        requestBody: {
          required: true,
          description: 'Dados do veículo a ser cadastrado',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/VeiculoInput' },
              examples: {
                completo: {
                  summary: 'Veículo com todos os campos',
                  value: {
                    cliente_id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
                    placa: 'ABC-1234',
                    marca: 'Volkswagen',
                    modelo: 'Gol 1.0',
                    ano: 2020,
                  },
                },
                semAno: {
                  summary: 'Veículo sem ano de fabricação',
                  value: {
                    cliente_id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
                    placa: 'XYZ-9876',
                    marca: 'Fiat',
                    modelo: 'Uno',
                  },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: '**201 Created** — Veículo cadastrado com sucesso',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Veiculo' },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          409: { $ref: '#/components/responses/Conflict' },
          500: { $ref: '#/components/responses/InternalError' },
        },
      },
    },

    '/api/veiculos/{id}': {
      get: {
        tags: ['Veículos'],
        summary: 'Buscar veículo por ID',
        description: 'Retorna os dados de um **veículo específico** pelo seu UUID.',
        operationId: 'buscarVeiculoPorId',
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          200: {
            description: '**200 OK** — Veículo encontrado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Veiculo' },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
          500: { $ref: '#/components/responses/InternalError' },
        },
      },

      put: {
        tags: ['Veículos'],
        summary: 'Atualizar veículo',
        description: 'Atualiza **todos os dados** de um veículo existente (substituição completa).',
        operationId: 'atualizarVeiculo',
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        requestBody: {
          required: true,
          description: 'Dados atualizados do veículo',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/VeiculoInput' },
              example: {
                cliente_id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
                placa: 'ABC-1234',
                marca: 'Volkswagen',
                modelo: 'Gol 1.6',
                ano: 2021,
              },
            },
          },
        },
        responses: {
          200: {
            description: '**200 OK** — Veículo atualizado com sucesso',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Veiculo' },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
          409: { $ref: '#/components/responses/Conflict' },
          500: { $ref: '#/components/responses/InternalError' },
        },
      },

      delete: {
        tags: ['Veículos'],
        summary: 'Remover veículo',
        description: 'Remove um veículo do sistema pelo seu UUID. A exclusão é permanente; se uma ordem de serviço ainda referenciar o veículo, a chave estrangeira impede a exclusão e a API responde com erro \`400\`.',
        operationId: 'removerVeiculo',
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          200: {
            description: '**200 OK** — Veículo removido com sucesso (retorna o registro excluído)',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Veiculo' },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
          500: { $ref: '#/components/responses/InternalError' },
        },
      },
    },

    '/api/ordens-servico': {
      get: {
        tags: ['Ordens de Serviço'],
        summary: 'Listar todas as ordens de serviço',
        description: `Retorna uma lista com **todas as ordens de serviço**, ordenadas por data de criação (mais recentes primeiro).

A resposta inclui dados relacionados por **JOIN automático**:
- Dados do cliente (\`clientes\`)
- Dados do veículo (\`veiculos\`)`,
        operationId: 'listarOrdensServico',
        responses: {
          200: {
            description: '**200 OK** — Lista de ordens de serviço retornada com sucesso',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/OrdemServico' },
                },
                examples: {
                  comOrdens: {
                    summary: 'Lista com ordens de serviço',
                    value: [
                      {
                        id: 'c3d4e5f6-a7b8-9012-cdef-123456789012',
                        cliente_id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
                        veiculo_id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
                        status: 'em_execucao',
                        descricao: 'Troca de óleo e filtro de ar',
                        criado_em: '2024-11-08T10:30:00.000Z',
                        atualizado_em: '2024-11-08T14:00:00.000Z',
                        clientes: {
                          id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
                          nome: 'João da Silva',
                          telefone: '(11) 99999-1234',
                        },
                        veiculos: {
                          id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
                          placa: 'ABC-1234',
                          marca: 'Volkswagen',
                          modelo: 'Gol 1.0',
                        },
                      },
                    ],
                  },
                  listaVazia: {
                    summary: 'Nenhuma ordem cadastrada',
                    value: [],
                  },
                },
              },
            },
          },
          500: { $ref: '#/components/responses/InternalError' },
        },
      },

      post: {
        tags: ['Ordens de Serviço'],
        summary: 'Criar nova ordem de serviço',
        description: `Cria uma **nova ordem de serviço** vinculada a um cliente e veículo existentes.

**Campos obrigatórios:** \`cliente_id\`, \`veiculo_id\`

**Campos opcionais:** \`descricao\`, \`status\`, \`data_prevista_inicio\`, \`data_prevista_entrega\` e \`tempo_estimado_horas\`

> 💡 **Dica:** Se o campo \`status\` não for enviado, o valor padrão será \`"aberta"\`.`,
        operationId: 'criarOrdemServico',
        requestBody: {
          required: true,
          description: 'Dados da ordem de serviço a ser criada',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/OrdemServicoInput' },
              examples: {
                orcamento: {
                  summary: 'Orçamento para aprovação · R$ 250',
                  value: {
                    cliente_id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
                    veiculo_id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
                    descricao: 'Revisão de teste',
                    valor_estimado: 250,
                    status: 'orcamento_pendente',
                  },
                },
                minimo: {
                  summary: 'Dados mínimos (status padrão: aberta)',
                  value: {
                    cliente_id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
                    veiculo_id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
                  },
                },
                completo: {
                  summary: 'Ordem completa com descrição e status',
                  value: {
                    cliente_id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
                    veiculo_id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
                    descricao: 'Troca de óleo e filtro de ar. Verificar freios.',
                    status: 'diagnostico',
                  },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: '**201 Created** — Ordem de serviço criada com sucesso',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/OrdemServico' },
              },
            },
          },
          422: { description: 'Finalização sem valor definido. Informe valor_estimado ou zero para serviço gratuito.' },
          400: { $ref: '#/components/responses/BadRequest' },
          500: { $ref: '#/components/responses/InternalError' },
        },
      },
    },

    '/api/ordens-servico/{id}': {
      get: {
        tags: ['Ordens de Serviço'],
        summary: 'Buscar ordem de serviço por ID',
        description: 'Retorna os dados de uma **ordem de serviço específica** com dados do cliente e veículo relacionados.',
        operationId: 'buscarOrdemServicoPorId',
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          200: {
            description: '**200 OK** — Ordem de serviço encontrada',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/OrdemServico' },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
          500: { $ref: '#/components/responses/InternalError' },
        },
      },

      put: {
        tags: ['Ordens de Serviço'],
        summary: 'Atualizar ordem de serviço',
        description: `Atualiza **todos os dados** de uma ordem de serviço (substituição completa).

> ⚠️ **Atenção:** No método **PUT**, o campo \`status\` é **obrigatório**, diferentemente do POST onde é opcional.`,
        operationId: 'atualizarOrdemServico',
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        requestBody: {
          required: true,
          description: 'Dados atualizados da ordem de serviço (status obrigatório)',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/OrdemServicoUpdateInput' },
              example: {
                cliente_id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
                veiculo_id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
                descricao: 'Troca de óleo, filtro de ar e alinhamento.',
                status: 'em_execucao',
              },
            },
          },
        },
        responses: {
          200: {
            description: '**200 OK** — Ordem de serviço atualizada com sucesso',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/OrdemServico' },
              },
            },
          },
          422: { description: 'Finalização sem valor definido. Informe valor_estimado ou zero para serviço gratuito.' },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
          500: { $ref: '#/components/responses/InternalError' },
        },
      },

      delete: {
        tags: ['Ordens de Serviço'],
        summary: 'Remover ordem de serviço',
        description: 'Remove uma ordem de serviço do sistema pelo seu UUID. A exclusão é permanente.',
        operationId: 'removerOrdemServico',
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          200: {
            description: '**200 OK** — Ordem de serviço removida com sucesso (retorna o registro excluído)',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/OrdemServico' },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
          500: { $ref: '#/components/responses/InternalError' },
        },
      },
    },

    '/api/ordens-servico/{id}/status': {
      patch: {
        tags: ['Ordens de Serviço'],
        summary: 'Atualizar status da ordem de serviço',
        description: `Ao finalizar, registra o valor da OS como pendente no financeiro. Uma OS sem orçamento pode receber o valor na mesma requisição. Valor zero indica serviço gratuito. Uma cobrança existente é preservada.

Este endpoint é o método preferencial para **avançar o fluxo** de uma ordem de serviço.

**Fluxo de status recomendado:**
\`\`\`
aberta → diagnostico → orcamento_pendente → aprovada → em_execucao → finalizada
                                           ↘ nao_aprovada
\`\`\`

| Status | Significado |
|---|---|
| \`aberta\` | Ordem recém-criada |
| \`diagnostico\` | Em diagnóstico técnico |
| \`orcamento_pendente\` | Aguardando aprovação do cliente |
| \`aprovada\` | Orçamento aprovado |
| \`nao_aprovada\` | Orçamento recusado |
| \`em_execucao\` | Serviço em andamento |
| \`finalizada\` | Serviço concluído |`,
        operationId: 'atualizarStatusOrdemServico',
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        requestBody: {
          required: true,
          description: 'Novo status para a ordem de serviço',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/StatusInput' },
              examples: {
                diagnostico: {
                  summary: 'Iniciar diagnóstico',
                  value: { status: 'diagnostico' },
                },
                orcamentoPendente: {
                  summary: 'Enviar orçamento para aprovação',
                  value: { status: 'orcamento_pendente' },
                },
                aprovada: {
                  summary: 'Aprovar orçamento',
                  value: { status: 'aprovada' },
                },
                naoAprovada: {
                  summary: 'Recusar orçamento',
                  value: { status: 'nao_aprovada' },
                },
                emExecucao: {
                  summary: 'Iniciar execução do serviço',
                  value: { status: 'em_execucao' },
                },
                finalizarComValor: {
                  summary: 'Finalizar OS que ainda não tem valor',
                  value: { status: 'finalizada', valor_estimado: 250 },
                },
                finalizada: {
                  summary: 'Finalizar serviço',
                  value: { status: 'finalizada' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: '**200 OK** — Status atualizado com sucesso',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/OrdemServico' },
                example: {
                  id: 'c3d4e5f6-a7b8-9012-cdef-123456789012',
                  cliente_id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
                  veiculo_id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
                  status: 'aprovada',
                  descricao: 'Troca de óleo e filtro de ar',
                  criado_em: '2024-11-08T10:30:00.000Z',
                  atualizado_em: '2024-11-08T16:00:00.000Z',
                  clientes: {
                    id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
                    nome: 'João da Silva',
                    telefone: '(11) 99999-1234',
                  },
                  veiculos: {
                    id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
                    placa: 'ABC-1234',
                    marca: 'Volkswagen',
                    modelo: 'Gol 1.0',
                  },
                },
              },
            },
          },
          422: { description: 'Finalização sem valor definido. Informe valor_estimado ou zero para serviço gratuito.' },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
          500: { $ref: '#/components/responses/InternalError' },
        },
      },
    },

    '/api/ordens-servico/{id}/aprovacao-link': {
      post: {
        tags: ['Ordens de Serviço'],
        summary: 'Gerar link temporário para aprovação do orçamento',
        operationId: 'gerarLinkAprovacao',
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          201: {
            description: 'Link com validade de sete dias',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['token', 'expires_at'],
                  properties: {
                    token: { type: 'string' },
                    expires_at: { type: 'string', format: 'date-time' },
                  },
                },
              },
            },
          },
          409: { $ref: '#/components/responses/Conflict' },
        },
      },
    },

    '/api/financeiro': {
      get: {
        tags: ['Financeiro'],
        summary: 'Listar lançamentos financeiros',
        operationId: 'listarLancamentos',
        parameters: [
          { name: 'inicio', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'fim', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'status_pagamento', in: 'query', schema: { type: 'string', enum: ['pendente', 'pago'] } },
          { name: 'tipo', in: 'query', schema: { type: 'string', enum: ['ordem_servico', 'receita', 'despesa'] } },
        ],
        responses: {
          200: {
            description: 'Lançamentos financeiros',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/Financeiro' } },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          500: { $ref: '#/components/responses/InternalError' },
        },
      },
      post: {
        tags: ['Financeiro'],
        summary: 'Criar lançamento financeiro',
        operationId: 'criarLancamento',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/FinanceiroInput' },
              example: { tipo: 'receita', descricao: 'Serviço avulso de teste', valor_avulso: 80, status_pagamento: 'pendente' },
            },
          },
        },
        responses: {
          201: {
            description: 'Lançamento criado',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Financeiro' } } },
          },
          409: { description: 'A OS já possui lançamento financeiro principal.' },
          400: { $ref: '#/components/responses/BadRequest' },
          500: { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/financeiro/resumo': {
      get: {
        tags: ['Financeiro'],
        summary: 'Consultar resumo financeiro',
        operationId: 'consultarResumo',
        description: 'Ganhos incluem valores cobrados em OS e receitas avulsas. Gastos incluem peças em OS e despesas avulsas. Mão de obra é apresentada separadamente como parte do valor cobrado. Valores pendentes incluem apenas ganhos não pagos.',
        parameters: [
          { name: 'inicio', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'fim', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'status_pagamento', in: 'query', schema: { type: 'string', enum: ['pendente', 'pago'] } },
          { name: 'tipo', in: 'query', schema: { type: 'string', enum: ['ordem_servico', 'receita', 'despesa'] } },
        ],
        responses: {
          200: {
            description: 'Totais do período',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/FinanceiroResumo' } } },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          500: { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/financeiro/{id}': {
      get: {
        tags: ['Financeiro'],
        summary: 'Consultar lançamento',
        operationId: 'consultarLancamento',
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          200: { description: 'Lançamento', content: { 'application/json': { schema: { $ref: '#/components/schemas/Financeiro' } } } },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      put: {
        tags: ['Financeiro'],
        summary: 'Atualizar lançamento',
        operationId: 'atualizarLancamento',
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/FinanceiroInput' }, example: { tipo: 'receita', descricao: 'Serviço avulso revisado', valor_avulso: 85, status_pagamento: 'pendente' } } },
        },
        responses: {
          200: { description: 'Lançamento atualizado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Financeiro' } } } },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      delete: {
        tags: ['Financeiro'],
        summary: 'Remover lançamento',
        operationId: 'removerLancamento',
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        responses: {
          200: { description: 'Lançamento removido', content: { 'application/json': { schema: { $ref: '#/components/schemas/Financeiro' } } } },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/financeiro/{id}/pagamento': {
      patch: {
        tags: ['Financeiro'],
        summary: 'Atualizar status de pagamento',
        operationId: 'atualizarPagamento',
        parameters: [{ $ref: '#/components/parameters/UuidId' }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/PagamentoInput' }, example: { status_pagamento: 'pago' } } },
        },
        responses: {
          200: { description: 'Pagamento atualizado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Financeiro' } } } },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },
  },
};

// A autenticação é herdada globalmente, exceto nas operações explicitamente públicas.
for (const path of Object.values(swaggerDefinition.paths)) {
  for (const operation of Object.values(path)) {
    if (!operation.security) operation.responses[401] = { $ref: '#/components/responses/Unauthorized' };
  }
}

module.exports = swaggerDefinition;
