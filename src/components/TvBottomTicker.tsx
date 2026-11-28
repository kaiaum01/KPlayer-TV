import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CloudSun,
  Newspaper,
  Pause,
  Play,
  Radio,
  Trophy,
  Tv,
} from 'lucide-react';
import type {
  FootballMatch,
  IptvChannel,
  MediaTrack,
  NewsArticle,
  RadioStation,
  WeatherData,
} from '../types';
import type { KpTheme } from '../themes';
import type { LauncherTarget } from './TvLauncherHome';
import { describeWeatherCode } from '../utils/weather';
import { rgbToRgba, themeHairline } from './TvMediaVisuals';

interface TvBottomTickerProps {
  theme: KpTheme;
  weatherData: WeatherData | null;
  headlines: NewsArticle[];
  matches: FootballMatch[];
  favoriteTeam: string;
  quickChannels: IptvChannel[];
  activeRadio: RadioStation | null;
  activeTrack: MediaTrack | null;
  isAudioPlaying: boolean;
  onNavigate: (target: LauncherTarget) => void;
  onOpenMatch: (match: FootballMatch) => void;
  onPlayChannel?: (channel: IptvChannel) => void;
}

type TickerSlideKey = 'weather' | 'news' | 'team' | 'live';

const SLIDES: { key: TickerSlideKey; label: string }[] = [
  { key: 'weather', label: 'Clima' },
  { key: 'news', label: 'Notícias' },
  { key: 'team', label: 'Meu Time' },
  { key: 'live', label: 'Ao Vivo' },
];

const ROTATE_INTERVAL_MS = 6500;

