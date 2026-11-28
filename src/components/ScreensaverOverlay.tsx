import React, { useEffect, useState } from 'react';
import type { KpTheme } from '../themes';
import type { WeatherData } from '../types';
import { AudioVisualizer, VIZ_LABELS, VinylArt, rgbToRgba } from './TvMediaVisuals';
import { describeWeatherCode } from '../utils/weather';

export const SCREENSAVER_TIMEOUT_OPTIONS = [0, 30, 60, 180, 300, 600] as const;
export const SCREENSAVER_VIZ_LABELS = VIZ_LABELS;

export function formatScreensaverTimeout(sec: number): string {
  if (!sec || sec <= 0) return 'Desligado';
  if (sec < 60) return `${sec}s`;
  return `${Math.round(sec / 60)} min`;
}

export const ScreensaverOverlay: React.FC<{
  theme: KpTheme;
  vizStyle: number;
  showClock: boolean;
  isPlaying: boolean;
  title: string;
  subtitle: string;
  coverUrl?: string;
  weatherData?: WeatherData | null;
  analyser?: AnalyserNode | null;
  onCycleViz: () => void;
  onDismiss: () => void;
}> = ({
  theme,
  vizStyle,
  showClock,
  isPlaying,
  title,
  subtitle,
  coverUrl,
  weatherData,
  analyser,
  onCycleViz,
  onDismiss,
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  });

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between p-12 cursor-pointer select-none"
      style={{
        background: `radial-gradient(circle at 50% 35%, ${rgbToRgba(theme.accent, 0.14)} 0%, ${theme.bg} 72%)`,
        color: theme.text,
      }}
      onClick={onDismiss}
    >
      {/* Top ambient clock & weather */}
      <div className="flex items-start justify-between gap-8">
        <div>
          {showClock && (
            <>
              <div className="text-6xl font-bold tracking-tight tabular-nums leading-none">
                {timeStr}
              </div>
              <div className="mt-2 text-base capitalize" style={{ color: theme.muted }}>
                {dateStr}
              </div>
            </>
          )}
        </div>

        <div className="text-right">
          {weatherData && (
            <div>
              <div className="text-4xl font-semibold tabular-nums">
                {Math.round(weatherData.current.temp)}°C
              </div>
              <div className="mt-1 text-sm" style={{ color: theme.muted }}>
                {weatherData.location.name} · {describeWeatherCode(weatherData.current.weatherCode, weatherData.current.isDay).label}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Center visualizer canvas */}
      <div className="flex-1 my-8 min-h-[200px] flex flex-col items-center justify-center relative">
        <div className="w-full h-full max-w-5xl max-h-[380px]">
          <AudioVisualizer theme={theme} styleIndex={vizStyle} active={isPlaying} analyser={analyser} />
        </div>
      </div>

      {/* Bottom now playing strip */}
      <div className="flex items-end justify-between gap-8">
        <div className="flex items-center gap-5 min-w-0">
          <VinylArt theme={theme} size={68} spinning={isPlaying} coverUrl={coverUrl} label={title} />
          <div className="min-w-0">
            <div className="text-xs font-medium" style={{ color: theme.accent }}>
              {isPlaying ? 'Tocando no KPlayer TV' : 'Modo Ambiente · Android TV Box'}
            </div>
            <div className="text-2xl font-bold truncate max-w-2xl">{title || 'KPlayer TV'}</div>
            <div className="text-sm truncate max-w-2xl" style={{ color: theme.muted }}>
              {subtitle || 'Pressione qualquer tecla do controle remoto para retornar'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0 text-sm" style={{ color: theme.muted }}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCycleViz();
            }}
            className="px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap shrink-0"
            style={{
              backgroundColor: theme.elevated,
              color: theme.text,
              border: `1px solid ${rgbToRgba(theme.text, 0.14)}`,
            }}
          >
            Visualizador: {VIZ_LABELS[vizStyle % VIZ_LABELS.length]}
          </button>
          <span className="whitespace-nowrap">ESC ou Clique para sair</span>
        </div>
      </div>
    </div>
  );
};
