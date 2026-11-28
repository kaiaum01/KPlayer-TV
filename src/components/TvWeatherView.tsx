import React, { useState } from 'react';
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  Gauge,
  MapPin,
  Moon,
  RefreshCw,
  Search,
  Sun,
  Wind,
} from 'lucide-react';
import type { KpTheme } from '../themes';
import type { WeatherData, WeatherLocation, WeatherMode } from '../types';
import {
  describeWeatherCode,
  formatWeatherLocationShort,
  type WeatherIconKind,
} from '../utils/weather';
import { rgbToRgba, themeHairline, tvCardStyle, tvPanelStyle } from './TvMediaVisuals';

export const WeatherGlyph: React.FC<{
  kind: WeatherIconKind;
  className?: string;
  color?: string;
}> = ({ kind, className = 'w-6 h-6', color }) => {
  const style = color ? { color } : undefined;
  switch (kind) {
    case 'sun':
      return <Sun className={className} style={style} />;
    case 'moon':
      return <Moon className={className} style={style} />;
    case 'partly-day':
      return <CloudSun className={className} style={style} />;
    case 'partly-night':
      return <CloudMoon className={className} style={style} />;
    case 'fog':
      return <CloudFog className={className} style={style} />;
    case 'drizzle':
      return <CloudDrizzle className={className} style={style} />;
    case 'rain':
      return <CloudRain className={className} style={style} />;
    case 'snow':
      return <CloudSnow className={className} style={style} />;
    case 'storm':
      return <CloudLightning className={className} style={style} />;
    default:
      return <Cloud className={className} style={style} />;
  }
};

const QUICK_CITIES: WeatherLocation[] = [
  { name: 'São Paulo', region: 'São Paulo', country: 'Brasil', latitude: -23.5505, longitude: -46.6333 },
  { name: 'Rio de Janeiro', region: 'Rio de Janeiro', country: 'Brasil', latitude: -22.9068, longitude: -43.1729 },
  { name: 'Belo Horizonte', region: 'Minas Gerais', country: 'Brasil', latitude: -19.9167, longitude: -43.9345 },
  { name: 'Curitiba', region: 'Paraná', country: 'Brasil', latitude: -25.4284, longitude: -49.2733 },
  { name: 'Brasília', region: 'Distrito Federal', country: 'Brasil', latitude: -15.7939, longitude: -47.8828 },
  { name: 'Salvador', region: 'Bahia', country: 'Brasil', latitude: -12.9714, longitude: -38.5014 },
];

