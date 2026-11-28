import React, { useMemo, useState } from 'react';
import {
  Disc3,
  Heart,
  Maximize2,
  Mic2,
  Music2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { KpTheme } from '../themes';
import type { EqPresetName, MediaTrack, RepeatMode } from '../types';
import { formatTime } from '../utils/media';
import {
  AudioVisualizer,
  VIZ_LABELS,
  VinylArt,
  rgbToRgba,
  themeHairline,
  tvCardStyle,
  tvPanelStyle,
} from './TvMediaVisuals';

const EQ_PRESETS: EqPresetName[] = [
  'Desativada',
  'Flat',
  'Bass Boost',
  'Rock',
  'Pop',
  'Jazz',
  'Classical',
  'Electronic',
];

export const TvMusicView: React.FC<{
  theme: KpTheme;
  tracks: MediaTrack[];
  activeTrack: MediaTrack | null;
  isPlaying: boolean;
  currentMs: number;
  durationMs: number;
  favoriteIds: Set<string>;
  shuffle: boolean;
  repeatMode: RepeatMode;
  eqPreset: EqPresetName;
  vizStyle: number;
  analyser?: AnalyserNode | null;
  onPlayTrack: (track: MediaTrack) => void;
  onTogglePlayPause: () => void;
  onStepTrack: (delta: number) => void;
  onSeekMs: (ms: number) => void;
  onToggleFavorite: (id: string) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onSetEqPreset: (preset: EqPresetName) => void;
  onCycleViz: () => void;
  onImportFiles: () => void;
  onOpenScreensaver: () => void;
}> = ({
  theme,
  tracks,
  activeTrack,
  isPlaying,
  currentMs,
  durationMs,
  favoriteIds,
  shuffle,
  repeatMode,
  eqPreset,
  vizStyle,
  analyser,
  onPlayTrack,
  onTogglePlayPause,
  onStepTrack,
  onSeekMs,
  onToggleFavorite,
  onToggleShuffle,
  onCycleRepeat,
  onSetEqPreset,
  onCycleViz,
  onImportFiles,
  onOpenScreensaver,
}) => {
  const [filter, setFilter] = useState<'all' | 'fav'>('all');
  const [stageTab, setStageTab] = useState<'viz' | 'lyrics' | 'eq'>('viz');

  const visibleTracks = useMemo(() => {
    if (filter === 'fav') return tracks.filter((t) => favoriteIds.has(t.id));
    return tracks;
  }, [tracks, filter, favoriteIds]);

  const activeLyricIdx = useMemo(() => {
    const lines = activeTrack?.lyrics;
    if (!lines || lines.length === 0) return -1;
    let found = 0;
    for (let i = 0; i < lines.length; i++) {
      if (currentMs >= lines[i].timeMs) found = i;
      else break;
    }
    return found;
  }, [activeTrack?.lyrics, currentMs]);

  const progressPct = durationMs > 0 ? Math.min(100, (currentMs / durationMs) * 100) : 0;

  return (
    <div className="flex gap-6 h-full min-h-0">
      {/* Left: Music Library */}
      <div className="w-[44%] min-w-[340px] flex flex-col min-h-0">
        <div
          className="flex items-center justify-between gap-3 pb-4 mb-4"
          style={{ borderBottom: `1px solid ${themeHairline(theme)}` }}
        >
          <div
            className="flex items-center gap-1 p-1 rounded-xl"
            style={{ backgroundColor: theme.panel, border: `1px solid ${themeHairline(theme)}` }}
          >
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="px-3.5 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap"
              style={{
                backgroundColor: filter === 'all' ? theme.accent : 'transparent',
                color: filter === 'all' ? (theme.isLight ? '#ffffff' : '#080b0d') : theme.muted,
              }}
            >
              Todas ({tracks.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('fav')}
              className="px-3.5 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap"
              style={{
                backgroundColor: filter === 'fav' ? theme.accent : 'transparent',
                color: filter === 'fav' ? (theme.isLight ? '#ffffff' : '#080b0d') : theme.muted,
              }}
            >
              Favoritas ({favoriteIds.size})
            </button>
          </div>

          <button
            type="button"
            onClick={onImportFiles}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap"
            style={tvPanelStyle(theme, true)}
          >
            <Upload className="w-4 h-4" />
            Importar Áudio / .LRC
          </button>
        </div>

        <div className="flex-1 overflow-y-auto kp-scroll pr-2 space-y-2">
          {visibleTracks.length === 0 ? (
            <div
              className="p-10 rounded-2xl text-center"
              style={tvPanelStyle(theme)}
            >
              <Music2 className="w-9 h-9 mx-auto mb-3" style={{ color: theme.muted }} />
              <p className="font-semibold">Nenhuma música nesta lista</p>
              <p className="text-sm mt-1" style={{ color: theme.muted }}>
                Importe arquivos .mp3, .flac, .wav ou letras .lrc do seu TV Box ou pen drive.
              </p>
            </div>
          ) : (
            visibleTracks.map((track) => {
              const isCurrent = activeTrack?.id === track.id;
              const isFav = favoriteIds.has(track.id);
              return (
                <div
                  key={track.id}
                  onClick={() => onPlayTrack(track)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onPlayTrack(track);
                    }
                  }}
                  className="p-3.5 rounded-xl cursor-pointer transition-colors flex items-center gap-3.5"
                  style={tvCardStyle(theme, isCurrent)}
                >
                  <VinylArt
                    theme={theme}
                    size={44}
                    spinning={isCurrent && isPlaying}
                    coverUrl={track.coverUrl}
                    label={track.title}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold truncate">{track.title}</div>
                    <div className="text-xs truncate mt-0.5 tabular-nums" style={{ color: theme.muted }}>
                      {track.artist} · {track.format} · {formatTime(track.durationMs)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(track.id);
                    }}
                    className="p-2 rounded-lg hover:bg-white/10"
                    aria-label="Favoritar faixa"
                  >
                    <Heart
                      className="w-4 h-4"
                      style={{
                        color: isFav ? theme.accent : theme.muted,
                        fill: isFav ? theme.accent : 'none',
                      }}
                    />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Hi-Fi Now Playing Stage + Visualizer + Lyrics + EQ */}
      <div
        className="flex-1 min-w-0 rounded-2xl p-6 flex flex-col justify-between min-h-0"
        style={tvPanelStyle(theme)}
      >
        {/* Top Stage Header */}
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-4 min-w-0">
            <VinylArt
              theme={theme}
              size={64}
              spinning={Boolean(activeTrack && isPlaying)}
              coverUrl={activeTrack?.coverUrl}
              label={activeTrack?.title}
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold" style={{ color: theme.accent }}>
                {activeTrack ? 'Reprodutor Hi-Fi · Android TV' : 'Selecione uma música'}
              </div>
              <h2 className="text-2xl font-bold truncate">
                {activeTrack?.title || 'Nenhuma faixa selecionada'}
              </h2>
              <p className="text-sm truncate" style={{ color: theme.muted }}>
                {activeTrack ? `${activeTrack.artist} · ${activeTrack.album}` : 'Escolha uma faixa à esquerda'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {[
              { id: 'viz', label: 'Visualizador', icon: Sparkles },
              { id: 'lyrics', label: 'Letras', icon: Mic2 },
              { id: 'eq', label: 'Equalizador', icon: SlidersHorizontal },
            ].map((t) => {
              const Icon = t.icon;
              const active = stageTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStageTab(t.id as 'viz' | 'lyrics' | 'eq')}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: active ? theme.accent : theme.elevated,
                    color: active ? (theme.isLight ? '#ffffff' : '#080b0d') : theme.text,
                  }}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Center Stage Body */}
        <div
          className="flex-1 min-h-0 rounded-xl overflow-hidden p-4 flex flex-col justify-center"
          style={{ backgroundColor: theme.bg, border: `1px solid ${themeHairline(theme)}` }}
        >
          {stageTab === 'viz' && (
            <div className="w-full h-full flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs mb-2">
                <span style={{ color: theme.muted }}>
                  Estilo: <strong style={{ color: theme.text }}>{VIZ_LABELS[vizStyle % VIZ_LABELS.length]}</strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onCycleViz}
                    className="px-3 py-1 rounded-md font-medium"
                    style={{ backgroundColor: theme.elevated, color: theme.text }}
                  >
                    Trocar visualizador
                  </button>
                  <button
                    type="button"
                    onClick={onOpenScreensaver}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-md font-medium"
                    style={{ backgroundColor: theme.elevated, color: theme.text }}
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    Tela Cheia TV
                  </button>
                </div>
              </div>
              <div className="flex-1 min-h-[150px]">
                <AudioVisualizer
                  theme={theme}
                  styleIndex={vizStyle}
                  active={Boolean(activeTrack && isPlaying)}
                  analyser={analyser}
                />
              </div>
            </div>
          )}

          {stageTab === 'lyrics' && (
            <div className="h-full overflow-y-auto kp-scroll px-4 py-2 space-y-3">
              {activeTrack?.lyrics && activeTrack.lyrics.length > 0 ? (
                activeTrack.lyrics.map((line, i) => {
                  const isCurrent = i === activeLyricIdx;
                  return (
                    <button
                      key={`${line.timeMs}-${i}`}
                      type="button"
                      onClick={() => onSeekMs(line.timeMs)}
                      className="block w-full text-left transition-all py-1.5"
                      style={{
                        color: isCurrent ? theme.accent : theme.muted,
                        fontSize: isCurrent ? '1.35rem' : '1.05rem',
                        fontWeight: isCurrent ? 700 : 500,
                      }}
                    >
                      {line.text}
                    </button>
                  );
                })
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center">
                  <Disc3 className="w-10 h-10 mb-3" style={{ color: theme.muted }} />
                  <p className="font-semibold">Sem letras sincronizadas (.LRC)</p>
                  <p className="text-sm mt-1 max-w-sm" style={{ color: theme.muted }}>
                    Importe um arquivo .lrc com o mesmo nome da música para acompanhar na TV.
                  </p>
                </div>
              )}
            </div>
          )}

          {stageTab === 'eq' && (
            <div className="p-2">
              <div className="text-sm font-semibold mb-3">Preset do Equalizador (Web Audio)</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {EQ_PRESETS.map((preset) => {
                  const active = eqPreset === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onSetEqPreset(preset)}
                      className="px-4 py-3 rounded-xl text-sm font-semibold transition-colors"
                      style={{
                        backgroundColor: active ? theme.accent : theme.panel,
                        color: active ? (theme.isLight ? '#ffffff' : '#080b0d') : theme.text,
                        border: `1px solid ${themeHairline(theme)}`,
                      }}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Transport Bar */}
        <div className="mt-5">
          <div
            className="w-full h-2 rounded-full cursor-pointer overflow-hidden"
            style={{ backgroundColor: rgbToRgba(theme.text, 0.14) }}
            onClick={(e) => {
              if (!durationMs) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              onSeekMs(durationMs * ratio);
            }}
          >
            <div
              className="h-full rounded-full transition-all duration-150"
              style={{ width: `${progressPct}%`, backgroundColor: theme.accent }}
            />
          </div>
          <div className="flex justify-between text-xs mt-1.5 tabular-nums" style={{ color: theme.muted }}>
            <span>{formatTime(currentMs)}</span>
            <span>{formatTime(durationMs)}</span>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <button
              type="button"
              onClick={onToggleShuffle}
              className="p-2.5 rounded-xl transition-colors"
              style={{
                backgroundColor: shuffle ? rgbToRgba(theme.accent, 0.18) : theme.elevated,
                color: shuffle ? theme.accent : theme.muted,
              }}
              title="Aleatório"
            >
              <Shuffle className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onStepTrack(-1)}
                className="p-3 rounded-xl"
                style={{ backgroundColor: theme.elevated, color: theme.text }}
                title="Faixa anterior"
              >
                <SkipBack className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={onTogglePlayPause}
                className="w-14 h-14 rounded-full flex items-center justify-center transition-transform active:scale-95"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.isLight ? '#ffffff' : '#080b0d',
                }}
                title="Tocar / Pausar"
              >
                {isPlaying ? (
                  <Pause className="w-6 h-6 fill-current" />
                ) : (
                  <Play className="w-6 h-6 fill-current ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onStepTrack(1)}
                className="p-3 rounded-xl"
                style={{ backgroundColor: theme.elevated, color: theme.text }}
                title="Próxima faixa"
              >
                <SkipForward className="w-5 h-5" />
              </button>
            </div>

            <button
              type="button"
              onClick={onCycleRepeat}
              className="p-2.5 rounded-xl transition-colors"
              style={{
                backgroundColor: repeatMode > 0 ? rgbToRgba(theme.accent, 0.18) : theme.elevated,
                color: repeatMode > 0 ? theme.accent : theme.muted,
              }}
              title="Repetir"
            >
              {repeatMode === 1 ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
