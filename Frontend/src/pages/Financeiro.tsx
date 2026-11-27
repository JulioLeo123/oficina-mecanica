import WorkspaceBanner from '../components/WorkspaceBanner';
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
  removerLancamentoFinanceiro,
} from '../services/api';
import type {
  Feedback,
  LancamentoFinanceiro,
  OrdemServico,
  StatusPagamento,
} from '../types';

const today = new Date();
const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
const initialForm = {
  tipo: 'receita',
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

function incomeOf(item: LancamentoFinanceiro) {
  return Number(item.tipo === 'ordem_servico' ? item.valor_cobrado : item.tipo === 'receita' ? item.valor_avulso : 0);
}

function costOf(item: LancamentoFinanceiro) {
  return Number(item.tipo === 'ordem_servico' ? item.custo_pecas : item.tipo === 'despesa' ? item.valor_avulso : 0);
}

function tipoLabel(tipo: LancamentoFinanceiro['tipo']) {
  if (tipo === 'ordem_servico') return 'Ordem de serviço';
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
  const [showReport, setShowReport] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [ready, setReady] = useState(false);
  const [todosLancamentos, setTodosLancamentos] = useState<LancamentoFinanceiro[]>([]);
  const [ordens, setOrdens] = useState<OrdemServico[]>([]);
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

  const monthly = todosLancamentos.filter(item => item.data.startsWith(month + '-'));
  const lancamentos = monthly.filter(item => !statusFilter || item.status_pagamento === statusFilter);
  const monthLabel = parseLocalDate(month + '-01').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const totals = monthly.reduce((sum, item) => {
    const income = Math.round(incomeOf(item) * 100);
    sum.income += income;
    sum.cost += Math.round(costOf(item) * 100);
    sum.labor += Math.round(Number(item.valor_mao_obra) * 100);
    if (item.status_pagamento === 'pendente') sum.pending += income;
    return sum;
  }, { income: 0, cost: 0, labor: 0, pending: 0 });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setReady(false);
      const [entries, ordensData] = await Promise.all([getFinanceiro(), getOrdensServico()]);
      setTodosLancamentos(entries);
      setReady(true);
      setOrdens(ordensData);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Erro ao carregar financeiro.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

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
    todosLancamentos.forEach((item) => {
      const date = parseLocalDate(item.data);
      let key: string;
      if (chartPeriod === 'dia') key = item.data;
      else if (chartPeriod === 'semana') key = dateKey(startOfWeek(date));
      else if (chartPeriod === 'mes') key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      else key = String(date.getFullYear());

      const bucket = bucketMap.get(key);
      if (!bucket) return;
      bucket.ganhos += incomeOf(item);
      bucket.gastos += costOf(item);
    });

    return buckets;
  }, [todosLancamentos, chartPeriod, chartReference]);

  const chartMax = Math.max(
    1,
    ...chartData.flatMap((bucket) => [bucket.ganhos, bucket.gastos]),
  );
  const selectedChartBucket = chartData.find((bucket) => bucket.key === selectedChartKey)
    ?? chartData[chartData.length - 1];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (form.tipo === 'ordem_servico' && !form.ordem_servico_id) {
      setFeedback({ type: 'error', text: 'Selecione uma ordem de serviço da lista.' });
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
      setMonth(form.data.slice(0, 7));
      setStatusFilter('');
      setShowForm(false);
      setForm(initialForm);
      setPage(1);
      setFeedback({ type: 'success', text: 'Lançamento financeiro registrado.' });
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
      setFeedback({ type: 'success', text: 'Lançamento removido.' });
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
      header: 'Lançamento',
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
      render: (item) => Number(item.valor_sem_detalhamento) > 0
        ? `Total da OS ${currency(item.valor_cobrado)}`
        : item.tipo === 'ordem_servico'
        ? `Peças ${currency(item.custo_pecas)} · Mão de obra ${currency(item.valor_mao_obra)} · Cobrado ${currency(item.valor_cobrado)}`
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
      header: 'Ações',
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

  const metrics = [
    ['Resultado do mês', totals.income - totals.cost],
    ['Receitas lançadas', totals.income],
    ['Peças e despesas', totals.cost],
    ['A receber', totals.pending],
  ] as const;
  const cards = <div className="monthly-metrics">{metrics.map(([label, cents]) => (
    <article className="metric-card" key={label}><span>{label}</span><strong>{ready ? currency(cents / 100) : '—'}</strong></article>
  ))}</div>;

  if (showReport) return (
    <article className="monthly-report content-panel">
      <div className="report-actions"><button className="button secondary" onClick={() => setShowReport(false)}>Voltar ao financeiro</button>
        <button className="button primary" onClick={() => window.print()}>Imprimir relatório</button></div>
      <header><p className="eyebrow">Financeiro da oficina</p><h1>Relatório mensal</h1><h2>{monthLabel}</h2></header>
      {cards}
      <p>Mão de obra lançada em OS <strong>{currency(totals.labor / 100)}</strong></p>
      <div className="report-table"><table><caption>Lançamentos do mês ({monthly.length})</caption><thead><tr>
        <th>Data</th><th>Lançamento</th><th>Pagamento</th><th>Receita</th><th>Custo</th>
      </tr></thead><tbody>{monthly.map(item => <tr key={item.id}>
        <td data-label="Data">{parseLocalDate(item.data).toLocaleDateString('pt-BR')}</td>
        <td data-label="Lançamento"><strong>{tipoLabel(item.tipo)}</strong><br/>{[item.descricao, ordensPorId.get(String(item.ordem_servico_id))?.veiculos?.placa].filter(Boolean).join(' · ')}</td>
        <td data-label="Pagamento">{item.status_pagamento === 'pago' ? 'Pago' : 'Pendente'}</td>
        <td data-label="Receita">{currency(incomeOf(item))}</td><td data-label="Custo">{currency(costOf(item))}</td>
      </tr>)}</tbody></table></div>
      {monthly.length === 0 && <p>Nenhum lançamento neste mês.</p>}
    </article>
  );

  return (
    <div className="page finance-page">
      <WorkspaceBanner section="Gestão da oficina" title="Financeiro">
        <button className="button banner-action" aria-expanded={showForm} onClick={() => setShowForm(!showForm)}>{showForm ? 'Fechar formulário' : '+ Lançamento avulso'}</button>
      </WorkspaceBanner>
      {feedback && <div className={`feedback ${feedback.type}`} role="status">{feedback.text}</div>}
      <section className="content-panel">
        <div className="section-heading finance-heading"><div><h2>Resumo mensal</h2><p>OS finalizadas entram automaticamente como valores a receber.</p></div>
          <FormField id="financeiro-mes" label="Mês de referência" type="month" value={month} onChange={event => {
            if (event.target.value) { setMonth(event.target.value); setPage(1); }
          }} /></div>
        {cards}
        <div className="report-actions"><span>Mão de obra em OS <strong>{ready ? currency(totals.labor / 100) : '—'}</strong></span>
          <button className="button secondary" disabled={!ready || loading} onClick={() => setShowReport(true)}>Gerar relatório mensal</button></div>
      </section>
      {showForm && <section className="content-panel">
        <div className="section-heading">
          <div>
            <h2>Novo lançamento</h2>
            <p>A finalização da OS gera a cobrança automaticamente. Use este formulário para valores avulsos ou para detalhar uma OS antes da finalização.</p>
          </div>
        </div>
        <form className="form-grid" onSubmit={submit}>
          <SelectField
            id="financeiro-tipo"
            label="Tipo de lançamento"
            value={form.tipo}
            onChange={(event) => setForm((current) => ({
              ...current,
              tipo: event.target.value,
              ordem_servico_id: '',
            }))}
          >
            <option value="ordem_servico">OS com peças e mão de obra</option>
            <option value="receita">Receita avulsa</option>
            <option value="despesa">Despesa avulsa</option>
          </SelectField>
          <SearchableSelect
            id="financeiro-os"
            label={form.tipo === 'ordem_servico' ? 'Ordem de serviço' : 'Vincular OS (opcional)'}
            value={form.ordem_servico_id}
            options={ordemOptions}
            onChange={(ordem_servico_id) => setForm((current) => ({ ...current, ordem_servico_id }))}
            placeholder="Pesquise por cliente, placa ou descrição"
            required={form.tipo === 'ordem_servico'}
          />
          <FormField
            id="financeiro-descricao"
            label="Descrição"
            value={form.descricao}
            onChange={(event) => setForm((current) => ({ ...current, descricao: event.target.value }))}
          />
          {form.tipo === 'ordem_servico' ? (
            <>
              <FormField
                id="financeiro-pecas"
                label="Custo de peças/conserto (R$)"
                type="number"
                min="0"
                step="0.01"
                value={form.custo_pecas}
                onChange={(event) => setForm((current) => ({ ...current, custo_pecas: event.target.value }))}
              />
              <FormField
                id="financeiro-mao-obra"
                label="Valor de mão de obra (R$)"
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
            label="Data do lançamento"
            type="date"
            value={form.data}
            onChange={(event) => setForm((current) => ({ ...current, data: event.target.value }))}
            required
          />
          <button className="button primary" type="submit" disabled={saving}>
            {saving ? 'Salvando...' : 'Registrar lançamento'}
          </button>
        </form>
      </section>}

      <section className="content-panel">
        <div className="section-heading">
          <div>
            <h2>Lançamentos do mês</h2>
            <p>{lancamentos.length} lançamentos no filtro atual.</p>
          </div>
        </div>
        <div className="finance-filters">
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
          emptyMessage="Nenhum lançamento encontrado para o período."
          loading={loading}
        />
        {!loading && (
          <Pagination page={currentPage} totalItems={lancamentos.length} onPageChange={setPage} />
        )}
      </section>
      <details className="content-panel chart-disclosure"><summary>Comparar períodos no gráfico</summary>
        <div className="section-heading">
          <div>
            <h2>Ganhos e gastos</h2>
            <p>Gráfico por período. Role horizontalmente para visualizar todas as colunas.</p>
          </div>
          <div className="chart-filters">
            <SelectField
              id="financeiro-grafico-periodo"
              label="Visualização"
              value={chartPeriod}
              onChange={(event) => setChartPeriod(event.target.value as 'dia' | 'semana' | 'mes' | 'ano')}
            >
              <option value="dia">Por dia</option>
              <option value="semana">Por semana</option>
              <option value="mes">Por mês</option>
              <option value="ano">Por ano</option>
            </SelectField>
            <FormField
              id="financeiro-grafico-data"
              label="Data de referência"
              type="date"
              value={chartReference}
              onChange={(event) => setChartReference(event.target.value)}
            />
          </div>
        </div>
        <div className="chart-scroll" aria-label="Gráfico de ganhos e gastos">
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
      </details>

    </div>
  );
}
