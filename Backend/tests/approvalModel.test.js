const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const model = require('../models/ordensServicoModel');

const orderId = 'c3d4e5f6-a7b8-9012-cdef-123456789012';

function configureApprovalModel() {
  const order = {
    id: orderId,
    status: 'orcamento_pendente',
    descricao: 'Revisao',
    pacote_nome: 'Revisao basica',
    valor_estimado: 450,
    tempo_estimado_horas: 2.5,
    aprovacao_expira_em: null,
    clientes: { nome: 'Cliente de teste' },
    veiculos: { placa: 'ABC1234', marca: 'Fiat', modelo: 'Argo' },
  };
  let tokenHash = null;

  const supabase = {
    from() {
      const filters = {};
      let update = null;
      const builder = {
        select() { return this; },
        update(values) {
          update = values;
          return this;
        },
        eq(field, value) {
          filters[field] = value;
          return this;
        },
        gt(field, value) {
          filters[`${field}_gt`] = value;
          return this;
        },
        maybeSingle() {
          if (update?.aprovacao_token_hash) {
            tokenHash = update.aprovacao_token_hash;
            order.aprovacao_expira_em = update.aprovacao_expira_em;
            return Promise.resolve({ data: { id: orderId }, error: null });
          }
          if (update?.status) {
            const valid = filters.aprovacao_token_hash === tokenHash
              && order.status === 'orcamento_pendente'
              && order.aprovacao_expira_em > filters.aprovacao_expira_em_gt;
            if (!valid) return Promise.resolve({ data: null, error: null });
            order.status = update.status;
            tokenHash = null;
            return Promise.resolve({
              data: {
                id: orderId,
                status: update.status,
                aprovacao_decidida_em: update.aprovacao_decidida_em,
              },
              error: null,
            });
          }
          if (filters.aprovacao_token_hash) {
            const valid = filters.aprovacao_token_hash === tokenHash
              && order.status === 'orcamento_pendente'
              && order.aprovacao_expira_em > filters.aprovacao_expira_em_gt;
            return Promise.resolve({ data: valid ? order : null, error: null });
          }
          return Promise.resolve({ data: order.id === filters.id ? order : null, error: null });
        },
      };
      return builder;
    },
  };

  model.setSupabase(supabase);
}

test('approval link is hashed, expires, and can be used only once', async () => {
  configureApprovalModel();

  const link = await model.createApprovalLink(orderId);
  const hash = crypto.createHash('sha256').update(link.token).digest('hex');
  assert.match(link.token, /^[A-Za-z0-9_-]{43}$/);
  assert.ok(new Date(link.expires_at).getTime() > Date.now());
  assert.notEqual(hash, link.token);
  assert.equal((await model.getPublicApproval(link.token)).valor_estimado, 450);

  const response = await model.decidePublicApproval(link.token, {
    decisao: 'aprovada',
    comentario: 'Pode iniciar.',
  });
  assert.equal(response.status, 'aprovada');
  await assert.rejects(
    model.getPublicApproval(link.token),
    (error) => error.status === 404,
  );
});

test('public approval rejects malformed tokens and unsupported decisions', async () => {
  configureApprovalModel();

  await assert.rejects(
    model.getPublicApproval('invalid'),
    (error) => error.status === 404,
  );
  await assert.rejects(
    model.decidePublicApproval('A'.repeat(43), { decisao: 'talvez' }),
    (error) => error.status === 400,
  );
});
