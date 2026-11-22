function createWeatherDao(fetchImplementation = fetch) {
  return {
    async forecast(city, apiKey) {
      const params = new URLSearchParams({
        q: city,
        appid: apiKey,
        units: 'metric',
        lang: 'pt_br',
      });
      let response;
      try {
        response = await fetchImplementation(
          `https://api.openweathermap.org/data/2.5/forecast?${params.toString()}`
        );
      } catch (error) {
        const networkError = new Error('Nao foi possivel conectar ao servico de clima.');
        networkError.code = 'WEATHER_NETWORK_ERROR';
        networkError.cause = error;
        throw networkError;
      }

      return response;
    },
  };
}

module.exports = { createWeatherDao };
