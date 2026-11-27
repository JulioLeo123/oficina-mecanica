const crypto = require('node:crypto');
const { createOrdensServicoDao } = require('../dao/ordensServicoDao');
const {
  ApiError,
  assertObject,
  requiredText,
  optionalText,
  optionalDate,
  optionalPositiveNumber,
  nonNegativeAmount,
  validateId,
  requireFound,
} = require('./validation');

const statusValidos = [
  'aberta',
  'diagnostico',
  'orcamento_pendente',
  'aprovada',
  'nao_aprovada',
  'em_execucao',
  'finalizada',
];

let dao;

function getDao() {
  if (!dao) throw new Error('DAO de ordens de serviço não foi configurado.');
  return dao;
}

function setSupabase(supabase) {
  dao = createOrdensServicoDao(supabase);
}

async function dadosOrdem(input, incluirStatusObrigatorio) {
  const body = assertObject(input);
  const clienteId = validateId(body.cliente_id);
  const veiculoId = validateId(body.veiculo_id);
  const veiculo = await getDao().findVehicleById(veiculoId);
  if (!veiculo) throw new ApiError('Veiculo nao encontrado.', 404);
  if (String(veiculo.cliente_id) !== clienteId) {
    throw new ApiError('O veiculo selecionado nao pertence ao cliente informado.');
  }

  const pacoteId = body.pacote_servico_id
    ? validateId(body.pacote_servico_id)
    : null;
  const pacote = pacoteId
    ? await requireFound(getDao().findPackageById(pacoteId), 'Pacote de servico')
    : null;
  const valorEstimado = body.valor_estimado === undefined && pacote
    ? Number(pacote.valor_estimado)
    : body.valor_estimado === undefined || body.valor_estimado === null || body.valor_estimado === ''
      ? null
      : nonNegativeAmount(body.valor_estimado, 'valor_estimado');
  const tempoEstimado = body.tempo_estimado_horas === undefined && pacote
    ? Number(pacote.tempo_estimado_horas)
    : optionalPositiveNumber(body.tempo_estimado_horas, 'tempo_estimado_horas');
  const dados = {
    cliente_id: clienteId,
    veiculo_id: veiculoId,
    descricao: optionalText(body.descricao, 'descricao'),
    pacote_servico_id: pacoteId,
    pacote_nome: pacote?.nome ?? optionalText(body.pacote_nome, 'pacote_nome'),
    valor_estimado: valorEstimado,
    data_prevista_inicio: optionalDate(body.data_prevista_inicio, 'data_prevista_inicio'),
    data_prevista_entrega: optionalDate(body.data_prevista_entrega, 'data_prevista_entrega'),
    tempo_estimado_horas: tempoEstimado,
  };
  if (
    dados.data_prevista_inicio
    && dados.data_prevista_entrega
    && dados.data_prevista_inicio > dados.data_prevista_entrega
  ) {
    throw new ApiError('data_prevista_entrega não pode ser anterior a data_prevista_inicio.');
  }

  if (incluirStatusObrigatorio || body.status !== undefined) {
    const status = incluirStatusObrigatorio
      ? requiredText(body.status, 'status')
      : body.status;
    if (!statusValidos.includes(status)) throw new ApiError('status inválido.');
    dados.status = status;
  } else {
    dados.status = 'aberta';
  }

  return dados;
}

async function list() {
  return getDao().findAll();
}

async function findById(id) {
  return requireFound(getDao().findById(validateId(id)), 'Ordem de serviço');
}

async function create(input) {
  return getDao().create(await dadosOrdem(input, false));
}

async function update(id, input) {
  return requireFound(
    getDao().update(validateId(id), await dadosOrdem(input, true)),
    'Ordem de serviço'
  );
}

async function updateStatus(id, input) {
  const body = assertObject(input);
  const status = requiredText(body.status, 'status');
  if (!statusValidos.includes(status)) throw new ApiError('status inválido.');

  let valor;
  if (body.valor_estimado !== undefined) {
    if (status !== 'finalizada' || typeof body.valor_estimado !== 'number') {
      throw new ApiError('Informe um valor numérico somente ao finalizar a OS.');
    }
    valor = nonNegativeAmount(body.valor_estimado, 'valor_estimado');
  }
  return requireFound(
    getDao().updateStatus(validateId(id), status, valor),
    'Ordem de serviço'
  );
}

async function createApprovalLink(id) {
  const orderId = validateId(id);
  const order = await requireFound(getDao().findById(orderId), 'Ordem de servico');
  if (order.status !== 'orcamento_pendente' || order.valor_estimado === null) {
    throw new ApiError('A OS precisa estar com orcamento pendente e valor estimado definido.', 409);
  }
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const created = await getDao().createApprovalLink(orderId, tokenHash, expiresAt);
  if (!created) throw new ApiError('A OS deixou de aguardar aprovacao. Gere um novo link.', 409);
  return { token, expires_at: expiresAt };
}

function hashApprovalToken(token) {
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
    throw new ApiError('Link de aprovacao invalido.', 404);
  }
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function getPublicApproval(token) {
  const tokenHash = hashApprovalToken(token);
  return requireFound(
    getDao().findPublicApproval(tokenHash, new Date().toISOString()),
    'Link de aprovacao valido'
  );
}

async function decidePublicApproval(token, input) {
  const body = assertObject(input);
  const decision = requiredText(body.decisao, 'decisao');
  if (!['aprovada', 'nao_aprovada'].includes(decision)) {
    throw new ApiError('decisao deve ser aprovada ou nao_aprovada.');
  }
  const tokenHash = hashApprovalToken(token);
  const result = await getDao().decidePublicApproval(
    tokenHash,
    new Date().toISOString(),
    decision,
    optionalText(body.comentario, 'comentario'),
    new Date().toISOString()
  );
  return requireFound(Promise.resolve(result), 'Link de aprovacao valido e pendente');
}

async function remove(id) {
  return requireFound(getDao().remove(validateId(id)), 'Ordem de serviço');
}

module.exports = {
  setSupabase,
  list,
  findById,
  create,
  update,
  updateStatus,
  createApprovalLink,
  getPublicApproval,
  decidePublicApproval,
  remove,
};
