const test = require('node:test');
const assert = require('node:assert/strict');
const { createOrdensServicoDao } = require('../dao/ordensServicoDao');

test('disambiguates vehicle embeds using the composite OS foreign key', async () => {
  const selections = [];
  const supabase = {
    from() {
      return {
        select(selection) {
          selections.push(selection);
          return this;
        },
        order() { return this; },
        eq() { return this; },
        gt() { return this; },
        maybeSingle() {
          return Promise.resolve({ data: null, error: null });
        },
        then(resolve, reject) {
          return Promise.resolve({ data: [], error: null }).then(resolve, reject);
        },
      };
    },
  };
  const dao = createOrdensServicoDao(supabase);

  await dao.findAll();
  await dao.findPublicApproval('hash', new Date().toISOString());

  assert.equal(selections.length, 2);
  for (const selection of selections) {
    assert.match(selection, /veiculos!ordens_servico_veiculo_cliente_fk\s*\(/);
  }
});
