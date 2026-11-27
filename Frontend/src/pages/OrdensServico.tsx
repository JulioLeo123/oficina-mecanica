import { alterarStatusOrdem } from '../utils/alterarStatusOrdem';
import WorkspaceBanner from '../components/WorkspaceBanner';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import SearchableSelect from '../components/SearchableSelect';
import FormField from '../components/FormField';
import Pagination from '../components/Pagination';
import SelectField from '../components/SelectField';
import StatusBadge from '../components/StatusBadge';
import {
  criarOS,
  gerarLinkAprovacaoOS,
  getClientes,
  getOrdensServico,
  getPacotesServico,
  getVeiculos,
} from '../services/api';
import {
  STATUS_OPTIONS,
  type Cliente,
  type Feedback,
  type OrdemServico,
  type PacoteServico,
  type StatusOS,
  type Veiculo,
} from '../types';
import { formatStatus } from '../utils/status';

const initialForm = {
  cliente_id: '',
  veiculo_id: '',
  descricao: '',
  pacote_servico_id: '',
  valor_estimado: '',
  data_prevista_inicio: '',
  data_prevista_entrega: '',
  tempo_estimado_horas: '',
};

const activeStatuses = STATUS_OPTIONS.filter((status) => status !== 'finalizada');
const now = new Date();
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

function dataPrevistaLabel(date?: string | null) {
  return date ? new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR') : 'Nao definida';
}

function scheduleClass(ordem: OrdemServico) {
  if (ordem.data_prevista_entrega && ordem.data_prevista_entrega < today) return 'overdue';
  if (ordem.data_prevista_entrega === today) return 'due-today';
  return '';
}

