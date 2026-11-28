import React, { useEffect, useMemo, useState } from 'react';
import {
  AppWindow,
  ChevronRight,
  CloudSun,
  Film,
  HardDrive,
  History,
  Home,
  Music2,
  Newspaper,
  Pause,
  Play,
  Radio,
  Sparkles,
  Star,
  Trophy,
  Tv,
} from 'lucide-react';
import type { KpTheme } from '../themes';
import type {
  FootballMatch,
  IptvChannel,
  MediaTrack,
  NewsArticle,
  RadioStation,
  RecentMediaItem,
  WeatherData,
} from '../types';
import { describeWeatherCode, formatWeatherLocationShort } from '../utils/weather';
import { VinylArt, rgbToRgba, themeHairline } from './TvMediaVisuals';
import { WeatherGlyph } from './TvWeatherView';
import gtvSportsImg from '../assets/images/gtv_shelf_sports_1795881331270.jpg';
import gtvMusicImg from '../assets/images/gtv_shelf_music_1795881332643.jpg';
import wpCinemaImg from '../assets/images/tv_launcher_wallpaper_cinema_1795838852849.jpg';

export interface PinnedTvApp {
  id: string;
  name: string;
  category: string;
  packageName: string;
  accentHex: string;
  pinned: boolean;
  url?: string;
}

export type LauncherTarget =
  | 'iptv-live'
  | 'iptv-movies'
  | 'iptv-series'
  | 'radio'
  | 'music'
  | 'videos'
  | 'sports'
  | 'news'
  | 'weather'
  | 'storage'
  | 'apps'
  | 'settings';

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

const POPULAR_CLUBS = [
  'Flamengo',
  'Palmeiras',
  'Corinthians',
  'São Paulo',
  'Vasco',
  'Botafogo',
  'Grêmio',
  'Internacional',
  'Atlético-MG',
  'Cruzeiro',
  'Fluminense',
  'Santos',
  'Bahia',
  'Real Madrid',
  'Barcelona',
];

function normalizeClubName(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

function formatDayShortPt(isoDate: string, idx: number): string {
  if (idx === 0) return 'Hoje';
  if (idx === 1) return 'Amanhã';
  const dt = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(dt.getTime())) return isoDate.slice(5);
  return dt
    .toLocaleDateString('pt-BR', { weekday: 'short' })
    .replace('.', '')
    .replace(/^./, (c) => c.toUpperCase());
}

