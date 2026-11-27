import { useEffect, useRef, useState } from 'react';
import { getWeatherForecast } from '../services/api';
import type { WeatherForecast } from '../types';

// Represent each local day by the available forecast closest to noon.
function dailyForecast(weather: WeatherForecast) {
  type Sample = WeatherForecast['forecast'][number];
  const days = new Map<string, Sample>();
  const distanceFromNoon = (sample: Sample) => Math.abs(Number(sample.local_at.slice(11, 13)) - 12);
  for (const sample of weather.forecast) {
    const date = sample.local_at.slice(0, 10);
    const current = days.get(date);
    if (!current || distanceFromNoon(sample) < distanceFromNoon(current)) days.set(date, sample);
  }
  return [...days.values()];
}

export default function WeatherStrip() {
  const container = useRef<HTMLDetailsElement>(null);
  const [weather, setWeather] = useState<WeatherForecast | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const result = await getWeatherForecast();
        if (active) { setWeather(result); setError(false); }
      } catch {
        if (active) setError(true);
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 60 * 60 * 1000);
    return () => { active = false; window.clearInterval(timer); };
  }, [attempt]);

  useEffect(() => {
    function dismiss(event: PointerEvent) {
      const panel = container.current;
      if (panel?.open && event.target instanceof Node && !panel.contains(event.target)) panel.open = false;
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, []);

  const days = weather ? dailyForecast(weather) : [];
  return (
    <details className="weather-strip" ref={container} onKeyDown={event => {
      if (event.key === 'Escape' && event.currentTarget.open) {
        event.currentTarget.open = false;
        event.currentTarget.querySelector('summary')?.focus();
      }
    }}>
      <summary title="Previsão do tempo para os próximos dias">
        <span>Previsão</span>
        {!error && days.length > 0 && <strong>{Math.round(days[0].temperature_c)} °C</strong>}
      </summary>
      <div className="weather-strip-inner">
        <div className="weather-strip-heading">
          <strong>Previsão do tempo</strong>
          {weather && <small>{weather.location} · OpenWeather</small>}
        </div>
        {error ? (
          <div className="weather-message" role="status">Previsão indisponível.
            <button onClick={() => { setError(false); setAttempt(value => value + 1); }}>Tentar novamente</button>
          </div>
        ) : days.length ? (
          <ul className="forecast-days" aria-label="Previsão para os próximos dias">
            {days.map(sample => {
              const date = sample.local_at.slice(0, 10);
              const label = new Date(date + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
              return (
                <li className="forecast-item" key={date}>
                  <span><time dateTime={date}>{label}</time><strong className="forecast-temperature">{Math.round(sample.temperature_c)} °C</strong></span>
                  <small>{sample.description} · Chuva {sample.precipitation_probability}%</small>
                </li>
              );
            })}
          </ul>
        ) : <small role="status">{weather ? 'Sem previsão para os próximos dias.' : 'Carregando previsão…'}</small>}
      </div>
    </details>
  );
}
