export interface Cliente {
  id: number | string;
  nome: string;
  telefone: string;
  email?: string | null;
  criado_em?: string;
}

export interface Veiculo {
  id: number | string;
  cliente_id: number | string;
  placa: string;
  marca: string;
  modelo: string;
  ano?: number | null;
  criado_em?: string;
}

export interface PacoteServico {
  id: string;
  codigo: string;
  nome: string;
  descricao: string;
  valor_estimado: number;
  tempo_estimado_horas: number;
  demonstrativo: boolean;
}

export interface WeatherForecast {
  location: string;
  country: string;
  timezone_offset_seconds: number;
  forecast: Array<{
    at: string;
    local_at: string;
    temperature_c: number;
    description: string;
    icon: string;
    precipitation_probability: number;
  }>;
}

export const STATUS_OPTIONS = [
  'aberta',
  'diagnostico',
  'orcamento_pendente',
  'aprovada',
  'nao_aprovada',
  'em_execucao',
  'finalizada',
] as const;

export type StatusOS = (typeof STATUS_OPTIONS)[number];

export interface OrdemServico {
  id: number | string;
  cliente_id?: number | string;
  veiculo_id?: number | string;
  descricao?: string | null;
  pacote_servico_id?: string | null;
  pacote_nome?: string | null;
  valor_estimado?: number | null;
  data_prevista_inicio?: string | null;
  data_prevista_entrega?: string | null;
  tempo_estimado_horas?: number | null;
  status: StatusOS;
  criado_em: string;
  clientes?: {
    id?: number | string;
    nome: string;
    telefone?: string;
  } | null;

  veiculos?: {
    id?: number | string;
    placa: string;
    marca?: string;
    modelo: string;
  } | null;
}

export interface OrcamentoParaAprovacao {
  id: string;
  status: 'orcamento_pendente';
  descricao: string | null;
  pacote_nome: string | null;
  valor_estimado: number;
  tempo_estimado_horas: number | null;
  aprovacao_expira_em: string;
  clientes?: { nome: string } | null;
  veiculos?: { placa: string; marca: string; modelo: string } | null;
}

export type FinanceiroTipo = 'ordem_servico' | 'receita' | 'despesa';
export type StatusPagamento = 'pendente' | 'pago';

export interface LancamentoFinanceiro {
  id: string;
  ordem_servico_id: string | null;
  tipo: FinanceiroTipo;
  descricao: string | null;
  custo_pecas: number;
  valor_mao_obra: number;
  valor_cobrado: number;
  valor_sem_detalhamento?: number;
  valor_avulso: number;
  status_pagamento: StatusPagamento;
  data: string;
}

export interface ResumoFinanceiro {
  total_ganhos: number;
  total_gastos: number;
  total_mao_obra: number;
  lucro_liquido: number;
  pendente_receber: number;
}

export interface Feedback {
  type: 'success' | 'error';
  text: string;
}
