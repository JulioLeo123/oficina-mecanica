import { useEffect, useMemo, useState, type FormEvent } from 'react';
import FormField from '../components/FormField';
import SelectField from '../components/SelectField';
import StatusBadge from '../components/StatusBadge';
import {
  atualizarOS,
  atualizarStatusOS,
  getOrdensServico,
  getWeatherForecast,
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
          <strong>{ordem.clientes?.nome ?? 'Cliente nao informado'}</strong>
          <div className="schedule-vehicle">
            {ordem.veiculos?.placa ?? 'Sem placa'} - {ordem.veiculos?.marca ?? ''}{' '}
            {ordem.veiculos?.modelo ?? 'Veiculo'}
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
  const [weather, setWeather] = useState<Awaited<ReturnType<typeof getWeatherForecast>> | null>(null);
  const [weatherError, setWeatherError] = useState('');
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

  useEffect(() => {
    void getWeatherForecast()
      .then(setWeather)
      .catch((error: unknown) => {
        setWeatherError(error instanceof Error ? error.message : 'Nao foi possivel carregar a previsao do tempo.');
      });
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
      await atualizarStatusOS(ordem.id, status);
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
      <section className="page-header">
        <p className="eyebrow">Agenda da oficina</p>
        <h1>Calendario e Cronograma</h1>
        <p>Consulte previsoes de inicio e entrega registradas nas ordens de servico.</p>
      </section>

      {feedback && (
        <div className={`feedback ${feedback.type}`} role="status">{feedback.text}</div>
      )}

      <section className="content-panel weather-panel">
        <div className="section-heading">
          <div>
            <h2>Previsao do tempo</h2>
            <p>{weather ? `${weather.location}, ${weather.country} · OpenWeather · proximos dias` : 'Clima da oficina'}</p>
          </div>
        </div>
        {weatherError ? (
          <div className="feedback error" role="status">{weatherError}</div>
        ) : !weather ? (
          <div className="state-box">Carregando previsao do tempo...</div>
        ) : (
          <div className="weather-forecast">
            {weather.forecast
              .filter((item) => item.local_at.includes('12:00:00'))
              .slice(0, 5)
              .map((item) => (
                <article className="weather-day" key={item.at}>
                  <strong>{new Date(item.local_at.replace(' ', 'T')).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })}</strong>
                  <span className="weather-temperature">{Math.round(item.temperature_c)} °C</span>
                  <span>{item.description}</span>
                  <small>Chuva: {item.precipitation_probability}%</small>
                </article>
              ))}
          </div>
        )}
      </section>

      <section className="content-panel">
        <div className="section-heading">
          <div>
            <h2>Agenda mensal</h2>
            <p>Os dias com pontos incluem inicio previsto ou entrega prevista.</p>
          </div>
          <div className="calendar-toolbar">
            <button
              type="button"
              className="pagination-button"
              aria-label="Mes anterior"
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
              aria-label="Proximo mes"
              onClick={() => navigateMonth(1)}
            >
              Proximo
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
