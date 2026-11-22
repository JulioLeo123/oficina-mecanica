const { execute } = require('./query');

function createFinanceiroDao(supabase) {
  return {
    async findAll(filters = {}) {
      const records = [];
      for (let offset = 0; ; offset += 1000) {
        let query = supabase
          .from('financeiro')
          .select('*')
          .order('data', { ascending: false })
          .order('criado_em', { ascending: false })
          .order('id', { ascending: true });

        if (filters.inicio) query = query.gte('data', filters.inicio);
        if (filters.fim) query = query.lte('data', filters.fim);
        if (filters.status_pagamento) {
          query = query.eq('status_pagamento', filters.status_pagamento);
        }
        if (filters.tipo) query = query.eq('tipo', filters.tipo);

        const page = await execute(query.range(offset, offset + 999));
        records.push(...page);
        if (page.length < 1000) return records;
      }
    },

    findById(id) {
      return execute(supabase.from('financeiro').select('*').eq('id', id).maybeSingle());
    },

    create(lancamento) {
      return execute(supabase.from('financeiro').insert([lancamento]).select().single());
    },

    update(id, lancamento) {
      return execute(
        supabase.from('financeiro').update(lancamento).eq('id', id).select().maybeSingle()
      );
    },

    updatePayment(id, status) {
      return execute(
        supabase
          .from('financeiro')
          .update({ status_pagamento: status })
          .eq('id', id)
          .select()
          .maybeSingle()
      );
    },

    remove(id) {
      return execute(supabase.from('financeiro').delete().eq('id', id).select().maybeSingle());
    },
  };
}

module.exports = { createFinanceiroDao };
