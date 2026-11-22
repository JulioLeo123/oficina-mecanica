class ApiError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function assertObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError('O corpo da requisição deve ser um objeto JSON.');
  }
  return value;
}

function requiredText(value, field) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ApiError(`${field} é obrigatório.`);
  }
  return value.trim();
}

function optionalText(value, field) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') throw new ApiError(`${field} deve ser um texto.`);
  return value.trim() || null;
}

function optionalEmail(value) {
  const email = optionalText(value, 'email');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ApiError('email deve ter um formato válido.');
  }
  return email;
}

function validateId(id) {
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (typeof id !== 'string' || !uuidPattern.test(id)) {
    throw new ApiError('ID inválido.');
  }
  return id;
}

function optionalDate(value, field) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ApiError(`${field} deve estar no formato AAAA-MM-DD.`);
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year
    || date.getUTCMonth() !== month - 1
    || date.getUTCDate() !== day
  ) {
    throw new ApiError(`${field} deve ser uma data válida.`);
  }
  return value;
}

function optionalPositiveNumber(value, field) {
  if (value === undefined || value === null || value === '') return null;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0.01 || number > 10000) {
    throw new ApiError(`${field} deve ser maior ou igual a 0,01.`);
  }
  return Math.round((number + Number.EPSILON) * 100) / 100;
}

function nonNegativeAmount(value, field) {
  if (value === undefined || value === null || value === '') return 0;
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0 || amount > 9999999999.99) {
    throw new ApiError(`${field} deve ser um valor não negativo válido.`);
  }
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function validateYear(value) {
  if (value === undefined || value === null || value === '') return null;
  const year = Number(value);
  if (!Number.isInteger(year) || year < 1886 || year > new Date().getFullYear() + 1) {
    throw new ApiError('ano deve ser um ano válido.');
  }
  return year;
}

function notFound(resource) {
  throw new ApiError(`${resource} não encontrado.`, 404);
}

async function requireFound(promise, resource) {
  const record = await promise;
  if (!record) notFound(resource);
  return record;
}

module.exports = {
  ApiError,
  assertObject,
  requiredText,
  optionalText,
  optionalEmail,
  validateId,
  optionalDate,
  optionalPositiveNumber,
  nonNegativeAmount,
  validateYear,
  requireFound,
};
