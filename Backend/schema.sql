create extension if not exists "pgcrypto";

create table if not exists clientes (
    id          uuid primary key default gen_random_uuid(),
    nome        text not null,
    telefone    text not null,
    email       text,
    criado_em   timestamptz not null default now()
);

create table if not exists veiculos (
    id          uuid primary key default gen_random_uuid(),
    cliente_id  uuid not null references clientes(id) on delete cascade,
    placa       text not null,
    marca       text not null,
    modelo      text not null,
    ano         integer,
    criado_em   timestamptz not null default now()
);

create index if not exists idx_veiculos_cliente on veiculos(cliente_id);
create unique index if not exists uq_veiculos_id_cliente on veiculos(id, cliente_id);

create table if not exists pacotes_servico (
    id uuid primary key default gen_random_uuid(),
    codigo text not null unique,
    nome text not null,
    descricao text not null,
    valor_estimado numeric(12, 2) not null check (valor_estimado >= 0),
    tempo_estimado_horas numeric(8, 2) not null check (tempo_estimado_horas > 0),
    demonstrativo boolean not null default true,
    ativo boolean not null default true,
    criado_em timestamptz not null default now(),
    atualizado_em timestamptz not null default now()
);

insert into pacotes_servico
    (codigo, nome, descricao, valor_estimado, tempo_estimado_horas, demonstrativo)
values
    ('troca-oleo-filtros', 'Troca de oleo e filtros', 'Pacote demonstrativo; revisar pecas e preco antes da aprovacao.', 350.00, 1.50, true),
    ('revisao-basica', 'Revisao basica', 'Pacote demonstrativo; conferir escopo e preco antes da aprovacao.', 450.00, 2.50, true),
    ('freios-dianteiros', 'Revisao de freios dianteiros', 'Pacote demonstrativo; confirmar modelo e componentes do veiculo.', 600.00, 3.00, true),
    ('alinhamento-balanceamento', 'Alinhamento e balanceamento', 'Pacote demonstrativo; confirmar preco local antes da aprovacao.', 180.00, 1.20, true),
    ('diagnostico-eletrico', 'Diagnostico eletrico', 'Pacote demonstrativo; o valor pode ser ajustado conforme o diagnostico.', 220.00, 1.50, true)
on conflict (codigo) do nothing;

do $$
begin
    create type status_os as enum (
        'aberta',
        'diagnostico',
        'orcamento_pendente',
        'aprovada',
        'nao_aprovada',
        'em_execucao',
        'finalizada'
    );
exception
    when duplicate_object then null;
end;
$$;

create table if not exists ordens_servico (
    id            uuid primary key default gen_random_uuid(),
    cliente_id    uuid not null references clientes(id),
    veiculo_id    uuid not null references veiculos(id),
    status        status_os not null default 'aberta',
    descricao     text,
    pacote_servico_id uuid references pacotes_servico(id) on delete set null,
    pacote_nome text,
    valor_estimado numeric(12, 2),
    aprovacao_token_hash text,
    aprovacao_expira_em timestamptz,
    aprovacao_decidida_em timestamptz,
    aprovacao_comentario text,
    data_prevista_inicio date,
    data_prevista_entrega date,
    tempo_estimado_horas numeric(8, 2),
    criado_em     timestamptz not null default now(),
    atualizado_em timestamptz not null default now()
);

alter table ordens_servico
    add column if not exists pacote_servico_id uuid references pacotes_servico(id) on delete set null,
    add column if not exists pacote_nome text,
    add column if not exists valor_estimado numeric(12, 2),
    add column if not exists aprovacao_token_hash text,
    add column if not exists aprovacao_expira_em timestamptz,
    add column if not exists aprovacao_decidida_em timestamptz,
    add column if not exists aprovacao_comentario text,
    add column if not exists data_prevista_inicio date,
    add column if not exists data_prevista_entrega date,
    add column if not exists tempo_estimado_horas numeric(8, 2);

