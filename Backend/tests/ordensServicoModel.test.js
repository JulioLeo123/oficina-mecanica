const test = require('node:test');
const assert = require('node:assert/strict');
const model = require('../models/ordensServicoModel');

const customerId = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
const vehicleId = 'b2c3d4e5-f6a7-8901-bcde-f12345678901';
const packageId = 'c3d4e5f6-a7b8-9012-cdef-123456789012';

function configureModel({ ownerId = customerId, packageRecord = null } = {}) {
  let inserted;
  const supabase = {
    from(table) {
      const builder = {
        select() { return this; },
        eq() { return this; },
        maybeSingle() {
          if (table === 'veiculos') {
            return Promise.resolve({ data: { id: vehicleId, cliente_id: ownerId }, error: null });
          }
          return Promise.resolve({ data: packageRecord, error: null });
        },
        insert(rows) {
          inserted = rows[0];
          return this;
        },
        single() {
          return Promise.resolve({ data: inserted, error: null });
        },
      };
      return builder;
    },
  };
  model.setSupabase(supabase);
}

test('rejects an OS whose vehicle belongs to a different customer', async () => {
  configureModel({ ownerId: vehicleId });

  await assert.rejects(
    model.create({ cliente_id: customerId, veiculo_id: vehicleId }),
    (error) => error.status === 400 && /nao pertence/.test(error.message),
  );
});

test('copies package price and duration as editable OS estimates', async () => {
  configureModel({
    packageRecord: {
      id: packageId,
      nome: 'Revisao demonstrativa',
      valor_estimado: 450,
      tempo_estimado_horas: 2.5,
    },
  });

  const ordem = await model.create({
    cliente_id: customerId,
    veiculo_id: vehicleId,
    pacote_servico_id: packageId,
  });

  assert.equal(ordem.pacote_nome, 'Revisao demonstrativa');
  assert.equal(ordem.valor_estimado, 450);
  assert.equal(ordem.tempo_estimado_horas, 2.5);
  assert.equal(ordem.status, 'aberta');
});
