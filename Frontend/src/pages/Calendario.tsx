import { alterarStatusOrdem } from '../utils/alterarStatusOrdem';
import WorkspaceBanner from '../components/WorkspaceBanner';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import FormField from '../components/FormField';
import SelectField from '../components/SelectField';
import StatusBadge from '../components/StatusBadge';
import {
  atualizarOS,
  getOrdensServico,
} from '../services/api';
import { STATUS_OPTIONS, type Feedback, type OrdemServico, type StatusOS } from '../types';
import { formatStatus } from '../utils/status';

const weekdays = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab', 'Dom'];
const today = new Date();
const todayKey = toDateKey(today);

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDate(value?: string | null) {
  return value
    ? new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR')
    : 'Nao definida';
}

function AppointmentCard({
  ordem,
  onSaved,
  onStatusChanged,
}: {
  ordem: OrdemServico;
  onSaved: (message: string) => void;
  onStatusChanged: (ordem: OrdemServico, status: StatusOS) => Promise<void>;
}) {
  const [saving, setSaving] = useState(false);
  const overdue = Boolean(
    ordem.data_prevista_entrega
      && ordem.data_prevista_entrega < todayKey
      && ordem.status !== 'finalizada',
  );
  const dueToday = ordem.data_prevista_entrega === todayKey && ordem.status !== 'finalizada';

  async function saveSchedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ordem.cliente_id || !ordem.veiculo_id) return;
    const formData = new FormData(event.currentTarget);
    try {
      setSaving(true);
      await atualizarOS(ordem.id, {
        cliente_id: String(ordem.cliente_id),
        veiculo_id: String(ordem.veiculo_id),
        descricao: ordem.descricao ?? '',
        pacote_servico_id: ordem.pacote_servico_id ?? null,
        pacote_nome: ordem.pacote_nome ?? null,
        valor_estimado: ordem.valor_estimado ?? null,
        status: ordem.status,
        data_prevista_inicio: String(formData.get('inicio') || '') || null,
        data_prevista_entrega: String(formData.get('entrega') || '') || null,
        tempo_estimado_horas: formData.get('horas')
          ? Number(formData.get('horas'))
          : null,
      });
      onSaved('Previsao da OS atualizada.');
    } catch (error) {
      onSaved(error instanceof Error ? `Erro: ${error.message}` : 'Erro ao atualizar previsao.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className={`schedule-card ${overdue ? 'overdue' : dueToday ? 'due-today' : ''}`}>
      <div className="schedule-card-heading">
        <div>
          <strong>{ordem.clientes?.nome ?? 'Cliente não informado'}</strong>
          <div className="schedule-vehicle">
            {ordem.veiculos?.placa ?? 'Sem placa'} - {ordem.veiculos?.marca ?? ''}{' '}
            {ordem.veiculos?.modelo ?? 'Veículo'}
          </div>
        </div>
        <StatusBadge status={ordem.status} />
      </div>
      {ordem.descricao && <p>{ordem.descricao}</p>}
      <div className="schedule-dates">
        <span>Inicio previsto: {formatDate(ordem.data_prevista_inicio)}</span>
        <span>Entrega prevista: {formatDate(ordem.data_prevista_entrega)}</span>
        <span>Estimativa: {ordem.tempo_estimado_horas ?? 'Nao definida'} h</span>
      </div>
      {overdue && <strong className="schedule-alert">Entrega prevista atrasada</strong>}
      {dueToday && <strong className="schedule-alert today">Entrega prevista para hoje</strong>}
      <form className="schedule-fields" onSubmit={saveSchedule}>
        <FormField
          id={`inicio-${ordem.id}`}
          name="inicio"
          label="Inicio"
          type="date"
          defaultValue={ordem.data_prevista_inicio ?? ''}
        />
        <FormField
          id={`entrega-${ordem.id}`}
          name="entrega"
          label="Entrega"
          type="date"
          defaultValue={ordem.data_prevista_entrega ?? ''}
        />
        <FormField
          id={`horas-${ordem.id}`}
          name="horas"
          label="Horas"
          type="number"
          min="0.1"
          step="0.1"
          defaultValue={ordem.tempo_estimado_horas ?? ''}
        />
        <button className="button primary" type="submit" disabled={saving}>
          {saving ? 'Salvando...' : 'Salvar previsao'}
        </button>
      </form>
      <SelectField
        id={`calendario-status-${ordem.id}`}
        label="Atualizar status"
        value={ordem.status}
        onChange={(event) => {
          void onStatusChanged(ordem, event.target.value as StatusOS);
        }}
      >
        {STATUS_OPTIONS.map((status) => (
          <option key={status} value={status}>{formatStatus(status)}</option>
        ))}
      </SelectField>
    </article>
  );
}

