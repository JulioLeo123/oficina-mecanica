const { createPacotesServicoDao } = require('../dao/pacotesServicoDao');
const { validateId, requireFound } = require('./validation');

let dao;

function setSupabase(supabase) {
  dao = createPacotesServicoDao(supabase);
}

function getDao() {
  if (!dao) throw new Error('DAO de pacotes de servico nao foi configurado.');
  return dao;
}

function list() {
  return getDao().findActive();
}

async function findById(id) {
  return requireFound(getDao().findById(validateId(id)), 'Pacote de servico');
}

module.exports = { setSupabase, list, findById };