do $$
begin
    alter table ordens_servico
        add constraint ordens_servico_previsao_entrega_check
        check (
            data_prevista_inicio is null
            or data_prevista_entrega is null
            or data_prevista_entrega >= data_prevista_inicio
        );
exception
    when duplicate_object then null;
end;
$$;

do $$
begin
    alter table ordens_servico
        add constraint ordens_servico_tempo_estimado_check
        check (tempo_estimado_horas is null or tempo_estimado_horas >= 0.01);
exception
    when duplicate_object then null;
end;
$$;

do $$
begin
    alter table ordens_servico
        add constraint ordens_servico_estimativa_check
        check (valor_estimado is null or valor_estimado >= 0);
exception
    when duplicate_object then null;
end;
$$;

do $$
begin
    alter table ordens_servico
        add constraint ordens_servico_veiculo_cliente_fk
        foreign key (veiculo_id, cliente_id)
        references veiculos(id, cliente_id)
        not valid;
exception
    when duplicate_object then null;
end;
$$;

alter table clientes alter column email drop not null;

create index if not exists idx_os_cliente on ordens_servico(cliente_id);
create index if not exists idx_os_veiculo on ordens_servico(veiculo_id);
create index if not exists idx_os_status on ordens_servico(status);
create index if not exists idx_os_data_prevista_inicio on ordens_servico(data_prevista_inicio);
create index if not exists idx_os_data_prevista_entrega on ordens_servico(data_prevista_entrega);
create unique index if not exists uq_os_aprovacao_token_hash
    on ordens_servico(aprovacao_token_hash)
    where aprovacao_token_hash is not null;

create table if not exists financeiro (
    id uuid primary key default gen_random_uuid(),
    ordem_servico_id uuid references ordens_servico(id),
    tipo text not null check (tipo in ('ordem_servico', 'receita', 'despesa')),
    descricao text,
    custo_pecas numeric(12, 2) not null default 0 check (custo_pecas >= 0),
    valor_mao_obra numeric(12, 2) not null default 0 check (valor_mao_obra >= 0),
    valor_cobrado numeric(12, 2) not null default 0 check (valor_cobrado >= 0),
    valor_avulso numeric(12, 2) not null default 0 check (valor_avulso >= 0),
    status_pagamento text not null default 'pendente'
        check (status_pagamento in ('pendente', 'pago')),
    data date not null default current_date,
    criado_em timestamptz not null default now(),
    atualizado_em timestamptz not null default now(),
    constraint financeiro_tipo_os_requer_ordem
        check (tipo <> 'ordem_servico' or ordem_servico_id is not null),
    constraint financeiro_lancamento_avulso_sem_valores_os
        check (
            (tipo = 'ordem_servico' and valor_avulso = 0)
            or (
                tipo in ('receita', 'despesa')
                and custo_pecas = 0
                and valor_mao_obra = 0
                and valor_cobrado = 0
                and valor_avulso > 0
            )
        )
);

alter table financeiro alter column descricao drop not null;
alter table financeiro add column if not exists valor_sem_detalhamento numeric(12,2)
    not null default 0 check (valor_sem_detalhamento >= 0);

create index if not exists idx_financeiro_ordem_servico on financeiro(ordem_servico_id);
create index if not exists idx_financeiro_data on financeiro(data);
create index if not exists idx_financeiro_status_pagamento on financeiro(status_pagamento);
create index if not exists idx_financeiro_tipo on financeiro(tipo);

-- Uma ordem de serviço deve possuir apenas um lançamento financeiro principal.
create unique index if not exists uq_financeiro_ordem_servico
    on financeiro(ordem_servico_id)
    where tipo = 'ordem_servico';

create or replace function trg_set_atualizado_em()
returns trigger as $$
begin
    new.atualizado_em = now();
    return new;
end;
$$ language plpgsql;

drop trigger if exists set_atualizado_em on ordens_servico;

create trigger set_atualizado_em
before update on ordens_servico
for each row execute function trg_set_atualizado_em();

