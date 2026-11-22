const test = require('node:test');
const assert = require('node:assert/strict');
const weatherModel = require('../models/weatherModel');

test('requires an OpenWeather API key instead of hiding configuration errors', async () => {
  const previousKey = process.env.OPENWEATHER_API_KEY;
  delete process.env.OPENWEATHER_API_KEY;

  try {
    await assert.rejects(
      weatherModel.getForecast(),
      (error) => error.status === 503 && /OPENWEATHER_API_KEY/.test(error.message),
    );
  } finally {
    if (previousKey === undefined) delete process.env.OPENWEATHER_API_KEY;
    else process.env.OPENWEATHER_API_KEY = previousKey;
  }
});

test('normalizes OpenWeather forecast data for the calendar', async () => {
  const previousKey = process.env.OPENWEATHER_API_KEY;
  process.env.OPENWEATHER_API_KEY = 'test-key';
  weatherModel.setDao({
    forecast: async () => ({
      ok: true,
      json: async () => ({
        city: { name: 'Sao Bento do Sul', country: 'BR', timezone: -10800 },
        list: [{
          dt: 1795262400,
          dt_txt: '2026-11-21 12:00:00',
          main: { temp: 18.5 },
          weather: [{ description: 'nublado', icon: '04d' }],
          pop: 0.4,
        }],
      }),
    }),
  });

  try {
    const result = await weatherModel.getForecast();
    assert.equal(result.location, 'Sao Bento do Sul');
    assert.equal(result.forecast[0].local_at, '2026-11-21 09:00:00');
    assert.equal(result.forecast[0].temperature_c, 18.5);
    assert.equal(result.forecast[0].precipitation_probability, 40);
  } finally {
    if (previousKey === undefined) delete process.env.OPENWEATHER_API_KEY;
    else process.env.OPENWEATHER_API_KEY = previousKey;
    weatherModel.setDao({
      forecast: () => { throw new Error('Weather DAO not configured for this test.'); },
    });
  }
});
