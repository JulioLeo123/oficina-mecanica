import type { StatusOS } from '../types';

const labels: Record<StatusOS, string> = {
  aberta: 'Aberta',
  diagnostico: 'Diagnóstico',
  orcamento_pendente: 'Orçamento pendente',
  aprovada: 'Aprovada',
  nao_aprovada: 'Não aprovada',
  em_execucao: 'Em execução',
  finalizada: 'Finalizada',
};

export function formatStatus(status: StatusOS) {
  return labels[status];
}