drop trigger if exists set_financeiro_atualizado_em on financeiro;

create trigger set_financeiro_atualizado_em
before update on financeiro
for each row execute function trg_set_atualizado_em();

drop trigger if exists set_pacotes_servico_atualizado_em on pacotes_servico;

create trigger set_pacotes_servico_atualizado_em
before update on pacotes_servico
for each row execute function trg_set_atualizado_em();

create or replace function trg_calcular_financeiro_os()
returns trigger as $$
begin
    if new.tipo = 'ordem_servico' then
        new.valor_avulso = 0;
        new.valor_cobrado = coalesce(new.custo_pecas, 0) + coalesce(new.valor_mao_obra, 0) + new.valor_sem_detalhamento;
    else
        new.valor_sem_detalhamento = 0;
        new.custo_pecas = 0;
        new.valor_mao_obra = 0;
        new.valor_cobrado = 0;
    end if;
    return new;
end;
$$ language plpgsql;

drop trigger if exists calcular_financeiro_os on financeiro;

create trigger calcular_financeiro_os
before insert or update on financeiro
for each row execute function trg_calcular_financeiro_os();

-- Finalização e cobrança fazem parte da mesma transação.
create or replace function trg_faturar_os_finalizada()
returns trigger language plpgsql set search_path = public as $$
begin
    if tg_op = 'UPDATE' and old.status = 'finalizada' then return new; end if;

    if exists (select 1 from financeiro where ordem_servico_id = new.id and tipo = 'ordem_servico') then
        return new;
    end if;
    if new.valor_estimado is null then
        raise exception using errcode = 'PT422', message = 'Informe o valor da OS para finalizar. Use zero para um serviço sem cobrança.';
    end if;
    if new.valor_estimado > 0 then
        insert into financeiro (ordem_servico_id, tipo, descricao, valor_sem_detalhamento, status_pagamento, data)
        values (new.id, 'ordem_servico', coalesce(new.descricao, new.pacote_nome, 'Serviço de oficina'),
                new.valor_estimado, 'pendente', (now() at time zone 'America/Sao_Paulo')::date)
        on conflict (ordem_servico_id) where tipo = 'ordem_servico' do nothing;
    end if;
    return new;
end;
$$;

drop trigger if exists faturar_os_finalizada on ordens_servico;
create trigger faturar_os_finalizada after insert or update of status on ordens_servico
for each row when (new.status = 'finalizada') execute function trg_faturar_os_finalizada();

alter table clientes enable row level security;
alter table veiculos enable row level security;
alter table ordens_servico enable row level security;
alter table financeiro enable row level security;
alter table pacotes_servico enable row level security;

drop policy if exists oficina_authenticated_clients on clientes;
create policy oficina_authenticated_clients on clientes
    for all to authenticated using (true) with check (true);

drop policy if exists oficina_authenticated_vehicles on veiculos;
create policy oficina_authenticated_vehicles on veiculos
    for all to authenticated using (true) with check (true);

drop policy if exists oficina_authenticated_orders on ordens_servico;
create policy oficina_authenticated_orders on ordens_servico
    for all to authenticated using (true) with check (true);

drop policy if exists oficina_authenticated_finance on financeiro;
create policy oficina_authenticated_finance on financeiro
    for all to authenticated using (true) with check (true);

drop policy if exists oficina_authenticated_packages on pacotes_servico;
create policy oficina_authenticated_packages on pacotes_servico
    for all to authenticated using (true) with check (true);

do $$
declare
    table_name text;
begin
    if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
        foreach table_name in array array['clientes', 'veiculos', 'ordens_servico']
        loop
            if not exists (
                select 1
                from pg_publication_tables
                where pubname = 'supabase_realtime'
                  and schemaname = 'public'
                  and tablename = table_name
            ) then
                execute format('alter publication supabase_realtime add table public.%I', table_name);
            end if;
        end loop;
    end if;
end;
$$;
