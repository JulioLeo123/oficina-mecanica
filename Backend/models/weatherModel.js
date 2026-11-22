const { ApiError } = require('./validation');
const { createWeatherDao } = require('../dao/weatherDao');

let dao = createWeatherDao();

function setDao(nextDao) {
  dao = nextDao;
}

async function getForecast() {
  const apiKey = process.env.OPENWEATHER_API_KEY;
  const city = process.env.OPENWEATHER_CITY || 'Sao Bento do Sul,SC,BR';
  if (!apiKey) {
    throw new ApiError('Configure OPENWEATHER_API_KEY no ambiente do backend.', 503);
  }

  let response;
  try {
    response = await dao.forecast(city, apiKey);
  } catch (error) {
    if (error.code === 'WEATHER_NETWORK_ERROR') {
      throw new ApiError(error.message, 502);
    }
    throw error;
  }
  if (!response.ok) {
    throw new ApiError(`OpenWeather respondeu com HTTP ${response.status}.`, 502);
  }
  const payload = await response.json();
  if (!Array.isArray(payload.list)) {
    throw new ApiError('Resposta invalida recebida do OpenWeather.', 502);
  }
  const timezoneOffset = Number(payload.city?.timezone ?? 0);
  if (!Number.isFinite(timezoneOffset)) {
    throw new ApiError('Fuso horario invalido recebido do OpenWeather.', 502);
  }

  return {
    location: payload.city?.name ?? city,
    country: payload.city?.country ?? 'BR',
    timezone_offset_seconds: timezoneOffset,
    forecast: payload.list.map((entry) => ({
      at: new Date(Number(entry.dt) * 1000).toISOString(),
      local_at: new Date((Number(entry.dt) + timezoneOffset) * 1000)
        .toISOString()
        .slice(0, 19)
        .replace('T', ' '),
      temperature_c: Number(entry.main?.temp),
      description: entry.weather?.[0]?.description ?? 'Sem descricao',
      icon: entry.weather?.[0]?.icon ?? '',
      precipitation_probability: Math.round(Number(entry.pop ?? 0) * 100),
    })),
  };
}

module.exports = { getForecast, setDao };