export default function Calendario() {
  const [ordens, setOrdens] = useState<OrdemServico[]>([]);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDay, setSelectedDay] = useState(todayKey);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function loadOrders() {
    try {
      setLoading(true);
      setOrdens(await getOrdensServico());
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Erro ao carregar calendario.',
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(loadOrders);
  }, []);

  const visibleOrders = useMemo(() => {
    const query = search.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return ordens.filter((ordem) => {
      if (statusFilter && ordem.status !== statusFilter) return false;
      const text = [
        ordem.clientes?.nome,
        ordem.veiculos?.placa,
        ordem.veiculos?.marca,
        ordem.veiculos?.modelo,
        ordem.descricao,
      ].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      return text.includes(query);
    });
  }, [ordens, search, statusFilter]);

  const days = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7;
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const cellCount = Math.ceil((offset + count) / 7) * 7;
    return Array.from({ length: cellCount }, (_, index) => {
      const date = new Date(month.getFullYear(), month.getMonth(), index - offset + 1);
      const key = toDateKey(date);
      const scheduled = visibleOrders.filter(
        (ordem) => ordem.data_prevista_inicio === key || ordem.data_prevista_entrega === key,
      );
      return { date, key, scheduled };
    });
  }, [month, visibleOrders]);

  const selectedOrders = useMemo(
    () => visibleOrders.filter(
      (ordem) => ordem.data_prevista_inicio === selectedDay
        || ordem.data_prevista_entrega === selectedDay,
    ),
    [selectedDay, visibleOrders],
  );

  function navigateMonth(offset: number) {
    const next = new Date(month.getFullYear(), month.getMonth() + offset, 1);
    setMonth(next);
    setSelectedDay(toDateKey(next));
  }

  async function changeStatus(ordem: OrdemServico, status: StatusOS) {
    try {
      if (!await alterarStatusOrdem(ordem, status)) return;
      setFeedback({ type: 'success', text: 'Status da OS atualizado.' });
      await loadOrders();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Erro ao atualizar status.',
      });
    }
  }

  return (
    <div className="page">
      <WorkspaceBanner section="Agenda da oficina" title="Calendário">
        <button type="button" className="button banner-action" onClick={() => {
          setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
          setSelectedDay(todayKey);
        }}>Ir para hoje</button>
      </WorkspaceBanner>

      {feedback && (
        <div className={`feedback ${feedback.type}`} role="status">{feedback.text}</div>
      )}



      <section className="content-panel">
        <div className="section-heading">
          <div>
            <h2>Agenda mensal</h2>
            <p>Os dias marcados têm início ou entrega de OS.</p>
          </div>
          <div className="calendar-toolbar">
            <button
              type="button"
              className="pagination-button"
              aria-label="Mês anterior"
              onClick={() => navigateMonth(-1)}
            >
              Anterior
            </button>
            <strong>
              {month.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
            </strong>
            <button
              type="button"
              className="pagination-button"
              aria-label="Próximo mês"
              onClick={() => navigateMonth(1)}
            >
              Próximo
            </button>
          </div>
        </div>

        <div className="finance-filters">
          <SelectField
            id="calendario-filtro-status"
            label="Filtrar por status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="">Todos os status</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>{formatStatus(status)}</option>
            ))}
          </SelectField>
          <FormField
            id="calendario-busca"
            label="Buscar cliente ou placa"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        {loading ? (
          <div className="state-box">Carregando calendario...</div>
        ) : (
          <div className="calendar-month">
            {weekdays.map((day) => <div key={day} className="calendar-weekday">{day}</div>)}
            {days.map(({ date, key, scheduled }) => (
              <button
                type="button"
                key={key}
                className={`calendar-day ${key === selectedDay ? 'selected' : ''} ${
                  date.getMonth() !== month.getMonth() ? 'outside-month' : ''
                } ${scheduled.length > 0 ? 'has-orders' : ''}`}
                aria-pressed={key === selectedDay}
                onClick={() => setSelectedDay(key)}
              >
                <span className="calendar-day-number">{date.getDate()}</span>
                {scheduled.length > 0 && (
                  <span className="calendar-day-count">{scheduled.length} OS</span>
                )}
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="content-panel">
        <div className="section-heading">
          <div>
            <h2>Agendamentos de {formatDate(selectedDay)}</h2>
            <p>Ajuste as previsoes ou o status diretamente pela agenda.</p>
          </div>
          <span className="panel-count">{selectedOrders.length} OS</span>
        </div>
        {loading ? (
          <div className="state-box">Carregando agendamentos...</div>
        ) : selectedOrders.length === 0 ? (
          <div className="state-box">Nenhuma ordem prevista para este dia.</div>
        ) : (
          <div className="schedule-list">
            {selectedOrders.map((ordem) => (
              <AppointmentCard
                key={`${ordem.id}-${ordem.data_prevista_inicio}-${ordem.data_prevista_entrega}-${ordem.tempo_estimado_horas}`}
                ordem={ordem}
                onSaved={(text) => {
                  setFeedback({ type: text.startsWith('Erro:') ? 'error' : 'success', text });
                  if (!text.startsWith('Erro:')) void loadOrders();
                }}
                onStatusChanged={changeStatus}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