export const TvWeatherView: React.FC<{
  theme: KpTheme;
  weatherData: WeatherData | null;
  weatherMode: WeatherMode;
  loading: boolean;
  onRefresh: () => void;
  onChooseIpLocation: () => void;
  onSelectLocation: (loc: WeatherLocation) => void;
}> = ({
  theme,
  weatherData,
  weatherMode,
  loading,
  onRefresh,
  onChooseIpLocation,
  onSelectLocation,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<WeatherLocation[]>([]);
  const [searching, setSearching] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q.length < 2) return;
    setSearching(true);
    try {
      const res = await fetch(`/api/weather/search?q=${encodeURIComponent(q)}`);
      const data = (await res.json()) as { results?: WeatherLocation[] };
      setResults(Array.isArray(data.results) ? data.results : []);
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const currentInfo = weatherData
    ? describeWeatherCode(weatherData.current.weatherCode, weatherData.current.isDay)
    : null;

  return (
    <div className="h-full flex flex-col gap-5 min-h-0 overflow-y-auto pr-1">
      {/* Top Location & Search Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <form onSubmit={handleSearch} className="flex items-center gap-2 flex-1 min-w-[260px] max-w-lg">
          <div
            className="flex items-center gap-2.5 flex-1 px-3.5 py-2 rounded-lg"
            style={{
              backgroundColor: theme.panel,
              border: `1px solid ${themeHairline(theme)}`,
            }}
          >
            <Search className="w-4 h-4 shrink-0" style={{ color: theme.muted }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar cidade (ex: Porto Alegre, Lisboa)..."
              className="w-full bg-transparent text-sm outline-none"
              style={{ color: theme.text }}
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0"
            style={{
              backgroundColor: theme.accent,
              color: theme.isLight ? '#ffffff' : '#080a0c',
            }}
          >
            {searching ? 'Buscando...' : 'Buscar'}
          </button>
        </form>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onChooseIpLocation}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap"
            style={{
              backgroundColor: weatherMode === 'ip' ? rgbToRgba(theme.accent, 0.16) : theme.panel,
              color: weatherMode === 'ip' ? theme.accent : theme.text,
              border: `1px solid ${weatherMode === 'ip' ? theme.accent : themeHairline(theme)}`,
            }}
          >
            <MapPin className="w-4 h-4" />
            Localização automática
          </button>

          <button
            type="button"
            onClick={onRefresh}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap"
            style={{
              backgroundColor: theme.panel,
              color: theme.text,
              border: `1px solid ${themeHairline(theme)}`,
            }}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
        </div>
      </div>

      {/* Search Results Dropdown Strip */}
      {results.length > 0 && (
        <div className="rounded-xl p-3 flex flex-wrap gap-2" style={tvPanelStyle(theme, true)}>
          <span className="text-xs font-semibold w-full mb-1" style={{ color: theme.muted }}>
            Resultados encontrados — clique para definir na TV:
          </span>
          {results.map((loc) => (
            <button
              key={`${loc.name}-${loc.latitude}-${loc.longitude}`}
              type="button"
              onClick={() => {
                onSelectLocation(loc);
                setResults([]);
                setQuery('');
              }}
              className="px-3.5 py-2 rounded-lg text-sm font-medium transition-colors"
              style={tvCardStyle(theme, false)}
            >
              {formatWeatherLocationShort(loc)}
            </button>
          ))}
        </div>
      )}

      {/* Main Current Weather Hero */}
      {weatherData && currentInfo ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div
              className="lg:col-span-7 rounded-2xl p-7 flex flex-col justify-between gap-6"
              style={{
                background: `linear-gradient(135deg, ${rgbToRgba(theme.accent, 0.16)} 0%, ${theme.panel} 65%)`,
                border: `1px solid ${themeHairline(theme, true)}`,
              }}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-medium flex items-center gap-1.5" style={{ color: theme.muted }}>
                    <MapPin className="w-4 h-4" style={{ color: theme.accent }} />
                    <span>{formatWeatherLocationShort(weatherData.location)}</span>
                  </div>
                  <div className="mt-3 text-6xl font-extrabold tracking-tight tabular-nums leading-none">
                    {Math.round(weatherData.current.temp)}°C
                  </div>
                  <div className="mt-2 text-lg font-semibold">{currentInfo.label}</div>
                  <div className="mt-1 text-sm tabular-nums" style={{ color: theme.muted }}>
                    Sensação térmica de {Math.round(weatherData.current.apparentTemp)}°C
                  </div>
                </div>

                <div
                  className="w-20 h-20 rounded-2xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: rgbToRgba(theme.accent, 0.14) }}
                >
                  <WeatherGlyph kind={currentInfo.icon} className="w-11 h-11" color={theme.accent} />
                </div>
              </div>

              <div
                className="grid grid-cols-3 gap-4 pt-5 border-t"
                style={{ borderColor: themeHairline(theme) }}
              >
                <div className="flex items-center gap-3">
                  <Droplets className="w-5 h-5 shrink-0" style={{ color: theme.accent }} />
                  <div>
                    <div className="text-xs" style={{ color: theme.muted }}>Umidade</div>
                    <div className="text-base font-bold tabular-nums">{Math.round(weatherData.current.humidity)}%</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Wind className="w-5 h-5 shrink-0" style={{ color: theme.accent }} />
                  <div>
                    <div className="text-xs" style={{ color: theme.muted }}>Vento</div>
                    <div className="text-base font-bold tabular-nums">{Math.round(weatherData.current.windSpeed)} km/h</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Gauge className="w-5 h-5 shrink-0" style={{ color: theme.accent }} />
                  <div>
                    <div className="text-xs" style={{ color: theme.muted }}>Pressão</div>
                    <div className="text-base font-bold tabular-nums">{Math.round(weatherData.current.pressure)} hPa</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Cities */}
            <div className="lg:col-span-5 rounded-2xl p-6 flex flex-col justify-between" style={tvPanelStyle(theme)}>
              <div>
                <h3 className="text-base font-bold mb-1">Cidades Rápidas</h3>
                <p className="text-xs mb-4" style={{ color: theme.muted }}>
                  Alterne rapidamente a previsão exibida na tela inicial e no descanso de tela da TV.
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {QUICK_CITIES.map((city) => {
                    const isCurrent =
                      weatherData.location.name.toLowerCase() === city.name.toLowerCase();
                    return (
                      <button
                        key={city.name}
                        type="button"
                        onClick={() => onSelectLocation(city)}
                        className="px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold transition-all truncate"
                        style={tvCardStyle(theme, isCurrent)}
                      >
                        {city.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="text-xs mt-4 tabular-nums" style={{ color: theme.dim }}>
                Dados meteorológicos Open-Meteo · Atualizado às{' '}
                {new Date(weatherData.fetchedAt).toLocaleTimeString('pt-BR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            </div>
          </div>

          {/* Hourly Forecast Strip */}
          {weatherData.hourly.length > 0 && (
            <div className="rounded-2xl p-5" style={tvPanelStyle(theme)}>
              <h3 className="text-sm font-bold mb-3.5">Próximas Horas</h3>
              <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-2.5">
                {weatherData.hourly.slice(0, 12).map((h) => {
                  const info = describeWeatherCode(h.weatherCode, h.isDay);
                  return (
                    <div
                      key={h.time}
                      className="rounded-xl p-3 flex flex-col items-center gap-1.5 text-center"
                      style={{
                        backgroundColor: theme.elevated,
                        border: `1px solid ${themeHairline(theme)}`,
                      }}
                    >
                      <span className="text-xs tabular-nums" style={{ color: theme.muted }}>
                        {h.hourLabel}
                      </span>
                      <WeatherGlyph kind={info.icon} className="w-5 h-5" color={theme.accent} />
                      <span className="text-sm font-bold tabular-nums">{Math.round(h.temp)}°</span>
                      <span className="text-[11px] tabular-nums" style={{ color: theme.dim }}>
                        {h.precipProb}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 7-Day Forecast Grid */}
          {weatherData.daily.length > 0 && (
            <div className="rounded-2xl p-5" style={tvPanelStyle(theme)}>
              <h3 className="text-sm font-bold mb-3.5">Previsão para 7 Dias</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
                {weatherData.daily.slice(0, 7).map((d) => {
                  const info = describeWeatherCode(d.weatherCode, true);
                  return (
                    <div
                      key={d.date}
                      className="rounded-xl p-3.5 flex flex-col justify-between gap-2.5"
                      style={{
                        backgroundColor: theme.elevated,
                        border: `1px solid ${themeHairline(theme)}`,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold capitalize">{d.dayLabel}</span>
                        <WeatherGlyph kind={info.icon} className="w-5 h-5 shrink-0" color={theme.accent} />
                      </div>
                      <div className="text-xs truncate" style={{ color: theme.muted }}>
                        {info.label}
                      </div>
                      <div className="flex items-baseline justify-between pt-1 tabular-nums">
                        <span className="text-base font-bold">{Math.round(d.tempMax)}°</span>
                        <span className="text-sm" style={{ color: theme.muted }}>
                          {Math.round(d.tempMin)}°
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      ) : (
        <div
          className="flex-1 rounded-2xl p-10 flex flex-col items-center justify-center text-center"
          style={tvPanelStyle(theme)}
        >
          <CloudSun className="w-12 h-12 mb-4" style={{ color: theme.accent }} />
          <div className="text-xl font-bold mb-1">
            {loading ? 'Obtendo previsão do tempo...' : 'Defina sua cidade'}
          </div>
          <p className="text-sm max-w-md mb-5" style={{ color: theme.muted }}>
            Use a localização automática por IP ou pesquise sua cidade acima para exibir a previsão na TV.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {QUICK_CITIES.map((city) => (
              <button
                key={city.name}
                type="button"
                onClick={() => onSelectLocation(city)}
                className="px-4 py-2 rounded-lg text-sm font-semibold"
                style={tvCardStyle(theme, false)}
              >
                {city.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