function normalizeClubName(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export const TvBottomTicker: React.FC<TvBottomTickerProps> = ({
  theme,
  weatherData,
  headlines,
  matches,
  favoriteTeam,
  quickChannels,
  activeRadio,
  activeTrack,
  isAudioPlaying,
  onNavigate,
  onOpenMatch,
  onPlayChannel,
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [newsIdx, setNewsIdx] = useState(0);
  const [liveIdx, setLiveIdx] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [cycleTick, setCycleTick] = useState(0);

  const isPaused = userPaused || hoverPaused;
  const activeSlide = SLIDES[activeIdx]?.key || 'weather';

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => {
        const next = (prev + 1) % SLIDES.length;
        if (SLIDES[next].key === 'news' && headlines.length > 0) {
          setNewsIdx((n) => (n + 1) % headlines.length);
        }
        if (SLIDES[next].key === 'live' && quickChannels.length > 0) {
          setLiveIdx((c) => (c + 1) % Math.min(quickChannels.length, 12));
        }
        return next;
      });
      setCycleTick((t) => t + 1);
    }, ROTATE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, headlines.length, quickChannels.length]);

  const selectSlide = (idx: number) => {
    const normalized = ((idx % SLIDES.length) + SLIDES.length) % SLIDES.length;
    setActiveIdx(normalized);
    setCycleTick((t) => t + 1);
  };

  const favoriteMatch = useMemo(() => {
    const needle = normalizeClubName(favoriteTeam);
    if (needle.length >= 3) {
      const matched = matches.find((m) => {
        const h = normalizeClubName(m.home);
        const a = normalizeClubName(m.away);
        return (
          h.includes(needle) ||
          needle.includes(h) ||
          a.includes(needle) ||
          needle.includes(a)
        );
      });
      if (matched) return matched;
    }
    return matches.find((m) => m.state === 'in') || matches[0] || null;
  }, [matches, favoriteTeam]);

  const isFavoriteClubMatch = useMemo(() => {
    if (!favoriteMatch) return false;
    const needle = normalizeClubName(favoriteTeam);
    if (needle.length < 3) return false;
    const h = normalizeClubName(favoriteMatch.home);
    const a = normalizeClubName(favoriteMatch.away);
    return (
      h.includes(needle) ||
      needle.includes(h) ||
      a.includes(needle) ||
      needle.includes(a)
    );
  }, [favoriteMatch, favoriteTeam]);

  const liveMatchesCount = useMemo(
    () => matches.filter((m) => m.state === 'in').length,
    [matches],
  );

  const featuredChannel = useMemo(() => {
    if (quickChannels.length === 0) return null;
    const withEpg = quickChannels.filter((c) => Boolean(c.epgNow?.title));
    const pool = withEpg.length > 0 ? withEpg : quickChannels;
    return pool[liveIdx % pool.length] || pool[0];
  }, [quickChannels, liveIdx]);

  const activeHeadline = headlines.length > 0 ? headlines[newsIdx % headlines.length] : null;
  const hasRealLiveSignal =
    liveMatchesCount > 0 ||
    quickChannels.length > 0 ||
    Boolean(activeRadio && isAudioPlaying);

  const badgeIcon =
    activeSlide === 'weather' ? (
      <CloudSun className="w-4 h-4 shrink-0" />
    ) : activeSlide === 'news' ? (
      <Newspaper className="w-4 h-4 shrink-0" />
    ) : activeSlide === 'team' ? (
      <Trophy className="w-4 h-4 shrink-0" />
    ) : activeRadio && isAudioPlaying ? (
      <Radio className="w-4 h-4 shrink-0" />
    ) : (
      <Tv className="w-4 h-4 shrink-0" />
    );

  const badgeBg =
    activeSlide === 'live'
      ? '#dc2626'
      : theme.accent;

  const badgeFg =
    activeSlide === 'live'
      ? '#ffffff'
      : theme.isLight
        ? '#ffffff'
        : '#080a0c';

  const handlePrimaryClick = () => {
    if (activeSlide === 'weather') {
      onNavigate('weather');
      return;
    }
    if (activeSlide === 'news') {
      onNavigate('news');
      return;
    }
    if (activeSlide === 'team') {
      if (favoriteMatch) {
        onOpenMatch(favoriteMatch);
      } else {
        onNavigate('sports');
      }
      return;
    }
    if (featuredChannel && onPlayChannel) {
      onPlayChannel(featuredChannel);
    } else {
      onNavigate('iptv-live');
    }
  };

  return (
    <aside
      aria-label="Faixa informativa ao vivo"
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocusCapture={() => setHoverPaused(true)}
      onBlurCapture={() => setHoverPaused(false)}
      className="relative z-20 shrink-0 h-12 border-t flex items-stretch select-none backdrop-blur-md overflow-hidden"
      style={{
        backgroundColor: rgbToRgba(theme.panel, 0.94),
        borderColor: themeHairline(theme, true),
        color: theme.text,
      }}
    >
      {/* Left Broadcast Channel Block */}
      <button
        type="button"
        onClick={() => selectSlide(activeIdx + 1)}
        className="w-32 sm:w-36 shrink-0 px-3.5 flex items-center justify-center gap-2 text-xs font-bold tracking-wide whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70"
        style={{
          backgroundColor: badgeBg,
          color: badgeFg,
        }}
        title="Alternar categoria da faixa inferior"
      >
        {badgeIcon}
        <span>{SLIDES[activeIdx].label}</span>
      </button>

      {/* Center Animated Broadcast Content Stage */}
      <button
        type="button"
        onClick={handlePrimaryClick}
        className="flex-1 min-w-0 px-4 sm:px-5 flex items-center text-left overflow-hidden transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset"
        style={{ ['--tw-ring-color' as string]: theme.accent }}
      >
        <div
          key={`${activeSlide}-${newsIdx}-${liveIdx}-${cycleTick}`}
          className="kp-ticker-in w-full min-w-0 flex items-center gap-3 overflow-hidden"
        >
          {activeSlide === 'weather' && (
            <div className="flex items-center gap-3 min-w-0 w-full text-xs sm:text-sm">
              {weatherData ? (
                <>
                  <span className="font-extrabold tabular-nums whitespace-nowrap shrink-0" style={{ color: theme.accent }}>
                    {Math.round(weatherData.current.temp)}°C
                  </span>
                  <span className="font-semibold truncate shrink-0 max-w-[180px] sm:max-w-[240px]">
                    {weatherData.location.name} · {describeWeatherCode(weatherData.current.weatherCode, weatherData.current.isDay).label}
                  </span>
                  {weatherData.daily.length > 0 && (
                    <div
                      className="hidden md:flex items-center gap-2.5 text-xs tabular-nums truncate min-w-0"
                      style={{ color: theme.muted }}
                    >
                      <span aria-hidden="true">·</span>
                      {weatherData.daily.slice(0, 4).map((day, idx) => (
                        <React.Fragment key={day.date}>
                          {idx > 0 && <span aria-hidden="true">/</span>}
                          <span className="whitespace-nowrap">
                            {day.dayLabel} {Math.round(day.tempMax)}°/{Math.round(day.tempMin)}°
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <span className="text-xs sm:text-sm truncate" style={{ color: theme.muted }}>
                  Atualizando previsão do tempo local e tendência da semana...
                </span>
              )}
            </div>
          )}

          {activeSlide === 'news' && (
            <div className="flex items-center gap-2.5 min-w-0 w-full text-xs sm:text-sm">
              {activeHeadline ? (
                <>
                  <span
                    className="font-bold whitespace-nowrap shrink-0"
                    style={{ color: theme.accent }}
                  >
                    {activeHeadline.source}
                  </span>
                  <span aria-hidden="true" style={{ color: theme.muted }}>
                    ·
                  </span>
                  <span className="font-semibold truncate min-w-0">
                    {activeHeadline.title}
                  </span>
                  {activeHeadline.categoryLabel && (
                    <span
                      className="hidden lg:inline whitespace-nowrap shrink-0 text-xs"
                      style={{ color: theme.muted }}
                    >
                      · {activeHeadline.categoryLabel}
                    </span>
                  )}
                </>
              ) : (
                <span className="truncate" style={{ color: theme.muted }}>
                  Sincronizando manchetes de última hora do Brasil e do mundo...
                </span>
              )}
            </div>
          )}

          {activeSlide === 'team' && (
            <div className="flex items-center gap-2.5 min-w-0 w-full text-xs sm:text-sm">
              {favoriteMatch ? (
                <>
                  <span
                    className="font-bold whitespace-nowrap shrink-0"
                    style={{ color: favoriteMatch.state === 'in' ? '#ef4444' : theme.accent }}
                  >
                    {isFavoriteClubMatch ? favoriteTeam : favoriteMatch.league}
                  </span>
                  <span aria-hidden="true" style={{ color: theme.muted }}>
                    ·
                  </span>
                  <span className="font-bold truncate">
                    {favoriteMatch.home}{' '}
                    <span className="tabular-nums font-extrabold mx-1" style={{ color: theme.accent }}>
                      {favoriteMatch.score}
                    </span>{' '}
                    {favoriteMatch.away}
                  </span>
                  <span
                    className="hidden sm:inline whitespace-nowrap shrink-0 text-xs tabular-nums"
                    style={{ color: theme.muted }}
                  >
                    · {favoriteMatch.status}
                  </span>
                  <span
                    className="hidden lg:inline whitespace-nowrap shrink-0 text-xs"
                    style={{ color: theme.muted }}
                  >
                    · Ver estatísticas
                  </span>
                </>
              ) : (
                <span className="truncate" style={{ color: theme.muted }}>
                  {favoriteTeam} · Aguardando placares e próximos jogos da rodada
                </span>
              )}
            </div>
          )}

          {activeSlide === 'live' && (
            <div className="flex items-center gap-2.5 min-w-0 w-full text-xs sm:text-sm">
              {hasRealLiveSignal && (
                <span
                  className="w-2 h-2 rounded-full bg-red-500 shrink-0"
                  aria-hidden="true"
                />
              )}
              {activeRadio && isAudioPlaying ? (
                <>
                  <span className="font-bold whitespace-nowrap shrink-0" style={{ color: theme.accent }}>
                    No ar agora
                  </span>
                  <span aria-hidden="true" style={{ color: theme.muted }}>
                    ·
                  </span>
                  <span className="font-semibold truncate">
                    Rádio {activeRadio.name}
                  </span>
                  <span className="hidden md:inline whitespace-nowrap shrink-0 text-xs tabular-nums" style={{ color: theme.muted }}>
                    · {quickChannels.length} canais de TV ao vivo
                  </span>
                </>
              ) : activeTrack && isAudioPlaying ? (
                <>
                  <span className="font-bold whitespace-nowrap shrink-0" style={{ color: theme.accent }}>
                    Tocando
                  </span>
                  <span aria-hidden="true" style={{ color: theme.muted }}>
                    ·
                  </span>
                  <span className="font-semibold truncate">
                    {activeTrack.title} — {activeTrack.artist}
                  </span>
                  <span className="hidden md:inline whitespace-nowrap shrink-0 text-xs tabular-nums" style={{ color: theme.muted }}>
                    · {quickChannels.length} canais ao vivo
                  </span>
                </>
              ) : featuredChannel ? (
                <>
                  <span className="font-bold whitespace-nowrap shrink-0" style={{ color: '#ef4444' }}>
                    {quickChannels.length} canais no ar
                  </span>
                  <span aria-hidden="true" style={{ color: theme.muted }}>
                    ·
                  </span>
                  <span className="font-semibold truncate">
                    {featuredChannel.name}
                    {featuredChannel.epgNow?.title ? ` — ${featuredChannel.epgNow.title}` : ''}
                  </span>
                  {liveMatchesCount > 0 && (
                    <span className="hidden lg:inline whitespace-nowrap shrink-0 text-xs tabular-nums" style={{ color: theme.muted }}>
                      · {liveMatchesCount} {liveMatchesCount === 1 ? 'jogo ao vivo' : 'jogos ao vivo'}
                    </span>
                  )}
                </>
              ) : (
                <span className="truncate" style={{ color: theme.muted }}>
                  {liveMatchesCount > 0
                    ? `${liveMatchesCount} partidas esportivas ao vivo · Abrir grade de canais IPTV`
                    : 'Grade de TV ao vivo e rádios pronta para sintonizar'}
                </span>
              )}
            </div>
          )}
        </div>
      </button>

      {/* Right Interactive Category Switcher & Playback Controls */}
      <div
        className="shrink-0 px-3 flex items-center gap-1.5 border-l"
        style={{ borderColor: themeHairline(theme, false) }}
      >
        <div className="hidden xl:flex items-center gap-1 mr-1">
          {SLIDES.map((s, idx) => {
            const selected = idx === activeIdx;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => selectSlide(idx)}
                className="px-2 py-1 rounded text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors"
                style={{
                  backgroundColor: selected ? rgbToRgba(theme.accent, 0.2) : 'transparent',
                  color: selected ? theme.accent : theme.muted,
                }}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => selectSlide(activeIdx - 1)}
          className="w-8 h-8 rounded flex items-center justify-center transition-colors hover:bg-white/10"
          style={{ color: theme.muted }}
          aria-label="Item anterior"
          title="Item anterior"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => setUserPaused((p) => !p)}
          className="w-8 h-8 rounded flex items-center justify-center transition-colors hover:bg-white/10"
          style={{ color: userPaused ? theme.accent : theme.muted }}
          aria-label={userPaused ? 'Retomar rotação' : 'Pausar rotação'}
          title={userPaused ? 'Retomar rotação' : 'Pausar rotação'}
        >
          {userPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => selectSlide(activeIdx + 1)}
          className="w-8 h-8 rounded flex items-center justify-center transition-colors hover:bg-white/10"
          style={{ color: theme.muted }}
          aria-label="Próximo item"
          title="Próximo item"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Subtle Bottom Progress Line */}
      {!isPaused && (
        <div
          key={`prog-${activeIdx}-${cycleTick}`}
          className="kp-ticker-progress pointer-events-none absolute left-0 right-0 bottom-0 h-[2px]"
          style={{ backgroundColor: badgeBg }}
        />
      )}
    </aside>
  );
};
