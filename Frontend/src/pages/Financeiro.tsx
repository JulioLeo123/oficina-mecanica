import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import DataList, { type DataColumn } from '../components/DataList';
import FormField from '../components/FormField';
import Pagination from '../components/Pagination';
import SearchableSelect from '../components/SearchableSelect';
import SelectField from '../components/SelectField';
import {
  atualizarPagamento,
  criarLancamentoFinanceiro,
  getFinanceiro,
  getOrdensServico,
  getResumoFinanceiro,
  removerLancamentoFinanceiro,
} from '../services/api';
import type {
  Feedback,
  LancamentoFinanceiro,
  OrdemServico,
  ResumoFinanceiro,
  StatusPagamento,
} from '../types';

const today = new Date();
const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
const initialSummary: ResumoFinanceiro = {
  total_ganhos: 0,
  total_gastos: 0,
  total_mao_obra: 0,
  lucro_liquido: 0,
  pendente_receber: 0,
};

const initialForm = {
  tipo: 'ordem_servico',
  ordem_servico_id: '',
  descricao: '',
  custo_pecas: '',
  valor_mao_obra: '',
  valor_cobrado: '',
  valor_avulso: '',
  status_pagamento: 'pendente' as StatusPagamento,
  data: localToday,
};

function currency(value: number | string) {
  return Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function dateRange(month: string) {
  if (!month) return { inicio: '', fim: '' };
  const [year, monthNumber] = month.split('-').map(Number);
  const end = new Date(year, monthNumber, 0).getDate();
  return {
    inicio: `${year}-${String(monthNumber).padStart(2, '0')}-01`,
    fim: `${year}-${String(monthNumber).padStart(2, '0')}-${String(end).padStart(2, '0')}`,
  };
}

function tipoLabel(tipo: LancamentoFinanceiro['tipo']) {
  if (tipo === 'ordem_servico') return 'Ordem de servico';
  return tipo === 'receita' ? 'Receita avulsa' : 'Despesa avulsa';
}

function parseLocalDate(value: string) {
  const [year, monthNumber, day] = value.split('-').map(Number);
  return new Date(year, (monthNumber || 1) - 1, day || 1);
}

function dateKey(value: Date) {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
}

function startOfWeek(value: Date) {
  const result = new Date(value.getFullYear(), value.getMonth(), value.getDate());
  const offset = (result.getDay() + 6) % 7;
  result.setDate(result.getDate() - offset);
  return result;
}

export default function Financeiro() {
  const [lancamentos, setLancamentos] = useState<LancamentoFinanceiro[]>([]);
  const [chartLancamentos, setChartLancamentos] = useState<LancamentoFinanceiro[]>([]);
  const [todosLancamentos, setTodosLancamentos] = useState<LancamentoFinanceiro[]>([]);
  const [ordens, setOrdens] = useState<OrdemServico[]>([]);
  const [summary, setSummary] = useState(initialSummary);
  const [form, setForm] = useState(initialForm);
  const [month, setMonth] = useState(() => `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`);
  const [statusFilter, setStatusFilter] = useState('');
  const [chartPeriod, setChartPeriod] = useState<'dia' | 'semana' | 'mes' | 'ano'>('mes');
  const [chartReference, setChartReference] = useState(localToday);
  const [selectedChartKey, setSelectedChartKey] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const range = useMemo(() => dateRange(month), [month]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const filters = {
        ...range,
        status_pagamento: statusFilter as '' | StatusPagamento,
      };
      const [lancamentosData, chartLancamentosData, todosLancamentosData, summaryData, ordensData] = await Promise.all([
        getFinanceiro(filters),
        getFinanceiro({ status_pagamento: statusFilter as '' | StatusPagamento }),
        getFinanceiro(),
        getResumoFinanceiro(filters),
        getOrdensServico(),
      ]);
      setLancamentos(lancamentosData);
      setChartLancamentos(chartLancamentosData);
      setTodosLancamentos(todosLancamentosData);
      setSummary(summaryData);
      setOrdens(ordensData);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Erro ao carregar financeiro.',
      });
    } finally {
      setLoading(false);
    }
  }, [range, statusFilter]);

  useEffect(() => {
    void Promise.resolve().then(loadData);
  }, [loadData]);

  const ordensLancadas = useMemo(
    () => new Set(
      todosLancamentos
        .filter((item) => item.tipo === 'ordem_servico' && item.ordem_servico_id)
        .map((item) => String(item.ordem_servico_id)),
    ),
    [todosLancamentos],
  );
  const ordemOptions = useMemo(
    () => ordens
      .filter((ordem) => !ordensLancadas.has(String(ordem.id)))
      .map((ordem) => ({
        value: String(ordem.id),
        label: `${ordem.clientes?.nome ?? 'Cliente'} · ${ordem.veiculos?.placa ?? 'Sem placa'} · ${ordem.descricao ?? 'OS'}`,
      })),
    [ordens, ordensLancadas],
  );
  const ordensPorId = useMemo(
    () => new Map(ordens.map((ordem) => [String(ordem.id), ordem])),
    [ordens],
  );
  const valorCobradoAutomatico = Math.round(
    ((Number(form.custo_pecas || 0) + Number(form.valor_mao_obra || 0)) + Number.EPSILON) * 100,
  ) / 100;
  const chartData = useMemo(() => {
    const reference = chartReference ? parseLocalDate(chartReference) : today;
    const buckets: Array<{ key: string; label: string; ganhos: number; gastos: number }> = [];

    if (chartPeriod === 'dia') {
      for (let offset = -30; offset <= 0; offset += 1) {
        const date = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate() + offset);
        buckets.push({
          key: dateKey(date),
          label: date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
          ganhos: 0,
          gastos: 0,
        });
      }
    } else if (chartPeriod === 'semana') {
      const first = startOfWeek(reference);
      first.setDate(first.getDate() - 15 * 7);
      for (let offset = 0; offset < 16; offset += 1) {
        const date = new Date(first.getFullYear(), first.getMonth(), first.getDate() + offset * 7);
        buckets.push({
          key: dateKey(date),
          label: date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
          ganhos: 0,
          gastos: 0,
        });
      }
    } else if (chartPeriod === 'mes') {
      for (let offset = -11; offset <= 0; offset += 1) {
        const date = new Date(reference.getFullYear(), reference.getMonth() + offset, 1);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        buckets.push({
          key,
          label: date.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }),
          ganhos: 0,
          gastos: 0,
        });
      }
    } else {
      for (let offset = -7; offset <= 0; offset += 1) {
        const date = new Date(reference.getFullYear() + offset, 0, 1);
        buckets.push({
          key: String(date.getFullYear()),
          label: String(date.getFullYear()),
          ganhos: 0,
          gastos: 0,
        });
      }
    }

    const bucketMap = new Map(buckets.map((bucket) => [bucket.key, bucket]));
    chartLancamentos.forEach((item) => {
      const date = parseLocalDate(item.data);
      let key: string;
      if (chartPeriod === 'dia') key = item.data;
      else if (chartPeriod === 'semana') key = dateKey(startOfWeek(date));
      else if (chartPeriod === 'mes') key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      else key = String(date.getFullYear());

      const bucket = bucketMap.get(key);
      if (!bucket) return;
      const ganhos = item.tipo === 'ordem_servico'
        ? Number(item.valor_cobrado)
        : item.tipo === 'receita'
          ? Number(item.valor_avulso)
          : 0;
      const gastos = item.tipo === 'ordem_servico'
        ? Number(item.custo_pecas)
        : item.tipo === 'despesa'
          ? Number(item.valor_avulso)
          : 0;
      bucket.ganhos += ganhos;
      bucket.gastos += gastos;
    });

    return buckets;
  }, [chartLancamentos, chartPeriod, chartReference]);

  const chartMax = Math.max(
    1,
    ...chartData.flatMap((bucket) => [bucket.ganhos, bucket.gastos]),
  );
  const selectedChartBucket = chartData.find((bucket) => bucket.key === selectedChartKey)
    ?? chartData[chartData.length - 1];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (form.tipo === 'ordem_servico' && !form.ordem_servico_id) {
      setFeedback({ type: 'error', text: 'Selecione uma ordem de servico da lista.' });
      return;
    }
    try {
      setSaving(true);
      await criarLancamentoFinanceiro({
        ordem_servico_id: form.ordem_servico_id || null,
        tipo: form.tipo as LancamentoFinanceiro['tipo'],
        descricao: form.descricao,
        custo_pecas: form.tipo === 'ordem_servico' ? Number(form.custo_pecas || 0) : 0,
        valor_mao_obra: form.tipo === 'ordem_servico' ? Number(form.valor_mao_obra || 0) : 0,
        valor_cobrado: form.tipo === 'ordem_servico' ? valorCobradoAutomatico : 0,
        valor_avulso: form.tipo === 'ordem_servico' ? 0 : Number(form.valor_avulso || 0),
        status_pagamento: form.status_pagamento,
        data: form.data,
      });
      setForm(initialForm);
      setPage(1);
      setFeedback({ type: 'success', text: 'Lancamento financeiro registrado.' });
      await loadData();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Erro ao registrar lancamento.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function togglePayment(item: LancamentoFinanceiro) {
    try {
      await atualizarPagamento(item.id, item.status_pagamento === 'pago' ? 'pendente' : 'pago');
      setFeedback({
        type: 'success',
        text: item.status_pagamento === 'pago' ? 'Lancamento voltou para pendente.' : 'Lancamento marcado como pago.',
      });
      await loadData();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Erro ao atualizar pagamento.',
      });
    }
  }

  async function removeEntry(item: LancamentoFinanceiro) {
    if (!window.confirm(`Remover o lancamento "${item.descricao || 'sem descricao'}"?`)) return;
    try {
      await removerLancamentoFinanceiro(item.id);
      setFeedback({ type: 'success', text: 'Lancamento removido.' });
      await loadData();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Erro ao remover lancamento.',
      });
    }
  }

  const columns: DataColumn<LancamentoFinanceiro>[] = [
    { key: 'data', header: 'Data', render: (item) => new Date(`${item.data}T12:00:00`).toLocaleDateString('pt-BR') },
    {
      key: 'tipo',
      header: 'Lancamento',
      render: (item) => (
        <div>
          <strong>{tipoLabel(item.tipo)}</strong>
          <div>{item.descricao}</div>
          {item.ordem_servico_id && (
            <small>
              {ordensPorId.get(item.ordem_servico_id)?.clientes?.nome ?? 'OS vinculada'}
              {' · '}
              {ordensPorId.get(item.ordem_servico_id)?.veiculos?.placa ?? ''}
            </small>
          )}
        </div>
      ),
    },
    {
      key: 'valores',
      header: 'Valores',
      render: (item) => item.tipo === 'ordem_servico'
        ? `Pecas ${currency(item.custo_pecas)} · Mao de obra ${currency(item.valor_mao_obra)} · Cobrado ${currency(item.valor_cobrado)}`
        : currency(item.valor_avulso),
    },
    {
      key: 'status',
      header: 'Pagamento',
      render: (item) => (
        <span className={`payment-badge ${item.status_pagamento}`}>
          {item.status_pagamento === 'pago' ? 'Pago' : 'Pendente'}
        </span>
      ),
    },
    {
      key: 'acoes',
      header: 'Acoes',
      render: (item) => (
        <div className="table-actions">
          <button type="button" className="button primary" onClick={() => void togglePayment(item)}>
            {item.status_pagamento === 'pago' ? 'Reabrir' : 'Marcar pago'}
          </button>
          <button type="button" className="button secondary" onClick={() => void removeEntry(item)}>
            Remover
          </button>
        </div>
      ),
    },
  ];

  const currentPage = Math.min(page, Math.max(1, Math.ceil(lancamentos.length / 20)));
  const currentEntries = lancamentos.slice((currentPage - 1) * 20, currentPage * 20);

  return (
    <div className="page">
      <section className="page-header">
        <p className="eyebrow">Controle financeiro</p>
        <h1>Financeiro</h1>
        <p>Registre custos sob demanda, mao de obra, faturamento e despesas avulsas. Sem controle de estoque.</p>
      </section>

      {feedback && <div className={`feedback ${feedback.type}`} role="status">{feedback.text}</div>}

      <section className="metric-grid finance-metrics" aria-label="Resumo financeiro">
        <article className="metric-card"><span>Ganhos / faturamento</span><strong>{currency(summary.total_ganhos)}</strong></article>
        <article className="metric-card"><span>Gastos com consertos/pecas</span><strong>{currency(summary.total_gastos)}</strong></article>
        <article className="metric-card"><span>Total em mao de obra</span><strong>{currency(summary.total_mao_obra)}</strong></article>
        <article className="metric-card"><span>Lucro liquido</span><strong>{currency(summary.lucro_liquido)}</strong></article>
        <article className="metric-card"><span>Pendente a receber</span><strong>{currency(summary.pendente_receber)}</strong></article>
      </section>

      <section className="content-panel">
        <div className="section-heading">
          <div>
            <h2>Ganhos e gastos</h2>
            <p>Grafico por periodo. Role horizontalmente para visualizar todas as colunas.</p>
          </div>
          <div className="chart-filters">
            <SelectField
              id="financeiro-grafico-periodo"
              label="Visualizacao"
              value={chartPeriod}
              onChange={(event) => setChartPeriod(event.target.value as 'dia' | 'semana' | 'mes' | 'ano')}
            >
              <option value="dia">Por dia</option>
              <option value="semana">Por semana</option>
              <option value="mes">Por mes</option>
              <option value="ano">Por ano</option>
            </SelectField>
            <FormField
              id="financeiro-grafico-data"
              label="Data de referencia"
              type="date"
              value={chartReference}
              onChange={(event) => setChartReference(event.target.value)}
            />
          </div>
        </div>
        <div className="chart-scroll" aria-label="Grafico de ganhos e gastos">
          <div className="chart-legend">
            <span><i className="legend-dot ganhos" />Ganhos</span>
            <span><i className="legend-dot gastos" />Gastos</span>
          </div>
          <div
            className="column-chart"
            style={{
              minWidth: chartPeriod === 'dia'
                ? '930px'
                : chartPeriod === 'semana'
                  ? '960px'
                  : chartPeriod === 'mes'
                    ? '840px'
                    : '640px',
            }}
          >
            {chartData.map((bucket) => (
              <button
                className={`chart-column-group ${selectedChartBucket?.key === bucket.key ? 'selected' : ''}`}
                key={bucket.key}
                type="button"
                title={`${bucket.label}: ganhos ${currency(bucket.ganhos)}; gastos ${currency(bucket.gastos)}`}
                aria-label={`${bucket.label}: ganhos ${currency(bucket.ganhos)}, gastos ${currency(bucket.gastos)}`}
                aria-pressed={selectedChartBucket?.key === bucket.key}
                onClick={() => setSelectedChartKey(bucket.key)}
              >
                <div className="chart-columns">
                  <div className="chart-column ganho" style={{ height: `${(bucket.ganhos / chartMax) * 100}%` }}>
                    {bucket.ganhos > 0 && <span>{currency(bucket.ganhos)}</span>}
                  </div>
                  <div className="chart-column gasto" style={{ height: `${(bucket.gastos / chartMax) * 100}%` }}>
                    {bucket.gastos > 0 && <span>{currency(bucket.gastos)}</span>}
                  </div>
                </div>
                <strong>{bucket.label}</strong>
              </button>
            ))}
          </div>
          {selectedChartBucket && (
            <div className="chart-detail" aria-live="polite">
              <strong>{selectedChartBucket.label}</strong>
              <span>Ganhos: {currency(selectedChartBucket.ganhos)}</span>
              <span>Gastos: {currency(selectedChartBucket.gastos)}</span>
            </div>
          )}
        </div>
      </section>

      <section className="content-panel">
        <div className="section-heading">
          <div>
            <h2>Novo lancamento</h2>
            <p>Registre os custos e valores cobrados da OS ou uma receita/despesa adicional.</p>
          </div>
        </div>
        <form className="form-grid" onSubmit={submit}>
          <SelectField
            id="financeiro-tipo"
            label="Tipo de lancamento"
            value={form.tipo}
            onChange={(event) => setForm((current) => ({
              ...current,
              tipo: event.target.value,
              ordem_servico_id: '',
            }))}
          >
            <option value="ordem_servico">Lancamento de OS</option>
            <option value="receita">Receita avulsa</option>
            <option value="despesa">Despesa avulsa</option>
          </SelectField>
          <SearchableSelect
            id="financeiro-os"
            label={form.tipo === 'ordem_servico' ? 'Ordem de servico' : 'Vincular OS (opcional)'}
            value={form.ordem_servico_id}
            options={ordemOptions}
            onChange={(ordem_servico_id) => setForm((current) => ({ ...current, ordem_servico_id }))}
            placeholder="Pesquise por cliente, placa ou descricao"
            required={form.tipo === 'ordem_servico'}
          />
          <FormField
            id="financeiro-descricao"
            label="Descricao"
            value={form.descricao}
            onChange={(event) => setForm((current) => ({ ...current, descricao: event.target.value }))}
          />
          {form.tipo === 'ordem_servico' ? (
            <>
              <FormField
                id="financeiro-pecas"
                label="Custo de pecas/conserto (R$)"
                type="number"
                min="0"
                step="0.01"
                value={form.custo_pecas}
                onChange={(event) => setForm((current) => ({ ...current, custo_pecas: event.target.value }))}
              />
              <FormField
                id="financeiro-mao-obra"
                label="Valor de mao de obra (R$)"
                type="number"
                min="0"
                step="0.01"
                value={form.valor_mao_obra}
                onChange={(event) => setForm((current) => ({ ...current, valor_mao_obra: event.target.value }))}
              />
              <FormField
                id="financeiro-cobrado"
                label="Total cobrado do cliente (R$)"
                type="number"
                min="0"
                step="0.01"
                value={valorCobradoAutomatico}
                readOnly
                aria-description="Calculado automaticamente pela soma do custo de pecas e da mao de obra"
              />
            </>
          ) : (
            <FormField
              id="financeiro-avulso"
              label={form.tipo === 'receita' ? 'Valor da receita (R$)' : 'Valor da despesa (R$)'}
              type="number"
              min="0.01"
              step="0.01"
              value={form.valor_avulso}
              onChange={(event) => setForm((current) => ({ ...current, valor_avulso: event.target.value }))}
              required
            />
          )}
          <SelectField
            id="financeiro-status"
            label="Status do pagamento"
            value={form.status_pagamento}
            onChange={(event) => setForm((current) => ({
              ...current,
              status_pagamento: event.target.value as StatusPagamento,
            }))}
          >
            <option value="pendente">Pendente</option>
            <option value="pago">Pago</option>
          </SelectField>
          <FormField
            id="financeiro-data"
            label="Data do lancamento"
            type="date"
            value={form.data}
            onChange={(event) => setForm((current) => ({ ...current, data: event.target.value }))}
            required
          />
          <button className="button primary" type="submit" disabled={saving}>
            {saving ? 'Salvando...' : 'Registrar lancamento'}
          </button>
        </form>
      </section>

      <section className="content-panel">
        <div className="section-heading">
          <div>
            <h2>Historico financeiro</h2>
            <p>{lancamentos.length} lancamentos no filtro atual.</p>
          </div>
        </div>
        <div className="finance-filters">
          <FormField
            id="financeiro-mes"
            label="Mes de referencia"
            type="month"
            value={month}
            onChange={(event) => {
              setMonth(event.target.value);
              setPage(1);
            }}
          />
          <SelectField
            id="financeiro-filtro-status"
            label="Status de pagamento"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="">Todos</option>
            <option value="pendente">Pendente</option>
            <option value="pago">Pago</option>
          </SelectField>
        </div>
        <DataList
          columns={columns}
          data={currentEntries}
          getKey={(item) => item.id}
          emptyMessage="Nenhum lancamento encontrado para o periodo."
          loading={loading}
        />
        {!loading && (
          <Pagination page={currentPage} totalItems={lancamentos.length} onPageChange={setPage} />
        )}
      </section>
    </div>
  );
}
