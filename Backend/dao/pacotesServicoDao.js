const { execute } = require('./query');

function createPacotesServicoDao(supabase) {
  return {
    findActive() {
      return execute(
        supabase
          .from('pacotes_servico')
          .select('id, codigo, nome, descricao, valor_estimado, tempo_estimado_horas, demonstrativo')
          .eq('ativo', true)
          .order('nome', { ascending: true })
      );
    },

    findById(id) {
      return execute(
        supabase
          .from('pacotes_servico')
          .select('id, codigo, nome, descricao, valor_estimado, tempo_estimado_horas, demonstrativo')
          .eq('id', id)
          .eq('ativo', true)
          .maybeSingle()
      );
    },
  };
}

module.exports = { createPacotesServicoDao };