export default function OrdensServico() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [pacotes, setPacotes] = useState<PacoteServico[]>([]);
  const [ordens, setOrdens] = useState<OrdemServico[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | number | null>(null);
  const [approvalLink, setApprovalLink] = useState<{ orderId: string | number; url: string } | null>(null);
  const [copyFeedback, setCopyFeedback] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function loadData() {
    try {
      setLoading(true);
      const [clientesData, veiculosData, ordensData, pacotesData] = await Promise.all([
        getClientes(),
        getVeiculos(),
        getOrdensServico(),
        getPacotesServico(),
      ]);
      setClientes(clientesData);
      setVeiculos(veiculosData);
      setOrdens(ordensData);
      setPacotes(pacotesData);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao carregar ordens de servico.',
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(loadData);
  }, []);

  const veiculosDoCliente = useMemo(
    () => veiculos.filter((veiculo) => String(veiculo.cliente_id) === form.cliente_id),
    [form.cliente_id, veiculos],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      setSaving(true);
      await criarOS({
        cliente_id: form.cliente_id,
        veiculo_id: form.veiculo_id,
        descricao: form.descricao,
        pacote_servico_id: form.pacote_servico_id || null,
        valor_estimado: form.valor_estimado ? Number(form.valor_estimado) : null,
        data_prevista_inicio: form.data_prevista_inicio || null,
        data_prevista_entrega: form.data_prevista_entrega || null,
        tempo_estimado_horas: form.tempo_estimado_horas
          ? Number(form.tempo_estimado_horas)
          : null,
      });
      setForm(initialForm);
      setShowForm(false);
      setFeedback({ type: 'success', text: 'Ordem de serviço aberta com sucesso.' });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao abrir ordem de servico.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(ordem: OrdemServico, status: StatusOS) {
    try {
      setUpdatingId(ordem.id);
      if (!await alterarStatusOrdem(ordem, status)) return;
      setApprovalLink(null);
      setCopyFeedback('');
      setFeedback({ type: 'success', text: 'Status da OS atualizado.' });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao atualizar status.',
      });
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleGenerateApprovalLink(ordem: OrdemServico) {
    try {
      const { token } = await gerarLinkAprovacaoOS(ordem.id);
      setApprovalLink({
        orderId: ordem.id,
        url: `${window.location.origin}/aprovar/${token}`,
      });
      setCopyFeedback('Link gerado. Compartilhe com o cliente.');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao gerar link de aprovacao.',
      });
    }
  }

  async function handleCopyApprovalLink() {
    try {
      if (!approvalLink) return;
      await navigator.clipboard.writeText(approvalLink.url);
      setCopyFeedback('Link copiado para a area de transferencia.');
    } catch {
      setCopyFeedback('Nao foi possivel copiar automaticamente. Selecione e copie o link exibido.');
    }
  }

  const ordensPorStatus = useMemo(
    () =>
      activeStatuses.map((status) => ({
        status,
        ordens: ordens.filter((ordem) => ordem.status === status),
      })),
    [ordens],
  );

  const ordensFinalizadas = useMemo(() => {
    const query = search.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return ordens.filter((ordem) => {
      if (ordem.status !== 'finalizada') return false;
      const searchable = [
        ordem.clientes?.nome,
        ordem.veiculos?.placa,
        ordem.veiculos?.marca,
        ordem.veiculos?.modelo,
        ordem.descricao,
      ].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      return searchable.includes(query);
    });
  }, [ordens, search]);
  const currentPage = Math.min(page, Math.max(1, Math.ceil(ordensFinalizadas.length / 20)));
  const finalizadasPaginadas = ordensFinalizadas.slice((currentPage - 1) * 20, currentPage * 20);

  return (
    <div className="page">
      <WorkspaceBanner section="Atendimento" title="Ordens de serviço">
        <button className="button banner-action" aria-expanded={showForm} onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Fechar formulário' : '+ Nova OS'}
        </button>
      </WorkspaceBanner>
      {feedback && <div role="status" className={`feedback ${feedback.type}`}>{feedback.text}</div>}
      {showForm && <section className="content-panel">
        <h2>Abrir ordem de serviço</h2>
        <form className="order-form" onSubmit={handleSubmit}>
          <div className="order-fields">
          <SearchableSelect id="os-cliente" label="Cliente" placeholder="Buscar por nome ou telefone"
            value={form.cliente_id} options={clientes.map(item => ({ value: String(item.id), label: [item.nome, item.telefone].filter(Boolean).join(' · ') }))}
            onChange={cliente_id => {
              const vehicles = veiculos.filter(item => String(item.cliente_id) === cliente_id);
              setForm(current => ({ ...current, cliente_id, veiculo_id: vehicles.length === 1 ? String(vehicles[0].id) : '' }));
            }} required />
          <SelectField
            id="os-veiculo"
            label="Veículo"
            value={form.veiculo_id}
            onChange={(event) =>
              setForm((current) => ({ ...current, veiculo_id: event.target.value }))
            }
            disabled={!form.cliente_id}
            required
          >
            <option value="">Selecione o veículo</option>
            {veiculosDoCliente.map((veiculo) => (
              <option key={veiculo.id} value={veiculo.id}>
                {veiculo.placa} - {veiculo.modelo}
              </option>
            ))}
          </SelectField>
          <FormField
            id="os-descricao"
            label="Descrição do serviço"
            textarea
            value={form.descricao}
            onChange={(event) =>
              setForm((current) => ({ ...current, descricao: event.target.value }))
            }
          />
          </div>
          {!loading && clientes.length === 0 && <Link className="form-link" to="/clientes">Cadastrar o primeiro cliente</Link>}
          {form.cliente_id && !veiculosDoCliente.length && <Link className="form-link" to="/veiculos">Cadastrar veículo para este cliente</Link>}
          <details className="optional-fields"><summary>Orçamento e agendamento <small>Opcional</small></summary>
            <div className="form-grid">
          <SelectField
            id="os-pacote"
            label="Pacote de serviço (opcional)"
            value={form.pacote_servico_id}
            onChange={(event) => {
              const pacoteId = event.target.value;
              const pacote = pacotes.find((item) => item.id === pacoteId);
              setForm((current) => ({
                ...current,
                pacote_servico_id: pacoteId,
                valor_estimado: pacote ? String(pacote.valor_estimado) : '',
                tempo_estimado_horas: pacote ? String(pacote.tempo_estimado_horas) : '',
              }));
            }}
          >
            <option value="">Sem pacote</option>
            {pacotes.map((pacote) => (
              <option key={pacote.id} value={pacote.id}>
                {pacote.nome} — {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(pacote.valor_estimado)} · {pacote.tempo_estimado_horas} h
              </option>
            ))}
          </SelectField>
          <FormField
            id="os-valor-estimado"
            label="Valor estimado (R$)"
            type="number"
            min="0"
            step="0.01"
            value={form.valor_estimado}
            onChange={(event) =>
              setForm((current) => ({ ...current, valor_estimado: event.target.value }))
            }
          />
          <FormField
            id="os-data-inicio"
            label="Previsão de início"
            type="date"
            value={form.data_prevista_inicio}
            onChange={(event) =>
              setForm((current) => ({ ...current, data_prevista_inicio: event.target.value }))
            }
          />
          <FormField
            id="os-data-entrega"
            label="Previsão de entrega"
            type="date"
            value={form.data_prevista_entrega}
            min={form.data_prevista_inicio || undefined}
            onChange={(event) =>
              setForm((current) => ({ ...current, data_prevista_entrega: event.target.value }))
            }
          />
          <FormField
            id="os-tempo-estimado"
            label="Tempo estimado (horas)"
            type="number"
            min="0.1"
            step="0.1"
            value={form.tempo_estimado_horas}
            onChange={(event) =>
              setForm((current) => ({ ...current, tempo_estimado_horas: event.target.value }))
            }
          />
          </div></details>
          <button className="button primary" type="submit" disabled={saving || !form.veiculo_id}>
            {saving ? 'Abrindo...' : 'Abrir OS'}
          </button>
        </form>
      </section>}

      <section className="content-panel">
        <div className="section-heading">
          <div>
            <h2>Ordens em andamento</h2>
            <p>Ordens finalizadas ficam na lista abaixo; previsoes tambem aparecem no calendario.</p>
          </div>
          <span className="panel-count">
            {ordens.filter((ordem) => ordem.status !== 'finalizada').length} ativas
          </span>
        </div>

        {loading ? (
          <div className="state-box">Carregando ordens de servico...</div>
        ) : (
          <div className="kanban">
            {ordensPorStatus.map((column) => (
              <div className="kanban-column" key={column.status}>
                <div className="kanban-title">
                  <StatusBadge status={column.status} />
                  <span>{column.ordens.length}</span>
                </div>
                <div className="kanban-list">
                  {column.ordens.length === 0 ? (
                    <div className="empty-column">Sem OS neste status.</div>
                  ) : (
                    column.ordens.map((ordem) => (
                      <article className={`order-card ${scheduleClass(ordem)}`} key={ordem.id}>
                        <strong>{ordem.clientes?.nome ?? 'Cliente não informado'}</strong>
                        <span>
                          {ordem.veiculos?.placa ?? 'Sem placa'} -{' '}
                          {ordem.veiculos?.marca ?? ''} {ordem.veiculos?.modelo ?? 'Veículo'}
                        </span>
                        {ordem.descricao && <p>{ordem.descricao}</p>}
                        <small>
                          Inicio: {dataPrevistaLabel(ordem.data_prevista_inicio)} · Entrega:{' '}
                          {dataPrevistaLabel(ordem.data_prevista_entrega)}
                        </small>
                        {ordem.tempo_estimado_horas && (
                          <small>Estimativa: {ordem.tempo_estimado_horas} horas</small>
                        )}
                        {ordem.status === 'orcamento_pendente' && ordem.valor_estimado !== null && (
                          <button
                            className="button secondary"
                            type="button"
                            onClick={() => { void handleGenerateApprovalLink(ordem); }}
                          >
                            Gerar link de aprovacao
                          </button>
                        )}
                        {approvalLink?.orderId === ordem.id && (
                          <div className="approval-link-box">
                            <label htmlFor="approval-link">Link para o cliente</label>
                            <input id="approval-link" readOnly value={approvalLink.url} onFocus={(event) => event.currentTarget.select()} />
                            <button className="button secondary" type="button" onClick={() => { void handleCopyApprovalLink(); }}>
                              Copiar link
                            </button>
                            <small role="status">{copyFeedback}</small>
                          </div>
                        )}
                        <SelectField
                          id={`status-${ordem.id}`}
                          label="Atualizar status"
                          value={ordem.status}
                          disabled={updatingId === ordem.id}
                          onChange={(event) =>
                            handleStatusChange(ordem, event.target.value as StatusOS)
                          }
                        >
                          {STATUS_OPTIONS.map((status) => (
                            <option key={status} value={status}>{formatStatus(status)}</option>
                          ))}
                        </SelectField>
                      </article>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="content-panel">
        <div className="section-heading">
          <div>
            <h2>Ordens finalizadas</h2>
            <p>Pesquise por cliente, placa, modelo ou descricao.</p>
          </div>
          <span className="panel-count">{ordensFinalizadas.length} registros</span>
        </div>
        <FormField
          id="busca-os-finalizada"
          label="Pesquisar ordens finalizadas"
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Nome do cliente, placa, veiculo ou descricao"
        />
        {loading ? (
          <div className="state-box">Carregando ordens finalizadas...</div>
        ) : finalizadasPaginadas.length === 0 ? (
          <div className="state-box">Nenhuma ordem finalizada encontrada.</div>
        ) : (
          <div className="recent-list">
            {finalizadasPaginadas.map((ordem) => (
              <article className="recent-item" key={ordem.id}>
                <div>
                  <strong>{ordem.clientes?.nome ?? 'Cliente não informado'}</strong>
                  <span>
                    {ordem.veiculos?.placa ?? 'Sem placa'} - {ordem.veiculos?.modelo ?? 'Veículo'}
                  </span>
                  <span>{ordem.descricao || 'Sem descricao'}</span>
                </div>
                <StatusBadge status="finalizada" />
              </article>
            ))}
          </div>
        )}
        {!loading && (
          <Pagination
            page={currentPage}
            totalItems={ordensFinalizadas.length}
            onPageChange={setPage}
          />
        )}
      </section>
    </div>
  );
}
