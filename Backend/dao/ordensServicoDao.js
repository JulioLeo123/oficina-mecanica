const { execute } = require('./query');

const selectComRelacionamentos = `
  id,
  cliente_id,
  veiculo_id,
  status,
  descricao,
  pacote_servico_id,
  pacote_nome,
  valor_estimado,
  data_prevista_inicio,
  data_prevista_entrega,
  tempo_estimado_horas,
  criado_em,
  atualizado_em,
  clientes ( id, nome, telefone ),
  veiculos!ordens_servico_veiculo_cliente_fk ( id, placa, marca, modelo )
`;

function createOrdensServicoDao(supabase) {
  return {
    findVehicleById(id) {
      return execute(
        supabase.from('veiculos').select('id, cliente_id').eq('id', id).maybeSingle()
      );
    },

    findPackageById(id) {
      return execute(
        supabase
          .from('pacotes_servico')
          .select('id, nome, valor_estimado, tempo_estimado_horas')
          .eq('id', id)
          .eq('ativo', true)
          .maybeSingle()
      );
    },

    createApprovalLink(id, tokenHash, expiresAt) {
      return execute(
        supabase
          .from('ordens_servico')
          .update({
            aprovacao_token_hash: tokenHash,
            aprovacao_expira_em: expiresAt,
            aprovacao_decidida_em: null,
            aprovacao_comentario: null,
          })
          .eq('id', id)
          .eq('status', 'orcamento_pendente')
          .select('id')
          .maybeSingle()
      );
    },

    findPublicApproval(tokenHash, now) {
      return execute(
        supabase
          .from('ordens_servico')
          .select('id, status, descricao, pacote_nome, valor_estimado, tempo_estimado_horas, aprovacao_expira_em, clientes(nome), veiculos!ordens_servico_veiculo_cliente_fk(placa, marca, modelo)')
          .eq('aprovacao_token_hash', tokenHash)
          .eq('status', 'orcamento_pendente')
          .gt('aprovacao_expira_em', now)
          .maybeSingle()
      );
    },

    decidePublicApproval(tokenHash, now, status, comentario, decididaEm) {
      return execute(
        supabase
          .from('ordens_servico')
          .update({
            status,
            aprovacao_token_hash: null,
            aprovacao_expira_em: null,
            aprovacao_decidida_em: decididaEm,
            aprovacao_comentario: comentario,
          })
          .eq('aprovacao_token_hash', tokenHash)
          .eq('status', 'orcamento_pendente')
          .gt('aprovacao_expira_em', now)
          .select('id, status, aprovacao_decidida_em')
          .maybeSingle()
      );
    },

    findAll() {
      return execute(
        supabase
          .from('ordens_servico')
          .select(selectComRelacionamentos)
          .order('criado_em', { ascending: false })
      );
    },

    findById(id) {
      return execute(
        supabase
          .from('ordens_servico')
          .select(selectComRelacionamentos)
          .eq('id', id)
          .maybeSingle()
      );
    },

    create(ordem) {
      return execute(
        supabase.from('ordens_servico').insert([ordem]).select(selectComRelacionamentos).single()
      );
    },

    update(id, ordem) {
      return execute(
        supabase
          .from('ordens_servico')
          .update(ordem)
          .eq('id', id)
          .select(selectComRelacionamentos)
          .maybeSingle()
      );
    },

    updateStatus(id, status, valorEstimado) {
      return execute(
        supabase
          .from('ordens_servico')
          .update({
            status,
            ...(valorEstimado !== undefined && { valor_estimado: valorEstimado }),
            aprovacao_token_hash: null,
            aprovacao_expira_em: null,
          })
          .eq('id', id)
          .select(selectComRelacionamentos)
          .maybeSingle()
      );
    },

    remove(id) {
      return execute(
        supabase
          .from('ordens_servico')
          .delete()
          .eq('id', id)
          .select('*')
          .maybeSingle()
      );
    },
  };
}

module.exports = { createOrdensServicoDao };
