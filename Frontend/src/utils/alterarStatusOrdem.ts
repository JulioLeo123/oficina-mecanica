import { ApiRequestError, atualizarStatusOS } from '../services/api';
import type { OrdemServico, StatusOS } from '../types';

export async function alterarStatusOrdem(ordem: OrdemServico, status: StatusOS) {
  try {
    await atualizarStatusOS(ordem.id, status);
    return true;
  } catch (error) {
    if (status !== 'finalizada' || !(error instanceof ApiRequestError) || error.status !== 422) throw error;
  }
  const input = window.prompt('Qual é o valor total desta OS em reais? Para serviço sem cobrança, informe 0.');
  if (input === null) return false;
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(input.trim())) {
    throw new Error('Informe o valor em reais, por exemplo 180,50.');
  }
  await atualizarStatusOS(ordem.id, status, Number(input.trim().replace(',', '.')));
  return true;
}
