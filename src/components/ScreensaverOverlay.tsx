import React, { useEffect, useMemo, useState } from 'react';
import { Shuffle } from 'lucide-react';
import type { KpTheme } from '../themes';
import type { WeatherData } from '../types';
import { AudioVisualizer, VIZ_LABELS, VinylArt, rgbToRgba } from './TvMediaVisuals';
import { describeWeatherCode } from '../utils/weather';
import { FlixDuoClock, FlixSunArc } from './FlixWidgets';
import {
  FLIX_SCENERY_SCENES,
  formatTemperature,
  type FlixLauncherConfig,
} from '../flixSettings';

export const SCREENSAVER_TIMEOUT_OPTIONS = [0, 30, 60, 120, 300] as const;
export const SCREENSAVER_VIZ_LABELS = VIZ_LABELS;

export function formatScreensaverTimeout(sec: number): string {
  if (!sec || sec <= 0) return 'Nunca';
  if (sec < 60) return `${sec}s`;
  return `${Math.round(sec / 60)} min`;
}

export const ScreensaverOverlay: React.FC<{
  theme: KpTheme;
  flixConfig?: FlixLauncherConfig;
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
  flixConfig,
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
  const scenes = useMemo(() => FLIX_SCENERY_SCENES.filter((s) => !s.isPlain), []);
  const initialIdx = useMemo(() => {
    const idx = scenes.findIndex((s) => s.id === flixConfig?.sceneryId);
    return idx >= 0 ? idx : 0;
  }, [scenes, flixConfig?.sceneryId]);

  const [sceneIdx, setSceneIdx] = useState(initialIdx);

  useEffect(() => {
    setSceneIdx(initialIdx);
  }, [initialIdx]);

  // Auto-cycle ambient aerial scenery every 45 seconds
  useEffect(() => {
    const id = window.setInterval(() => {
      setSceneIdx((i) => (i + 1) % scenes.length);
    }, 45000);
    return () => window.clearInterval(id);
  }, [scenes.length]);

  const activeScene = scenes[sceneIdx % scenes.length] || scenes[0];
  const tempUnit = flixConfig?.tempUnit ?? 'c';

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between p-10 sm:p-14 cursor-pointer select-none overflow-hidden bg-black text-white"
      onClick={onDismiss}
    >
      {/* Full-bleed Aerial Scenery Photography with Slow Ken Burns Drift */}
      {activeScene?.url && (
        <img
          key={activeScene.id}
          src={activeScene.url}
          alt={activeScene.label}
          referrerPolicy="no-referrer"
          className="flix-scenery-drift absolute inset-0 w-full h-full object-cover opacity-90 transition-opacity duration-1000"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/15 to-black/75" />

      {/* Top Ambient Duo Clock, Sun Arc & Weather */}
      <div className="relative z-10 flex items-start justify-between gap-8">
        <div className="flex flex-wrap items-end gap-8">
          {showClock && (
            <FlixDuoClock
              style={flixConfig?.clockStyle ?? 'duo'}
              format={flixConfig?.clockFormat ?? '24'}
              sizeClass="text-6xl sm:text-7xl"
              showGreeting={flixConfig?.showGreeting ?? true}
              showDate={flixConfig?.showDate ?? true}
            />
          )}
          {(flixConfig?.showSunArc ?? true) && (
            <div className="pb-2">
              <FlixSunArc
                sunrise={weatherData?.daily?.[0]?.sunrise}
                sunset={weatherData?.daily?.[0]?.sunset}
              />
            </div>
          )}
        </div>

        <div className="text-right">
          {weatherData && (
            <div>
              <div className="text-4xl font-semibold tabular-nums drop-shadow-md">
                {formatTemperature(weatherData.current.temp, tempUnit)}
              </div>
              <div className="mt-1 text-sm text-white/80">
                {weatherData.location.name} ·{' '}
                {describeWeatherCode(weatherData.current.weatherCode, weatherData.current.isDay).label}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Center Audio Visualizer only when music/radio is actively playing */}
      <div className="relative z-10 flex-1 my-6 min-h-[160px] flex flex-col items-center justify-center">
        {isPlaying && (
          <div className="w-full h-full max-w-4xl max-h-[260px] opacity-85">
            <AudioVisualizer theme={theme} styleIndex={vizStyle} active={isPlaying} analyser={analyser} />
          </div>
        )}
      </div>

      {/* Bottom Scenery Name + Now Playing + Controls */}
      <div className="relative z-10 flex flex-wrap items-end justify-between gap-6">
        <div className="flex items-center gap-5 min-w-0">
          {isPlaying ? (
            <>
              <VinylArt theme={theme} size={64} spinning={isPlaying} coverUrl={coverUrl} label={title} />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white/70">Tocando no KPlayer TV</div>
                <div className="text-2xl font-bold truncate max-w-2xl">{title || 'KPlayer TV'}</div>
                <div className="text-sm text-white/75 truncate max-w-2xl">{subtitle}</div>
              </div>
            </>
          ) : (
            <div>
              <div className="text-xs font-semibold uppercase tracking-widest text-white/60">
                {activeScene.category}
              </div>
              <div className="text-2xl font-bold text-white mt-0.5">{activeScene.label}</div>
              <div className="text-sm text-white/70 mt-0.5">{activeScene.location}</div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0 text-xs sm:text-sm text-white/80">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSceneIdx((i) => (i + 1) % scenes.length);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/14 hover:bg-white/24 backdrop-blur-md font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Próxima paisagem
          </button>

          {isPlaying && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCycleViz();
              }}
              className="px-4 py-2 rounded-full font-medium transition-colors whitespace-nowrap shrink-0"
              style={{
                backgroundColor: rgbToRgba(theme.elevated, 0.72),
                border: '1px solid rgba(255,255,255,0.16)',
              }}
            >
              Visual: {VIZ_LABELS[vizStyle % VIZ_LABELS.length]}
            </button>
          )}
          <span className="hidden md:inline text-white/60 whitespace-nowrap">
            Pressione qualquer tecla para voltar
          </span>
        </div>
      </div>
    </div>
  );
};
