import { Link } from 'react-router-dom';
import WorkspaceBanner from '../components/WorkspaceBanner';
import { useEffect, useState } from 'react';
import OperationalChart from '../components/OperationalChart';
import StatusBadge from '../components/StatusBadge';
import { getClientes, getOrdensServico, getVeiculos } from '../services/api';
import { supabase } from '../services/supabase';
import type { Cliente, OrdemServico, Veiculo } from '../types';

interface DashboardState {
  clientes: Cliente[];
  veiculos: Veiculo[];
  ordens: OrdemServico[];
}

const initialState: DashboardState = {
  clientes: [],
  veiculos: [],
  ordens: [],
};

export default function Dashboard() {
  const [data, setData] = useState(initialState);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatesAvailable, setUpdatesAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    let refreshTimer = 0;
    async function loadDashboard(initialLoad = false) {
      try {
        if (initialLoad) setLoading(true);
        const [clientes, veiculos, ordens] = await Promise.all([
          getClientes(),
          getVeiculos(),
          getOrdensServico(),
        ]);
        if (!active) return;
        setData({ clientes, veiculos, ordens });
        setError('');
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Erro ao carregar dashboard.');
      } finally {
        if (active && initialLoad) setLoading(false);
      }
    }

    function scheduleRefresh() {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => { void loadDashboard(); }, 300);
    }

    void loadDashboard(true);
    const channel = supabase?.channel('dashboard-operational-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'clientes' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'veiculos' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ordens_servico' }, scheduleRefresh)
      .subscribe((status) => {
        if (active) setUpdatesAvailable(status === 'SUBSCRIBED');
      });
    const fallbackInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible') void loadDashboard();
    }, 15000);

    return () => {
      active = false;
      window.clearTimeout(refreshTimer);
      window.clearInterval(fallbackInterval);
      if (channel) void supabase?.removeChannel(channel);
    };
  }, []);

  const abertas = data.ordens.filter((ordem) => ordem.status === 'aberta').length;
  const emAndamento = data.ordens.filter((ordem) =>
    ['diagnostico', 'orcamento_pendente', 'aprovada', 'em_execucao'].includes(ordem.status),
  ).length;
  const finalizadas = data.ordens.filter((ordem) => ordem.status === 'finalizada').length;

  return (
    <div className="page">
      <WorkspaceBanner section="Visão geral" title="Painel da oficina">
        <Link className="button banner-action" to="/ordens-servico">Ver ordens de serviço</Link>
      </WorkspaceBanner>

      {error && <div className="feedback error">{error}</div>}

      <section className="content-panel">
        <div className="section-heading"><div><h2>Resumo operacional</h2>
          <p>Atualização {updatesAvailable ? 'em tempo real' : 'a cada 15 segundos'}.</p></div></div>
        <div className="monthly-metrics">
          <article className="metric-card">
            <span>OS abertas</span>
            <strong>{loading ? '...' : abertas}</strong>
            <small>aguardando atendimento</small>
          </article>
          <article className="metric-card">
            <span>Em andamento</span>
            <strong>{loading ? '...' : emAndamento}</strong>
            <small>diagnóstico, orçamento ou execução</small>
          </article>
          <article className="metric-card">
            <span>Clientes</span>
            <strong>{loading ? '...' : data.clientes.length}</strong>
            <small>cadastros ativos</small>
          </article>
          <article className="metric-card">
            <span>Veículos</span>
            <strong>{loading ? '...' : data.veiculos.length}</strong>
            <small>vinculados a clientes</small>
          </article>
        </div>
        {loading ? (
          <p className="state-box">Carregando distribuição das OS…</p>
        ) : (!error || data.ordens.length > 0) && <OperationalChart orders={data.ordens} />}
      </section>

      <section className="content-panel">
        <div className="section-heading">
          <div>
            <h2>Últimas ordens</h2>
          </div>
          <span className="panel-count">{finalizadas} finalizadas</span>
        </div>

        {loading ? (
          <div className="state-box">Carregando ordens...</div>
        ) : data.ordens.length === 0 ? (
          <div className="state-box">Nenhuma ordem de serviço aberta ainda.</div>
        ) : (
          <div className="recent-list">
            {data.ordens.slice(0, 5).map((ordem) => (
              <article className="recent-item" key={ordem.id}>
                <div>
                  <strong>{ordem.clientes?.nome ?? 'Cliente não informado'}</strong>
                  <span>
                    {ordem.veiculos?.placa ?? 'Sem placa'} - {ordem.veiculos?.modelo ?? 'Veículo'}
                  </span>
                </div>
                <StatusBadge status={ordem.status} />
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
