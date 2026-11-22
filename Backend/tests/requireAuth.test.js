const test = require('node:test');
const assert = require('node:assert/strict');
const { createRequireAuth } = require('../middleware/requireAuth');

function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test('rejects API requests without a bearer token', async () => {
  const middleware = createRequireAuth({ getUser: async () => assert.fail('must not verify') });
  const res = response();
  let continued = false;

  await middleware({ get: () => '' }, res, () => { continued = true; });

  assert.equal(res.statusCode, 401);
  assert.equal(continued, false);
});

test('accepts a valid Supabase token and attaches its user', async () => {
  const user = { id: 'staff-1' };
  const middleware = createRequireAuth({
    getUser: async (token) => ({ data: { user: token === 'valid-token' ? user : null }, error: null }),
  });
  const req = { get: () => 'Bearer valid-token' };
  const res = response();
  let continued = false;

  await middleware(req, res, () => { continued = true; });

  assert.equal(continued, true);
  assert.equal(req.user, user);
});

test('rejects expired or invalid Supabase tokens', async () => {
  const middleware = createRequireAuth({
    getUser: async () => ({ data: { user: null }, error: new Error('expired') }),
  });
  const res = response();

  await middleware({ get: () => 'Bearer expired-token' }, res, () => assert.fail('must reject'));

  assert.equal(res.statusCode, 401);
});
