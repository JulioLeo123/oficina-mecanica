import type {
  Cliente,
  LancamentoFinanceiro,
  OrdemServico,
  OrcamentoParaAprovacao,
  PacoteServico,
  ResumoFinanceiro,
  StatusOS,
  StatusPagamento,
  Veiculo,
  WeatherForecast,
} from '../types';
import { supabase } from './supabase';

const API_BASE_URL = import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:3001/api' : '/api');

export class ApiRequestError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const { data: { session } } = supabase
    ? await supabase.auth.getSession()
    : { data: { session: null } };
  const headers = new Headers(init?.headers);
  headers.set('Content-Type', 'application/json');
  if (session?.access_token) headers.set('Authorization', `Bearer ${session.access_token}`);

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await response.json() : null;

  if (!response.ok) {
    const message = data?.erro ?? 'Nao foi possivel concluir a operacao.';
    throw new ApiRequestError(message, response.status);
  }

  return data as T;
}

export function getClientes() {
  return request<Cliente[]>('/clientes');
}

export function criarCliente(dados: Pick<Cliente, 'nome' | 'telefone' | 'email'>) {
  return request<Cliente>('/clientes', {
    method: 'POST',
    body: JSON.stringify(dados),
  });
}

export function atualizarCliente(
  id: string | number,
  dados: Pick<Cliente, 'nome' | 'telefone' | 'email'>,
) {
  return request<Cliente>(`/clientes/${encodeURIComponent(String(id))}`, {
    method: 'PUT',
    body: JSON.stringify(dados),
  });
}

export function removerCliente(id: string | number) {
  return request<Cliente>(`/clientes/${encodeURIComponent(String(id))}`, { method: 'DELETE' });
}

export function getVeiculos(clienteId?: string | number) {
  const query = clienteId ? `?cliente_id=${encodeURIComponent(String(clienteId))}` : '';
  return request<Veiculo[]>(`/veiculos${query}`);
}

export function criarVeiculo(dados: {
  cliente_id: string;
  placa: string;
  marca: string;
  modelo: string;
  ano: number | null;
}) {
  return request<Veiculo>('/veiculos', {
    method: 'POST',
    body: JSON.stringify(dados),
  });
}

export function atualizarVeiculo(
  id: string | number,
  dados: {
    cliente_id: string;
    placa: string;
    marca: string;
    modelo: string;
    ano: number | null;
  },
) {
  return request<Veiculo>(`/veiculos/${encodeURIComponent(String(id))}`, {
    method: 'PUT',
    body: JSON.stringify(dados),
  });
}

export function removerVeiculo(id: string | number) {
  return request<Veiculo>(`/veiculos/${encodeURIComponent(String(id))}`, { method: 'DELETE' });
}

export function getPacotesServico() {
  return request<PacoteServico[]>('/pacotes-servico');
}

export function getWeatherForecast() {
  return request<WeatherForecast>('/weather/forecast');
}

export function getOrdensServico() {
  return request<OrdemServico[]>('/ordens-servico');
}

export function criarOS(dados: {
  cliente_id: string;
  veiculo_id: string;
  descricao: string;
  pacote_servico_id?: string | null;
  pacote_nome?: string | null;
  valor_estimado?: number | null;
  data_prevista_inicio?: string | null;
  data_prevista_entrega?: string | null;
  tempo_estimado_horas?: number | null;
}) {
  return request<OrdemServico>('/ordens-servico', {
    method: 'POST',
    body: JSON.stringify(dados),
  });
}

export function atualizarOS(
  id: string | number,
  dados: {
    cliente_id: string;
    veiculo_id: string;
    descricao: string;
    pacote_servico_id?: string | null;
    pacote_nome?: string | null;
    valor_estimado?: number | null;
    status: StatusOS;
    data_prevista_inicio: string | null;
    data_prevista_entrega: string | null;
    tempo_estimado_horas: number | null;
  },
) {
  return request<OrdemServico>(`/ordens-servico/${encodeURIComponent(String(id))}`, {
    method: 'PUT',
    body: JSON.stringify(dados),
  });
}

export function atualizarStatusOS(id: string | number, status: StatusOS, valorEstimado?: number) {
  return request<OrdemServico>(`/ordens-servico/${encodeURIComponent(String(id))}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, valor_estimado: valorEstimado }),
  });
}

export function gerarLinkAprovacaoOS(id: string | number) {
  return request<{ token: string; expires_at: string }>(
    `/ordens-servico/${encodeURIComponent(String(id))}/aprovacao-link`,
    { method: 'POST' },
  );
}

export function getOrcamentoPublico(token: string) {
  return request<OrcamentoParaAprovacao>(`/public/aprovacoes/${encodeURIComponent(token)}`);
}

export function responderOrcamentoPublico(
  token: string,
  decisao: 'aprovada' | 'nao_aprovada',
  comentario: string,
) {
  return request<{ id: string; status: 'aprovada' | 'nao_aprovada'; aprovacao_decidida_em: string }>(
    `/public/aprovacoes/${encodeURIComponent(token)}`,
    {
      method: 'POST',
      body: JSON.stringify({ decisao, comentario }),
    },
  );
}

export interface FiltrosFinanceiros {
  inicio?: string;
  fim?: string;
  status_pagamento?: StatusPagamento | '';
  tipo?: 'ordem_servico' | 'receita' | 'despesa' | '';
}

function queryString(filters: FiltrosFinanceiros) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const query = params.toString();
  return query ? `?${query}` : '';
}

export function getFinanceiro(filters: FiltrosFinanceiros = {}) {
  return request<LancamentoFinanceiro[]>(`/financeiro${queryString(filters)}`);
}

export function getResumoFinanceiro(filters: FiltrosFinanceiros = {}) {
  return request<ResumoFinanceiro>(`/financeiro/resumo${queryString(filters)}`);
}

export type DadosFinanceiro = Omit<LancamentoFinanceiro, 'id'>;

export function criarLancamentoFinanceiro(dados: DadosFinanceiro) {
  return request<LancamentoFinanceiro>('/financeiro', {
    method: 'POST',
    body: JSON.stringify(dados),
  });
}

export function atualizarPagamento(
  id: string,
  status_pagamento: StatusPagamento,
) {
  return request<LancamentoFinanceiro>(`/financeiro/${encodeURIComponent(id)}/pagamento`, {
    method: 'PATCH',
    body: JSON.stringify({ status_pagamento }),
  });
}

export function removerLancamentoFinanceiro(id: string) {
  return request<LancamentoFinanceiro>(`/financeiro/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