export const TvLauncherHome: React.FC<{
  theme: KpTheme;
  wallpaperUrl: string;
  wallpaperLabel: string;
  weatherData: WeatherData | null;
  matches: FootballMatch[];
  headlines: NewsArticle[];
  favoriteTeam: string;
  quickChannels: IptvChannel[];
  quickRadios: RadioStation[];
  pinnedApps: PinnedTvApp[];
  recentHistory: RecentMediaItem[];
  activeTrack: MediaTrack | null;
  activeRadio: RadioStation | null;
  isAudioPlaying: boolean;
  launcherModeActive: boolean;
  onNavigate: (target: LauncherTarget) => void;
  onOpenMatch: (match: FootballMatch) => void;
  onSelectFavoriteTeam: (team: string) => void;
  onPlayChannel: (ch: IptvChannel) => void;
  onPlayRadio: (st: RadioStation) => void;
  onResumeRecent: (item: RecentMediaItem) => void;
  onClearRecent: () => void;
  onToggleAudioPlay: () => void;
  onLaunchTvApp: (app: PinnedTvApp) => void;
  onOpenDefaultSetup: () => void;
  onCycleWallpaper: () => void;
}> = ({
  theme,
  wallpaperUrl,
  wallpaperLabel,
  weatherData,
  matches,
  headlines,
  favoriteTeam,
  quickChannels,
  quickRadios,
  pinnedApps,
  recentHistory,
  activeTrack,
  activeRadio,
  isAudioPlaying,
  launcherModeActive,
  onNavigate,
  onOpenMatch,
  onSelectFavoriteTeam,
  onPlayChannel,
  onPlayRadio,
  onResumeRecent,
  onClearRecent,
  onToggleAudioPlay,
  onLaunchTvApp,
  onOpenDefaultSetup,
  onCycleWallpaper,
}) => {
  const greeting = useMemo(() => getGreeting(), []);
  const weatherInfo = weatherData
    ? describeWeatherCode(weatherData.current.weatherCode, weatherData.current.isDay)
    : null;

  const HERO_SLIDES = [
    { id: 0, label: 'Destaque' },
    { id: 1, label: 'Clima' },
    { id: 2, label: 'Notícias' },
    { id: 3, label: 'Meu Time' },
  ] as const;

  const [activeSlide, setActiveSlide] = useState<number>(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [newsIdx, setNewsIdx] = useState(0);
  const [showTeamPicker, setShowTeamPicker] = useState(false);

  useEffect(() => {
    if (heroPaused || showTeamPicker) return;
    const id = window.setInterval(() => {
      setActiveSlide((prev) => {
        const next = (prev + 1) % HERO_SLIDES.length;
        if (next === 2 && headlines.length > 0) {
          setNewsIdx((n) => (n + 1) % headlines.length);
        }
        return next;
      });
    }, 7500);
    return () => window.clearInterval(id);
  }, [heroPaused, showTeamPicker, headlines.length]);

  const favoriteMatch = useMemo(() => {
    const needle = normalizeClubName(favoriteTeam);
    if (needle.length < 3) return null;
    return (
      matches.find((m) => {
        const h = normalizeClubName(m.home);
        const a = normalizeClubName(m.away);
        return h.includes(needle) || needle.includes(h) || a.includes(needle) || needle.includes(a);
      }) ?? null
    );
  }, [matches, favoriteTeam]);

  const highlightedMatch = useMemo(() => {
    return favoriteMatch ?? matches.find((m) => m.state === 'in') ?? matches[0] ?? null;
  }, [favoriteMatch, matches]);

  const currentHeadline = headlines[newsIdx] ?? headlines[0] ?? null;

  const featuredMatches = useMemo(() => {
    const live = matches.filter((m) => m.state === 'in');
    return (live.length > 0 ? live : matches).slice(0, 6);
  }, [matches]);

  const featuredChannels = useMemo(() => quickChannels.slice(0, 10), [quickChannels]);
  const featuredRadios = useMemo(() => quickRadios.slice(0, 6), [quickRadios]);

  const nowTitle = activeRadio ? activeRadio.name : activeTrack?.title || '';
  const nowSub = activeRadio
    ? `Rádio ao vivo · ${activeRadio.country || 'Brasil'}`
    : activeTrack
      ? `${activeTrack.artist} · ${activeTrack.format}`
      : '';

  const heroBackdrop =
    activeSlide === 3 ? gtvSportsImg : wallpaperUrl;

  const exploreCards: Array<{
    target: LauncherTarget;
    title: string;
    subtitle: string;
    artwork?: string;
    accent: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      target: 'iptv-movies',
      title: 'Filmes & Séries',
      subtitle: 'Catálogo sob demanda em tela cheia',
      artwork: wpCinemaImg,
      accent: '#8ab4f8',
      icon: Film,
    },
    {
      target: 'sports',
      title: 'Placar da Bola',
      subtitle: `${matches.filter((m) => m.state === 'in').length} jogos ao vivo · Estatísticas`,
      artwork: gtvSportsImg,
      accent: '#34d399',
      icon: Trophy,
    },
    {
      target: 'music',
      title: 'Músicas Hi-Fi',
      subtitle: 'Equalizador, letras .LRC e visualizador',
      artwork: gtvMusicImg,
      accent: '#f59e0b',
      icon: Music2,
    },
    {
      target: 'radio',
      title: 'Rádio Online',
      subtitle: 'Estações ao vivo do Brasil e do mundo',
      accent: '#60a5fa',
      icon: Radio,
    },
    {
      target: 'videos',
      title: 'Vídeos & USB',
      subtitle: 'Reprodução direta MP4, MKV e Pen Drive',
      accent: '#a78bfa',
      icon: HardDrive,
    },
    {
      target: 'news',
      title: 'Notícias & Clima',
      subtitle: 'Manchetes em tempo real e previsão 7 dias',
      accent: '#38bdf8',
      icon: Newspaper,
    },
  ];

  return (
    <div className="h-full overflow-y-auto no-scrollbar pb-12">
      {/* 1. GOOGLE TV FULL-BLEED AMBIENT CINEMA HERO (Edge-to-Edge Scrim, Zero Boxy Borders) */}
      <section
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        className="relative -mx-6 lg:-mx-10 -mt-6 min-h-[395px] lg:min-h-[450px] flex flex-col justify-end px-8 lg:px-14 pt-10 pb-10 overflow-hidden"
      >
        <img
          src={heroBackdrop}
          alt="Fundo KPlayer TV"
          className="absolute inset-0 w-full h-full object-cover object-center transition-all duration-700"
        />
        {/* Signature Google TV Dual Scrim (Left Editorial Fade + Bottom Seamless Melt into Canvas) */}
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(90deg, ${rgbToRgba(theme.bg, 0.96)} 0%, ${rgbToRgba(theme.bg, 0.78)} 42%, ${rgbToRgba(theme.bg, 0.22)} 76%, transparent 100%)`,
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, ${rgbToRgba(theme.bg, 0.35)} 0%, transparent 32%, ${rgbToRgba(theme.bg, 0.78)} 78%, ${theme.bg} 100%)`,
          }}
        />

        {/* Hero Content Grid */}
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-2xl space-y-5">
            {/* Quiet Editorial Kicker */}
            <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm font-medium text-[#BDC1C6]">
              <span className="font-semibold text-[#F1F3F4]">{greeting}</span>
              {weatherData && weatherInfo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {Math.round(weatherData.current.temp)}°C em {formatWeatherLocationShort(weatherData.location)}
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{launcherModeActive ? 'Lançador Padrão da TV' : 'Para você'}</span>
            </div>

            {/* Rotating Google TV Editorial Stage */}
            {activeSlide === 0 && (
              <div className="space-y-3 kp-ticker-in">
                <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-bold tracking-tight leading-[1.08] text-[#F1F3F4] [text-wrap:balance]">
                  Sua TV ao vivo, filmes e apps em um só lugar
                </h1>
                <p className="text-sm sm:text-base text-[#BDC1C6] max-w-xl leading-relaxed">
                  Assista canais com guia EPG em tempo real, acompanhe o placar da bola com estatísticas completas e navegue pelos seus aplicativos favoritos.
                </p>
              </div>
            )}

            {activeSlide === 1 && (
              <div className="space-y-4 kp-ticker-in">
                {weatherData && weatherInfo ? (
                  <>
                    <div className="flex items-center gap-4">
                      <WeatherGlyph kind={weatherInfo.icon} className="w-11 h-11 shrink-0" color="#F1F3F4" />
                      <div>
                        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#F1F3F4] tabular-nums">
                          {Math.round(weatherData.current.temp)}°C · {weatherInfo.label}
                        </h1>
                        <p className="text-sm text-[#BDC1C6]">
                          {formatWeatherLocationShort(weatherData.location)} · Previsão estendida para a semana
                        </p>
                      </div>
                    </div>
                    {weatherData.daily.length > 0 && (
                      <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pt-1">
                        {weatherData.daily.slice(0, 6).map((day, idx) => (
                          <div
                            key={day.date}
                            className="shrink-0 min-w-[84px] rounded-2xl px-3 py-2.5 bg-white/[0.08] backdrop-blur-md"
                          >
                            <div className="text-[11px] font-semibold text-[#9AA0A6]">
                              {formatDayShortPt(day.date, idx)}
                            </div>
                            <div className="text-sm font-bold text-[#F1F3F4] tabular-nums mt-0.5">
                              {Math.round(day.tempMax)}° / {Math.round(day.tempMin)}°
                            </div>
                            <div className="text-[11px] text-[#BDC1C6] tabular-nums">
                              {day.precipProbMax > 0 ? `${day.precipProbMax}% chuva` : 'Estável'}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <h1 className="text-3xl font-bold text-[#F1F3F4]">
                    Atualizando previsão do tempo local...
                  </h1>
                )}
              </div>
            )}

            {activeSlide === 2 && (
              <div className="space-y-3 kp-ticker-in">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#9AA0A6]">
                  {currentHeadline ? `${currentHeadline.source} · Manchete em destaque` : 'Notícias em tempo real'}
                </div>
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight leading-[1.14] text-[#F1F3F4] line-clamp-2 [text-wrap:balance]">
                  {currentHeadline?.title || 'Carregando principais manchetes do dia...'}
                </h1>
                {currentHeadline?.description && (
                  <p className="text-sm text-[#BDC1C6] line-clamp-2 max-w-xl leading-relaxed">
                    {currentHeadline.description}
                  </p>
                )}
              </div>
            )}

            {activeSlide === 3 && (
              <div className="space-y-4 kp-ticker-in">
                <div className="text-xs font-semibold text-[#BDC1C6]">
                  {favoriteMatch
                    ? `Seu time (${favoriteTeam}) · ${favoriteMatch.league}`
                    : `Placar da Bola · ${favoriteTeam}`}
                </div>
                {highlightedMatch ? (
                  <button
                    type="button"
                    onClick={() => onOpenMatch(highlightedMatch)}
                    className="gtv-card text-left inline-flex flex-wrap items-center gap-4 sm:gap-6 px-6 py-4 rounded-2xl bg-white/[0.10] backdrop-blur-xl"
                  >
                    <span className="text-xl sm:text-2xl font-bold text-[#F1F3F4]">
                      {highlightedMatch.home}
                    </span>
                    <span className="text-2xl sm:text-3xl font-extrabold tabular-nums text-[#F1F3F4]">
                      {highlightedMatch.score}
                    </span>
                    <span className="text-xl sm:text-2xl font-bold text-[#F1F3F4]">
                      {highlightedMatch.away}
                    </span>
                    <span className="text-xs font-semibold text-[#BDC1C6]">
                      {highlightedMatch.status}
                    </span>
                  </button>
                ) : (
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#F1F3F4]">
                    Acompanhe seu time e as partidas ao vivo
                  </h1>
                )}

                {showTeamPicker && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {POPULAR_CLUBS.map((club) => {
                      const active = club.toLowerCase() === favoriteTeam.toLowerCase();
                      return (
                        <button
                          key={club}
                          type="button"
                          onClick={() => {
                            onSelectFavoriteTeam(club);
                            setShowTeamPicker(false);
                          }}
                          className="px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors"
                          style={{
                            backgroundColor: active ? '#F1F3F4' : 'rgba(255,255,255,0.12)',
                            color: active ? '#0E1014' : '#F1F3F4',
                          }}
                        >
                          {club}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Google TV Signature Primary White CTA + Frosted Secondary CTA */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  if (activeSlide === 1) onNavigate('weather');
                  else if (activeSlide === 2) onNavigate('news');
                  else if (activeSlide === 3) {
                    if (highlightedMatch) onOpenMatch(highlightedMatch);
                    else onNavigate('sports');
                  } else {
                    const firstCh = featuredChannels[0];
                    if (firstCh) onPlayChannel(firstCh);
                    else onNavigate('iptv-live');
                  }
                }}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full text-sm font-bold bg-[#F1F3F4] text-[#0E1014] hover:scale-[1.04] active:scale-[0.98] transition-transform shadow-lg whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E1014]"
              >
                <Play className="w-4 h-4 fill-current" />
                {activeSlide === 1
                  ? 'Abrir previsão completa'
                  : activeSlide === 2
                    ? 'Ler notícias'
                    : activeSlide === 3
                      ? 'Estatísticas da partida'
                      : 'Assistir TV ao vivo'}
              </button>

              {activeSlide === 3 ? (
                <button
                  type="button"
                  onClick={() => setShowTeamPicker((v) => !v)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-semibold bg-white/12 hover:bg-white/22 text-[#F1F3F4] backdrop-blur-md transition-colors whitespace-nowrap"
                >
                  <Star className="w-4 h-4" />
                  {showTeamPicker ? 'Fechar lista' : `Trocar time (${favoriteTeam})`}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenDefaultSetup}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-semibold bg-white/12 hover:bg-white/22 text-[#F1F3F4] backdrop-blur-md transition-colors whitespace-nowrap"
                >
                  <Home className="w-4 h-4" />
                  {launcherModeActive ? 'Launcher ativo' : 'Definir como Home'}
                </button>
              )}

              <button
                type="button"
                onClick={onCycleWallpaper}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-full text-xs font-medium bg-white/[0.08] hover:bg-white/18 text-[#BDC1C6] hover:text-[#F1F3F4] backdrop-blur-md transition-colors whitespace-nowrap"
                title={`Fundo atual: ${wallpaperLabel}`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Ambiente
              </button>
            </div>
          </div>

          {/* Right Side: Active Audio Mini-Card (if playing) + Minimal Google TV Slide Selector */}
          <div className="flex flex-col items-start lg:items-end gap-4 shrink-0">
            {(activeTrack || activeRadio) && (
              <div className="flex items-center gap-3.5 px-4 py-3 rounded-2xl bg-[#13161B]/85 backdrop-blur-xl border border-white/10 max-w-xs">
                <VinylArt
                  theme={theme}
                  size={44}
                  spinning={isAudioPlaying}
                  coverUrl={activeRadio?.favicon || activeTrack?.coverUrl}
                  label={nowTitle}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-[#F1F3F4] truncate">{nowTitle}</div>
                  <div className="text-xs text-[#9AA0A6] truncate">{nowSub}</div>
                </div>
                <button
                  type="button"
                  onClick={onToggleAudioPlay}
                  className="w-9 h-9 rounded-full bg-[#F1F3F4] text-[#0E1014] flex items-center justify-center shrink-0 hover:scale-105 transition-transform"
                  aria-label={isAudioPlaying ? 'Pausar áudio' : 'Tocar áudio'}
                >
                  {isAudioPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>
              </div>
            )}

            {/* Minimal Google TV Slide Indicators */}
            <div className="flex items-center gap-2">
              {HERO_SLIDES.map((s) => {
                const selected = activeSlide === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveSlide(s.id)}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap"
                    style={{
                      backgroundColor: selected ? 'rgba(241,243,244,0.22)' : 'rgba(255,255,255,0.06)',
                      color: selected ? '#F1F3F4' : '#9AA0A6',
                    }}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* GOOGLE TV HORIZONTAL CONTENT SHELVES */}
      <div className="space-y-10 pt-2">
        {/* SHELF 1: SEUS APPS (Signature Google TV Circular/Squircle Row) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base sm:text-lg font-bold tracking-tight" style={{ color: theme.text }}>
              Seus apps
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('apps')}
              className="inline-flex items-center gap-1 text-xs font-semibold hover:opacity-85 transition-opacity whitespace-nowrap"
              style={{ color: theme.muted }}
            >
              Ver todos
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-5 overflow-x-auto no-scrollbar py-2 px-1 -mx-1">
            {pinnedApps.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => onLaunchTvApp(app)}
                className="group shrink-0 flex flex-col items-center gap-2.5 w-24 sm:w-28 focus-visible:outline-none"
              >
                <div
                  className="gtv-app-tile w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center text-white font-extrabold text-xl tracking-tight shadow-lg"
                  style={{
                    background: `radial-gradient(circle at 30% 25%, ${app.accentHex}, #111419 120%)`,
                  }}
                >
                  {app.name.slice(0, 2).toUpperCase()}
                </div>
                <span
                  className="text-xs font-medium truncate max-w-full group-hover:text-white transition-colors"
                  style={{ color: theme.muted }}
                >
                  {app.name}
                </span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => onNavigate('apps')}
              className="group shrink-0 flex flex-col items-center gap-2.5 w-24 sm:w-28 focus-visible:outline-none"
            >
              <div
                className="gtv-app-tile w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center"
                style={{
                  backgroundColor: theme.elevated,
                  color: theme.text,
                }}
              >
                <AppWindow className="w-7 h-7" />
              </div>
              <span className="text-xs font-medium" style={{ color: theme.muted }}>
                Todos os apps
              </span>
            </button>
          </div>
        </section>

        {/* SHELF 2: CONTINUAR ASSISTINDO (16:9 Widescreen Google TV Resume Cards) */}
        {recentHistory.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <History className="w-4 h-4" style={{ color: theme.muted }} />
                <h2 className="text-base sm:text-lg font-bold tracking-tight" style={{ color: theme.text }}>
                  Continuar assistindo
                </h2>
              </div>
              <button
                type="button"
                onClick={onClearRecent}
                className="text-xs font-semibold hover:opacity-80 transition-opacity whitespace-nowrap"
                style={{ color: theme.muted }}
              >
                Limpar histórico
              </button>
            </div>

            <div className="flex items-stretch gap-5 overflow-x-auto no-scrollbar py-2 px-1 -mx-1">
              {recentHistory.slice(0, 8).map((item) => (
                <button
                  key={`${item.kind}-${item.id}`}
                  type="button"
                  onClick={() => onResumeRecent(item)}
                  className="gtv-card group shrink-0 w-64 sm:w-72 rounded-2xl overflow-hidden text-left flex flex-col"
                  style={{ backgroundColor: theme.panel }}
                >
                  <div className="relative aspect-video w-full bg-[#181C24] flex items-center justify-center overflow-hidden">
                    {item.artworkUrl ? (
                      <img
                        src={item.artworkUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-20 h-20 object-contain"
                      />
                    ) : item.kind === 'radio' ? (
                      <Radio className="w-8 h-8" style={{ color: theme.accent }} />
                    ) : item.kind === 'music' ? (
                      <Music2 className="w-8 h-8" style={{ color: theme.accent }} />
                    ) : (
                      <Tv className="w-8 h-8" style={{ color: theme.accent }} />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                    <div className="absolute bottom-3 right-3 w-9 h-9 rounded-full bg-[#F1F3F4] text-[#0E1014] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md">
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </div>
                    <div className="absolute bottom-0 inset-x-0 h-1 bg-white/15">
                      <div className="h-full w-2/5 bg-[#F1F3F4]" />
                    </div>
                  </div>
                  <div className="px-4 py-3">
                    <div className="text-sm font-semibold truncate" style={{ color: theme.text }}>
                      {item.title}
                    </div>
                    <div className="text-xs truncate mt-0.5" style={{ color: theme.muted }}>
                      {item.subtitle}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* SHELF 3: AO VIVO AGORA (Live IPTV Channels with EPG Progress) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base sm:text-lg font-bold tracking-tight" style={{ color: theme.text }}>
              Ao vivo agora na TV
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('iptv-live')}
              className="inline-flex items-center gap-1 text-xs font-semibold hover:opacity-85 transition-opacity whitespace-nowrap"
              style={{ color: theme.muted }}
            >
              Guia completo
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {featuredChannels.length > 0 ? (
            <div className="flex items-stretch gap-5 overflow-x-auto no-scrollbar py-2 px-1 -mx-1">
              {featuredChannels.map((ch, idx) => (
                <button
                  key={`${ch.id || ch.name}-${idx}`}
                  type="button"
                  onClick={() => onPlayChannel(ch)}
                  className="gtv-card group shrink-0 w-64 sm:w-72 rounded-2xl overflow-hidden text-left flex flex-col"
                  style={{ backgroundColor: theme.panel }}
                >
                  <div className="relative aspect-video w-full bg-gradient-to-br from-[#1C212B] to-[#101319] flex items-center justify-center overflow-hidden p-6">
                    {ch.logo ? (
                      <img
                        src={ch.logo}
                        alt={ch.name}
                        referrerPolicy="no-referrer"
                        className="max-h-16 max-w-[72%] object-contain"
                      />
                    ) : (
                      <Tv className="w-9 h-9" style={{ color: theme.accent }} />
                    )}
                    <div className="absolute top-3 left-3 flex items-center gap-1.5 text-[11px] font-bold text-[#F1F3F4]">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500" aria-hidden="true" />
                      Ao vivo
                    </div>
                    {ch.epgNow && (
                      <div className="absolute bottom-0 inset-x-0 h-1 bg-white/15">
                        <div
                          className="h-full bg-[#F1F3F4]"
                          style={{ width: `${Math.max(8, Math.min(100, ch.epgNow.progressPct || 35))}%` }}
                        />
                      </div>
                    )}
                  </div>
                  <div className="px-4 py-3">
                    <div className="text-sm font-semibold truncate" style={{ color: theme.text }}>
                      {ch.name}
                    </div>
                    <div className="text-xs truncate mt-0.5" style={{ color: theme.muted }}>
                      {ch.epgNow?.title || ch.group || 'Canal ao vivo'}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div
              className="rounded-2xl px-6 py-5 flex items-center justify-between gap-4"
              style={{ backgroundColor: theme.panel }}
            >
              <span className="text-sm" style={{ color: theme.muted }}>
                Carregando grade de canais ao vivo...
              </span>
              <button
                type="button"
                onClick={() => onNavigate('iptv-live')}
                className="px-4 py-2 rounded-full text-xs font-semibold bg-[#F1F3F4] text-[#0E1014]"
              >
                Abrir canais
              </button>
            </div>
          )}
        </section>

        {/* SHELF 4: ESPORTES & PLACAR DA BOLA */}
        {featuredMatches.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base sm:text-lg font-bold tracking-tight" style={{ color: theme.text }}>
                Placar da Bola · Jogos em destaque
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('sports')}
                className="inline-flex items-center gap-1 text-xs font-semibold hover:opacity-85 transition-opacity whitespace-nowrap"
                style={{ color: theme.muted }}
              >
                Todos os campeonatos
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-stretch gap-5 overflow-x-auto no-scrollbar py-2 px-1 -mx-1">
              {featuredMatches.map((m) => {
                const isLive = m.state === 'in';
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onOpenMatch(m)}
                    className="gtv-card shrink-0 w-72 rounded-2xl p-5 text-left flex flex-col justify-between gap-4"
                    style={{
                      backgroundColor: theme.panel,
                      border: `1px solid ${themeHairline(theme)}`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium" style={{ color: theme.muted }}>
                        {m.league}
                      </span>
                      <span
                        className="font-bold whitespace-nowrap tabular-nums"
                        style={{ color: isLive ? '#ef4444' : theme.muted }}
                      >
                        {m.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-bold truncate flex-1" style={{ color: theme.text }}>
                        {m.home}
                      </span>
                      <span
                        className="text-lg font-extrabold tabular-nums shrink-0 px-2"
                        style={{ color: theme.accent }}
                      >
                        {m.score}
                      </span>
                      <span className="text-sm font-bold truncate flex-1 text-right" style={{ color: theme.text }}>
                        {m.away}
                      </span>
                    </div>

                    <div className="text-[11px] font-medium" style={{ color: theme.muted }}>
                      Ver estatísticas e escalações
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* SHELF 5: EXPLORAR NO KPLAYER (Google TV Editorial Artwork Cards) */}
        <section className="space-y-4">
          <h2 className="text-base sm:text-lg font-bold tracking-tight" style={{ color: theme.text }}>
            Explorar no KPlayer
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {exploreCards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.target}
                  type="button"
                  onClick={() => onNavigate(card.target)}
                  className="gtv-card relative aspect-[16/9] rounded-2xl overflow-hidden text-left p-6 flex flex-col justify-end"
                  style={{ backgroundColor: theme.panel }}
                >
                  {card.artwork ? (
                    <>
                      <img
                        src={card.artwork}
                        alt={card.title}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D11]/95 via-[#0B0D11]/45 to-transparent" />
                    </>
                  ) : (
                    <div
                      className="absolute inset-0"
                      style={{
                        background: `radial-gradient(circle at 85% 20%, ${rgbToRgba(card.accent.startsWith('#') ? 'rgb(138, 180, 248)' : card.accent, 0.22)}, transparent 62%), linear-gradient(160deg, ${theme.elevated} 0%, ${theme.panel} 100%)`,
                      }}
                    />
                  )}
                  <div className="relative z-10 space-y-1">
                    <div className="flex items-center gap-2 text-[#F1F3F4]">
                      <Icon className="w-5 h-5 shrink-0" />
                      <span className="text-lg font-bold tracking-tight">{card.title}</span>
                    </div>
                    <p className="text-xs text-[#BDC1C6] line-clamp-1">{card.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* SHELF 6: RÁDIOS AO VIVO (Compact Editorial Row) */}
        {featuredRadios.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base sm:text-lg font-bold tracking-tight" style={{ color: theme.text }}>
                Rádios ao vivo
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('radio')}
                className="inline-flex items-center gap-1 text-xs font-semibold hover:opacity-85 transition-opacity whitespace-nowrap"
                style={{ color: theme.muted }}
              >
                Todas as estações
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-stretch gap-4 overflow-x-auto no-scrollbar py-2 px-1 -mx-1">
              {featuredRadios.map((st) => (
                <button
                  key={st.uuid}
                  type="button"
                  onClick={() => onPlayRadio(st)}
                  className="gtv-card shrink-0 w-56 rounded-2xl p-4 flex items-center gap-3.5 text-left"
                  style={{ backgroundColor: theme.panel }}
                >
                  <div
                    className="w-11 h-11 rounded-full shrink-0 overflow-hidden flex items-center justify-center"
                    style={{ backgroundColor: theme.elevated }}
                  >
                    {st.favicon ? (
                      <img
                        src={st.favicon}
                        alt={st.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Radio className="w-5 h-5" style={{ color: theme.accent }} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate" style={{ color: theme.text }}>
                      {st.name}
                    </div>
                    <div className="text-xs truncate" style={{ color: theme.muted }}>
                      {st.country || 'Brasil'}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
