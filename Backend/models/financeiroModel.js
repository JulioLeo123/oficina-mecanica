const { createFinanceiroDao } = require('../dao/financeiroDao');
const {
  ApiError,
  assertObject,
  requiredText,
  validateId,
  optionalDate,
  optionalText,
  nonNegativeAmount,
  requireFound,
} = require('./validation');

const tiposValidos = ['ordem_servico', 'receita', 'despesa'];
const statusPagamentoValidos = ['pendente', 'pago'];
let dao;

function getDao() {
  if (!dao) throw new Error('DAO financeiro não foi configurado.');
  return dao;
}

function setSupabase(supabase) {
  dao = createFinanceiroDao(supabase);
}

function validarFiltros(input = {}) {
  const filters = {
    inicio: optionalDate(input.inicio, 'inicio'),
    fim: optionalDate(input.fim, 'fim'),
    status_pagamento: input.status_pagamento || null,
    tipo: input.tipo || null,
  };
  if (filters.inicio && filters.fim && filters.inicio > filters.fim) {
    throw new ApiError('inicio não pode ser posterior a fim.');
  }
  if (filters.status_pagamento && !statusPagamentoValidos.includes(filters.status_pagamento)) {
    throw new ApiError('status_pagamento inválido.');
  }
  if (filters.tipo && !tiposValidos.includes(filters.tipo)) {
    throw new ApiError('tipo inválido.');
  }
  return filters;
}

function dadosLancamento(input, { updating = false } = {}) {
  const body = assertObject(input);
  const tipo = requiredText(body.tipo, 'tipo');
  if (!tiposValidos.includes(tipo)) throw new ApiError('tipo inválido.');

  const statusPagamento = body.status_pagamento === undefined && !updating
    ? 'pendente'
    : requiredText(body.status_pagamento, 'status_pagamento');
  if (!statusPagamentoValidos.includes(statusPagamento)) {
    throw new ApiError('status_pagamento inválido.');
  }

  const ordemServicoId = body.ordem_servico_id
    ? validateId(body.ordem_servico_id)
    : null;
  const custoPecas = nonNegativeAmount(body.custo_pecas, 'custo_pecas');
  const valorMaoObra = nonNegativeAmount(body.valor_mao_obra, 'valor_mao_obra');
  const valorCobradoInformado = nonNegativeAmount(body.valor_cobrado, 'valor_cobrado');
  const valorAvulso = nonNegativeAmount(body.valor_avulso, 'valor_avulso');

  if (tipo === 'ordem_servico') {
    if (!ordemServicoId) throw new ApiError('ordem_servico_id é obrigatório para lançamentos de OS.');
    if (valorAvulso !== 0) throw new ApiError('valor_avulso só pode ser usado em lançamentos avulsos.');
    if (custoPecas + valorMaoObra === 0) {
      throw new ApiError('Informe ao menos um valor para o lançamento da OS.');
    }
  } else {
    if (custoPecas !== 0 || valorMaoObra !== 0 || valorCobradoInformado !== 0) {
      throw new ApiError('Lançamentos avulsos devem usar somente valor_avulso.');
    }
    if (valorAvulso <= 0) throw new ApiError('valor_avulso deve ser maior que zero.');
  }

  const valorCobrado = tipo === 'ordem_servico'
    ? Math.round((custoPecas + valorMaoObra) * 100) / 100
    : 0;
  const data = optionalDate(body.data, 'data');
  const lancamento = {
    ordem_servico_id: ordemServicoId,
    tipo,
    descricao: optionalText(body.descricao, 'descricao'),
    custo_pecas: custoPecas,
    valor_mao_obra: valorMaoObra,
    valor_cobrado: valorCobrado,
    valor_avulso: valorAvulso,
    status_pagamento: statusPagamento,
  };
  if (data) lancamento.data = data;
  return lancamento;
}

function list(input) {
  return getDao().findAll(validarFiltros(input));
}

async function findById(id) {
  return requireFound(getDao().findById(validateId(id)), 'Lançamento financeiro');
}

async function create(input) {
  const lancamento = dadosLancamento(input);
  if (lancamento.tipo === 'ordem_servico') {
    const lancamentos = await getDao().findAll({});
    const jaLancada = lancamentos.some((item) =>
      item.tipo === 'ordem_servico'
      && item.ordem_servico_id === lancamento.ordem_servico_id
    );
    if (jaLancada) {
      throw new ApiError('Esta ordem de serviço já possui um lançamento financeiro.', 409);
    }
  }
  return getDao().create(lancamento);
}

async function update(id, input) {
  const lancamentoId = validateId(id);
  const lancamento = dadosLancamento(input, { updating: true });
  if (lancamento.tipo === 'ordem_servico') {
    const lancamentos = await getDao().findAll({});
    const jaLancada = lancamentos.some((item) =>
      item.id !== lancamentoId
      && item.tipo === 'ordem_servico'
      && item.ordem_servico_id === lancamento.ordem_servico_id
    );
    if (jaLancada) {
      throw new ApiError('Esta ordem de serviço já possui um lançamento financeiro.', 409);
    }
  }
  return requireFound(getDao().update(lancamentoId, { ...lancamento, valor_sem_detalhamento: 0 }), 'Lançamento financeiro');
}

async function updatePayment(id, input) {
  const body = assertObject(input);
  const status = requiredText(body.status_pagamento, 'status_pagamento');
  if (!statusPagamentoValidos.includes(status)) throw new ApiError('status_pagamento inválido.');
  return requireFound(
    getDao().updatePayment(validateId(id), status),
    'Lançamento financeiro'
  );
}

async function remove(id) {
  return requireFound(getDao().remove(validateId(id)), 'Lançamento financeiro');
}

async function summary(input) {
  const lancamentos = await getDao().findAll(validarFiltros(input));
  const toCents = (value) => Math.round(Number(value) * 100);
  const resumo = lancamentos.reduce((totals, lancamento) => {
    const receita = lancamento.tipo === 'ordem_servico'
      ? toCents(lancamento.valor_cobrado)
      : lancamento.tipo === 'receita'
        ? toCents(lancamento.valor_avulso)
        : 0;
    const gasto = lancamento.tipo === 'ordem_servico'
      ? toCents(lancamento.custo_pecas)
      : lancamento.tipo === 'despesa'
        ? toCents(lancamento.valor_avulso)
        : 0;
    totals.ganhos += receita;
    totals.gastos += gasto;
    if (lancamento.tipo === 'ordem_servico') {
      totals.mao_obra += toCents(lancamento.valor_mao_obra);
    }
    if (lancamento.status_pagamento === 'pendente') totals.pendente_receber += receita;
    return totals;
  }, { ganhos: 0, gastos: 0, mao_obra: 0, pendente_receber: 0 });

  return {
    total_ganhos: resumo.ganhos / 100,
    total_gastos: resumo.gastos / 100,
    total_mao_obra: resumo.mao_obra / 100,
    lucro_liquido: (resumo.ganhos - resumo.gastos) / 100,
    pendente_receber: resumo.pendente_receber / 100,
  };
}

module.exports = {
  setSupabase,
  list,
  findById,
  create,
  update,
  updatePayment,
  remove,
  summary,
};
