import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Heart, Pause, Play, Radio, RefreshCw, Search } from 'lucide-react';
import type { KpTheme } from '../themes';
import type { RadioStation } from '../types';
import { themeHairline, tvCardStyle, tvPanelStyle } from './TvMediaVisuals';

const RADIO_CATS = [
  'Brasil',
  'Mais ouvidas',
  'Pop',
  'Rock',
  'Notícias',
  'Minhas Rádios',
  'Favoritas',
] as const;

export const TvRadioView: React.FC<{
  theme: KpTheme;
  activeRadio: RadioStation | null;
  isPlaying: boolean;
  favoriteRadios: RadioStation[];
  onPlayStation: (station: RadioStation) => void;
  onToggleFavorite: (station: RadioStation) => void;
}> = ({
  theme,
  activeRadio,
  isPlaying,
  favoriteRadios,
  onPlayStation,
  onToggleFavorite,
}) => {
  const [category, setCategory] = useState<(typeof RADIO_CATS)[number]>('Brasil');
  const [stations, setStations] = useState<RadioStation[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');

  const favIds = useMemo(() => new Set(favoriteRadios.map((r) => r.uuid)), [favoriteRadios]);

  const loadStations = useCallback(
    async (cat: (typeof RADIO_CATS)[number], force = false) => {
      if (cat === 'Favoritas') {
        setStations(favoriteRadios);
        return;
      }
      setLoading(true);
      try {
        if (cat === 'Minhas Rádios') {
          const res = await fetch('/api/user-radios');
          const data = (await res.json()) as { stations?: RadioStation[] };
          setStations(Array.isArray(data.stations) ? data.stations : []);
        } else {
          const res = await fetch(
            `/api/radio?category=${encodeURIComponent(cat)}${force ? '&refresh=1' : ''}`
          );
          const data = (await res.json()) as { stations?: RadioStation[] };
          setStations(Array.isArray(data.stations) ? data.stations : []);
        }
      } catch {
        setStations([]);
      } finally {
        setLoading(false);
      }
    },
    [favoriteRadios]
  );

  useEffect(() => {
    void loadStations(category, false);
  }, [category, loadStations]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return stations;
    return stations.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.tags || '').toLowerCase().includes(q) ||
        (s.country || '').toLowerCase().includes(q)
    );
  }, [stations, query]);

  return (
    <div className="flex flex-col h-full min-h-0">
      <div
        className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-5"
        style={{ borderBottom: `1px solid ${themeHairline(theme)}` }}
      >
        <div
          className="flex items-center gap-1 p-1 rounded-xl overflow-x-auto"
          style={{ backgroundColor: theme.panel, border: `1px solid ${themeHairline(theme)}` }}
        >
          {RADIO_CATS.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className="px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: active ? theme.accent : 'transparent',
                  color: active ? (theme.isLight ? '#ffffff' : '#080b0d') : theme.muted,
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl w-64" style={tvPanelStyle(theme)}>
            <Search className="w-4 h-4 shrink-0" style={{ color: theme.muted }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar estação FM ou gênero..."
              className="bg-transparent outline-none text-sm w-full"
              style={{ color: theme.text }}
            />
          </div>
          <button
            type="button"
            onClick={() => void loadStations(category, true)}
            className="p-2.5 rounded-xl"
            style={tvPanelStyle(theme)}
            title="Atualizar estações"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl animate-pulse" style={{ backgroundColor: theme.panel }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div
          className="flex-1 rounded-2xl flex flex-col items-center justify-center p-10 text-center"
          style={tvPanelStyle(theme)}
        >
          <Radio className="w-10 h-10 mb-3" style={{ color: theme.muted }} />
          <p className="text-base font-semibold">Nenhuma estação encontrada</p>
          <p className="text-sm mt-1" style={{ color: theme.muted }}>
            Experimente outra categoria ou salve suas estações favoritas com o coração.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 overflow-y-auto kp-scroll pr-2">
          {filtered.map((st) => {
            const isCurrent = activeRadio?.uuid === st.uuid;
            const isFav = favIds.has(st.uuid);
            return (
              <div
                key={st.uuid}
                onClick={() => onPlayStation(st)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onPlayStation(st);
                  }
                }}
                className="p-4 rounded-xl cursor-pointer transition-transform duration-150 hover:scale-[1.015] flex items-center gap-3.5"
                style={tvCardStyle(theme, isCurrent)}
              >
                <div
                  className="w-12 h-12 rounded-xl shrink-0 flex items-center justify-center overflow-hidden"
                  style={{ backgroundColor: theme.elevated }}
                >
                  {st.favicon ? (
                    <img
                      src={st.favicon}
                      alt={st.name}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-contain p-1"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <Radio className="w-5 h-5" style={{ color: theme.accent }} />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold truncate">{st.name}</div>
                  <div className="text-xs mt-1 truncate tabular-nums" style={{ color: theme.muted }}>
                    {st.country || 'Brasil'} · {st.codec || 'MP3'}
                    {st.bitrate ? ` · ${st.bitrate} kbps` : ''}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(st);
                    }}
                    className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                    aria-label="Favoritar rádio"
                  >
                    <Heart
                      className="w-4 h-4"
                      style={{
                        color: isFav ? theme.accent : theme.muted,
                        fill: isFav ? theme.accent : 'none',
                      }}
                    />
                  </button>
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center"
                    style={{
                      backgroundColor: isCurrent ? theme.accent : theme.elevated,
                      color: isCurrent ? (theme.isLight ? '#ffffff' : '#080b0d') : theme.text,
                    }}
                  >
                    {isCurrent && isPlaying ? (
                      <Pause className="w-4 h-4 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
