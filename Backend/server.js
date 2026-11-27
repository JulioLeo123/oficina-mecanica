require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const allowedOrigins = new Set(
  (process.env.CORS_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
);
const swaggerUi = require('swagger-ui-express');
const swaggerDefinition = require('./swagger/openapi');
const { createRequireAuth } = require('./middleware/requireAuth');
const clientesModel = require('./models/clientesModel');
const veiculosModel = require('./models/veiculosModel');
const ordensServicoModel = require('./models/ordensServicoModel');
const financeiroModel = require('./models/financeiroModel');
const pacotesServicoModel = require('./models/pacotesServicoModel');
const weatherModel = require('./models/weatherModel');

const app = express();
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(null, false);
  },
}));
app.use(express.json());

// Doc Swagger UI
const swaggerUiOptions = {
  customSiteTitle: 'Oficina Pro · Documentação da API',
  customCssUrl: './tema.css',
  customfavIcon: './oficina-pro.svg',
  swaggerOptions: {
    defaultModelsExpandDepth: 1,
    defaultModelExpandDepth: 2,
    docExpansion: 'list',
    deepLinking: true,
    filter: true,
    displayRequestDuration: true,
    tryItOutEnabled: true,
  },
};
app.get('/api-docs/openapi.json', (_req, res) => res.json(swaggerDefinition));
app.get('/api-docs/tema.css', (_req, res) => res.sendFile('swagger/tema.css', { root: __dirname }));
app.get('/api-docs/oficina-pro.svg', (_req, res) => res.sendFile('swagger/oficina-pro.svg', { root: __dirname }));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDefinition, swaggerUiOptions));

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY
);

clientesModel.setSupabase(supabase);
veiculosModel.setSupabase(supabase);
ordensServicoModel.setSupabase(supabase);
financeiroModel.setSupabase(supabase);
pacotesServicoModel.setSupabase(supabase);

function asyncRoute(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.get('/api/public/aprovacoes/:token', asyncRoute(async (req, res) => {
  res.json(await ordensServicoModel.getPublicApproval(req.params.token));
}));
app.post('/api/public/aprovacoes/:token', asyncRoute(async (req, res) => {
  res.json(await ordensServicoModel.decidePublicApproval(req.params.token, req.body));
}));
app.use('/api', createRequireAuth(supabase.auth));

app.get('/api/pacotes-servico', asyncRoute(async (_req, res) => {
  res.json(await pacotesServicoModel.list());
}));

app.get('/api/weather/forecast', asyncRoute(async (_req, res) => {
  res.json(await weatherModel.getForecast());
}));

app.post('/api/clientes', asyncRoute(async (req, res) => {
  const cliente = await clientesModel.create(req.body);
  res.status(201).json(cliente);
}));

app.get('/api/clientes', asyncRoute(async (_req, res) => {
  res.json(await clientesModel.list());
}));

app.get('/api/clientes/:id', asyncRoute(async (req, res) => {
  res.json(await clientesModel.findById(req.params.id));
}));

app.put('/api/clientes/:id', asyncRoute(async (req, res) => {
  res.json(await clientesModel.update(req.params.id, req.body));
}));

app.delete('/api/clientes/:id', asyncRoute(async (req, res) => {
  res.json(await clientesModel.remove(req.params.id));
}));

app.post('/api/veiculos', asyncRoute(async (req, res) => {
  const veiculo = await veiculosModel.create(req.body);
  res.status(201).json(veiculo);
}));

app.get('/api/veiculos', asyncRoute(async (req, res) => {
  res.json(await veiculosModel.list(req.query.cliente_id));
}));

app.get('/api/veiculos/:id', asyncRoute(async (req, res) => {
  res.json(await veiculosModel.findById(req.params.id));
}));

app.put('/api/veiculos/:id', asyncRoute(async (req, res) => {
  res.json(await veiculosModel.update(req.params.id, req.body));
}));

app.delete('/api/veiculos/:id', asyncRoute(async (req, res) => {
  res.json(await veiculosModel.remove(req.params.id));
}));

app.post('/api/ordens-servico', asyncRoute(async (req, res) => {
  const ordem = await ordensServicoModel.create(req.body);
  res.status(201).json(ordem);
}));

app.get('/api/ordens-servico', asyncRoute(async (_req, res) => {
  res.json(await ordensServicoModel.list());
}));

app.get('/api/ordens-servico/:id', asyncRoute(async (req, res) => {
  res.json(await ordensServicoModel.findById(req.params.id));
}));

app.put('/api/ordens-servico/:id', asyncRoute(async (req, res) => {
  res.json(await ordensServicoModel.update(req.params.id, req.body));
}));

app.delete('/api/ordens-servico/:id', asyncRoute(async (req, res) => {
  res.json(await ordensServicoModel.remove(req.params.id));
}));

app.patch('/api/ordens-servico/:id/status', asyncRoute(async (req, res) => {
  res.json(await ordensServicoModel.updateStatus(req.params.id, req.body));
}));

app.post('/api/ordens-servico/:id/aprovacao-link', asyncRoute(async (req, res) => {
  res.status(201).json(await ordensServicoModel.createApprovalLink(req.params.id));
}));

app.get('/api/financeiro/resumo', asyncRoute(async (req, res) => {
  res.json(await financeiroModel.summary(req.query));
}));

app.post('/api/financeiro', asyncRoute(async (req, res) => {
  res.status(201).json(await financeiroModel.create(req.body));
}));

app.get('/api/financeiro', asyncRoute(async (req, res) => {
  res.json(await financeiroModel.list(req.query));
}));

app.get('/api/financeiro/:id', asyncRoute(async (req, res) => {
  res.json(await financeiroModel.findById(req.params.id));
}));

app.put('/api/financeiro/:id', asyncRoute(async (req, res) => {
  res.json(await financeiroModel.update(req.params.id, req.body));
}));

app.patch('/api/financeiro/:id/pagamento', asyncRoute(async (req, res) => {
  res.json(await financeiroModel.updatePayment(req.params.id, req.body));
}));

app.delete('/api/financeiro/:id', asyncRoute(async (req, res) => {
  res.json(await financeiroModel.remove(req.params.id));
}));

app.use((error, _req, res, _next) => {
  console.error(error);
  const status = error.status
    || (error.code === 'PT422' ? 422 : error.code === '23505' ? 409 : error.code === '23503' ? 400 : 500);
  res.status(status).json({ erro: error.message || 'Erro inesperado' });
});

if (require.main === module) {
  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => {
    console.log(`\n🔧  Oficina Mecânica — API REST`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`🚀  Servidor:    http://localhost:${PORT}`);
    console.log(`📚  Swagger UI:  http://localhost:${PORT}/api-docs`);
    console.log(`💚  Health:      http://localhost:${PORT}/api/health`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);
  });
}

module.exports = app;
