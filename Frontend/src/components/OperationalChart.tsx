import { useState } from 'react';
import { STATUS_OPTIONS, type OrdemServico, type StatusOS } from '../types';
import { formatStatus } from '../utils/status';
import './OperationalChart.css';

const colors: Record<StatusOS, string> = {
  aberta: '#3681b4',
  diagnostico: '#8071bc',
  orcamento_pendente: '#d49738',
  aprovada: '#62aa99',
  nao_aprovada: '#cc7367',
  em_execucao: '#327b80',
  finalizada: '#214c68',
};

const periods = [
  { days: 0, label: 'Todas' },
  { days: 30, label: '30 dias' },
  { days: 7, label: '7 dias' },
];

export default function OperationalChart({ orders }: { orders: OrdemServico[] }) {
  const [days, setDays] = useState(0);
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - days + 1);
  const counts = new Map<StatusOS, number>();
  let total = 0;
  for (const order of orders) {
    if (days && !(Date.parse(order.criado_em) >= start.getTime())) continue;
    counts.set(order.status, (counts.get(order.status) ?? 0) + 1);
    total++;
  }

  let cumulative = 0;
  const segments = STATUS_OPTIONS.flatMap(status => {
    const count = counts.get(status) ?? 0;
    if (!count) return [];
    const from = cumulative;
    cumulative += count;
    return [`${colors[status]} ${100 * from / total}% ${100 * cumulative / total}%`];
  });

  return (
    <section className="operational-chart" aria-labelledby="status-chart-title">
      <div className="section-heading">
        <div>
          <h2 id="status-chart-title">Ordens por etapa</h2>
          <p>Status atual das OS por período de abertura.</p>
        </div>
        <div className="chart-periods" role="group" aria-label="Período de abertura das OS">
          {periods.map(period => (
            <button type="button" key={period.days} aria-pressed={days === period.days}
              onClick={() => setDays(period.days)}>{period.label}</button>
          ))}
        </div>
      </div>
      <div className="status-breakdown">
        <div className="status-chart-plot">
          <div className="status-ring" aria-hidden="true"
            style={{ background: total ? `conic-gradient(${segments.join(', ')})` : undefined }}>
            <div className="status-ring-center"><strong>{total}</strong><span>{total === 1 ? 'ordem' : 'ordens'}</span></div>
          </div>
        </div>
        <div>
          <p className="chart-total" aria-live="polite">{total ? `${total} OS no período` : 'Nenhuma OS no período'}</p>
          <ul className="status-distribution">
            {STATUS_OPTIONS.map(status => {
              const count = counts.get(status) ?? 0;
              const percent = total ? count / total : 0;
              return (
                <li key={status}>
                  <i aria-hidden="true" style={{ background: colors[status] }} />
                  <span>{formatStatus(status)}</span>
                  <strong>{count}</strong>
                  <small>{percent.toLocaleString('pt-BR', { style: 'percent', maximumFractionDigits: 1 })}</small>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
