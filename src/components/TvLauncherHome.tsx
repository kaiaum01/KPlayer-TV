import React, { useEffect, useMemo, useState } from 'react';
import {
  AppWindow,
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
  Settings,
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
    { id: 0, label: 'Clima & Semana' },
    { id: 1, label: 'Notícias' },
    { id: 2, label: 'Meu Time' },
    { id: 3, label: 'TV ao Vivo' },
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
        if (next === 1 && headlines.length > 0) {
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

  const builtInModules: Array<{
    target: LauncherTarget;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  }> = [
    { target: 'iptv-live', title: 'TV ao Vivo', subtitle: 'Canais + Guia EPG', icon: Tv },
    { target: 'iptv-movies', title: 'Filmes & Séries', subtitle: 'Catálogo sob demanda', icon: Film },
    { target: 'radio', title: 'Rádio Online', subtitle: 'Brasil e mundo', icon: Radio },
    { target: 'music', title: 'Músicas Hi-Fi', subtitle: 'Letras .LRC e EQ', icon: Music2 },
    { target: 'videos', title: 'Vídeos Locais', subtitle: 'MP4, MKV e USB', icon: Play },
    { target: 'sports', title: 'Placar da Bola', subtitle: 'Jogos ao vivo', icon: Trophy },
    { target: 'news', title: 'Notícias', subtitle: 'Manchetes do dia', icon: Newspaper },
    { target: 'weather', title: 'Clima', subtitle: 'Previsão 7 dias', icon: CloudSun },
    { target: 'storage', title: 'Pen Drive USB', subtitle: 'Arquivos e listas', icon: HardDrive },
    { target: 'apps', title: 'Apps da TV', subtitle: 'Apps instalados', icon: AppWindow },
  ];

  const featuredMatches = useMemo(() => {
    const live = matches.filter((m) => m.state === 'in');
    return (live.length > 0 ? live : matches).slice(0, 4);
  }, [matches]);

  const nowTitle = activeRadio ? activeRadio.name : activeTrack?.title || '';
  const nowSub = activeRadio
    ? `Rádio ao vivo · ${activeRadio.country || 'Brasil'}`
    : activeTrack
    ? `${activeTrack.artist} · ${activeTrack.format}`
    : '';

  return (
    <div className="h-full overflow-y-auto pr-1 pb-10 space-y-10">
      {/* 1. CINEMA SPOTLIGHT STAGE — 4-Slide Auto-Rotating TV Launcher Hero */}
      <section
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        className="relative rounded-3xl overflow-hidden min-h-[360px] lg:min-h-[395px] flex flex-col justify-between p-8 lg:p-10"
        style={{
          border: `1px solid ${rgbToRgba('rgb(255,255,255)', 0.12)}`,
          boxShadow: '0 28px 80px rgba(0, 0, 0, 0.48)',
        }}
      >
        <img
          src={wallpaperUrl}
          alt="Fundo KPlayer TV Launcher"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover transition-opacity duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/92 via-black/68 to-black/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/84 via-transparent to-black/30" />

        {/* Top Bar: Greeting + Slide Switcher Tabs + Wallpaper */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 text-sm text-zinc-200">
          <div className="flex items-center gap-2.5 font-medium">
            <span style={{ color: theme.accent }} className="font-bold">
              {greeting}
            </span>
            {weatherData && weatherInfo && (
              <>
                <span aria-hidden="true" className="text-zinc-500">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate('weather')}
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                >
                  <WeatherGlyph kind={weatherInfo.icon} className="w-4 h-4" color={theme.accent} />
                  <span className="tabular-nums font-semibold">
                    {Math.round(weatherData.current.temp)}°C
                  </span>
                  <span className="text-zinc-300">
                    {formatWeatherLocationShort(weatherData.location)}
                  </span>
                </button>
              </>
            )}
            {launcherModeActive && (
              <>
                <span aria-hidden="true" className="text-zinc-500">·</span>
                <span className="text-xs font-semibold text-zinc-200">
                  Modo Lançador Padrão
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex items-center gap-1 p-1 rounded-xl backdrop-blur-md"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.09)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
              }}
            >
              {HERO_SLIDES.map((s) => {
                const active = activeSlide === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveSlide(s.id)}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    style={{
                      backgroundColor: active ? theme.accent : 'transparent',
                      color: active ? (theme.isLight ? '#ffffff' : '#080a0c') : '#e4e4e7',
                    }}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={onCycleWallpaper}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap"
              title={`Trocar fundo (${wallpaperLabel})`}
            >
              <Sparkles className="w-3.5 h-3.5" style={{ color: theme.accent }} />
              <span className="hidden sm:inline">{wallpaperLabel}</span>
            </button>
          </div>
        </div>

        {/* Center-Bottom Rotating Focal Anchor */}
        <div className="relative z-10 mt-8 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-2xl space-y-4 flex-1 min-w-0">
            {/* SLIDE 0: CLIMA AGORA + PREVISÃO PARA A SEMANA */}
            {activeSlide === 0 && (
              <div className="space-y-3.5">
                <div className="flex items-center gap-3">
                  {weatherInfo ? (
                    <WeatherGlyph kind={weatherInfo.icon} className="w-9 h-9 shrink-0" color={theme.accent} />
                  ) : (
                    <CloudSun className="w-9 h-9 shrink-0" style={{ color: theme.accent }} />
                  )}
                  <div className="min-w-0">
                    <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight tabular-nums">
                      {weatherData && weatherInfo
                        ? `${Math.round(weatherData.current.temp)}°C agora · ${weatherInfo.label}`
                        : 'Carregando clima local...'}
                    </h1>
                    <p className="text-sm text-zinc-300">
                      {weatherData
                        ? `${formatWeatherLocationShort(weatherData.location)} · Previsão para a semana`
                        : 'Previsão automática de 7 dias para sua cidade'}
                    </p>
                  </div>
                </div>

                {weatherData && weatherData.daily.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 pt-1">
                    {weatherData.daily.slice(0, 6).map((day, idx) => {
                      const info = describeWeatherCode(day.weatherCode, true);
                      return (
                        <button
                          key={day.date}
                          type="button"
                          onClick={() => onNavigate('weather')}
                          className="rounded-xl px-3 py-2.5 text-left backdrop-blur-md transition-transform hover:scale-[1.03]"
                          style={{
                            backgroundColor: 'rgba(255, 255, 255, 0.10)',
                            border: '1px solid rgba(255, 255, 255, 0.12)',
                          }}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold" style={{ color: theme.accent }}>
                              {formatDayShortPt(day.date, idx)}
                            </span>
                            <WeatherGlyph kind={info.icon} className="w-3.5 h-3.5" color="#e4e4e7" />
                          </div>
                          <div className="text-sm font-extrabold text-white tabular-nums mt-1">
                            {Math.round(day.tempMax)}° <span className="text-zinc-400 font-semibold">/ {Math.round(day.tempMin)}°</span>
                          </div>
                          <div className="text-[11px] text-zinc-300 truncate mt-0.5 tabular-nums">
                            {day.precipProbMax > 0 ? `${day.precipProbMax}% chuva` : info.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* SLIDE 1: NOTÍCIA EM DESTAQUE */}
            {activeSlide === 1 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold" style={{ color: theme.accent }}>
                  <Newspaper className="w-4 h-4" />
                  <span>
                    {currentHeadline
                      ? `Notícia em destaque · ${currentHeadline.source}${currentHeadline.categoryLabel ? ` · ${currentHeadline.categoryLabel}` : ''}`
                      : 'Manchetes em tempo real'}
                  </span>
                </div>
                <h1
                  className="text-2xl lg:text-4xl font-extrabold tracking-tight text-white leading-[1.14] line-clamp-2"
                  style={{ textWrap: 'balance' }}
                >
                  {currentHeadline?.title || 'Carregando principais notícias do Brasil e do mundo...'}
                </h1>
                {currentHeadline?.description && (
                  <p className="text-sm lg:text-base text-zinc-200 leading-relaxed line-clamp-2 max-w-xl">
                    {currentHeadline.description}
                  </p>
                )}
              </div>
            )}

            {/* SLIDE 2: PLACAR DO SEU TIME */}
            {activeSlide === 2 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold" style={{ color: theme.accent }}>
                  <Star className="w-4 h-4 fill-current" />
                  <span>
                    {favoriteMatch
                      ? `Seu time (${favoriteTeam}) · ${favoriteMatch.league}`
                      : `Seu time: ${favoriteTeam} · Destaque da rodada`}
                  </span>
                </div>

                {highlightedMatch ? (
                  <button
                    type="button"
                    onClick={() => onOpenMatch(highlightedMatch)}
                    className="w-full max-w-xl rounded-2xl px-5 py-4 text-left backdrop-blur-md transition-transform hover:scale-[1.01] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.11)',
                      border: `1px solid ${highlightedMatch.state === 'in' ? theme.accent : 'rgba(255,255,255,0.16)'}`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2.5 flex-1 min-w-0">
                        {highlightedMatch.homeLogo && (
                          <img
                            src={highlightedMatch.homeLogo}
                            alt={highlightedMatch.home}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 object-contain shrink-0"
                          />
                        )}
                        <span className="text-lg lg:text-xl font-extrabold text-white truncate">
                          {highlightedMatch.home}
                        </span>
                      </div>
                      <div className="text-center shrink-0 px-3">
                        <div className="text-2xl lg:text-3xl font-black tabular-nums" style={{ color: theme.accent }}>
                          {highlightedMatch.score || 'vs'}
                        </div>
                        <div className="text-[11px] font-bold text-zinc-200 tabular-nums">
                          {highlightedMatch.state === 'in' ? `● ${highlightedMatch.status}` : highlightedMatch.status}
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-2.5 flex-1 min-w-0">
                        <span className="text-lg lg:text-xl font-extrabold text-white truncate text-right">
                          {highlightedMatch.away}
                        </span>
                        {highlightedMatch.awayLogo && (
                          <img
                            src={highlightedMatch.awayLogo}
                            alt={highlightedMatch.away}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 object-contain shrink-0"
                          />
                        )}
                      </div>
                    </div>
                    <div className="text-xs text-zinc-300 mt-2.5 truncate">
                      {highlightedMatch.preview || 'Clique para ver estatísticas completas, lances e escalações da partida'}
                    </div>
                  </button>
                ) : (
                  <h1 className="text-2xl lg:text-3xl font-extrabold text-white">
                    Acompanhe {favoriteTeam} no Placar da Bola
                  </h1>
                )}

                {showTeamPicker && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {POPULAR_CLUBS.map((club) => {
                      const selected = club.toLowerCase() === favoriteTeam.toLowerCase();
                      return (
                        <button
                          key={club}
                          type="button"
                          onClick={() => {
                            onSelectFavoriteTeam(club);
                            setShowTeamPicker(false);
                          }}
                          className="px-3 py-1 rounded-lg text-xs font-bold transition-colors"
                          style={{
                            backgroundColor: selected ? theme.accent : 'rgba(255,255,255,0.14)',
                            color: selected ? (theme.isLight ? '#ffffff' : '#080a0c') : '#ffffff',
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

            {/* SLIDE 3: TV AO VIVO & LAUNCHER */}
            {activeSlide === 3 && (
              <div className="space-y-3">
                <h1
                  className="text-3xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.08]"
                  style={{ textWrap: 'balance' }}
                >
                  Tudo na sua TV, <span style={{ color: theme.accent }}>direto na tela inicial.</span>
                </h1>
                <p className="text-sm lg:text-base text-zinc-200 leading-relaxed max-w-xl">
                  Canais IPTV com guia EPG, filmes, séries, rádios, músicas Hi-Fi, esportes ao vivo, notícias, clima e seus aplicativos Android reunidos em um só lançador.
                </p>
              </div>
            )}

            {/* Primary Hero Action Row (Contextual per slide + always-available TV / Launcher actions) */}
            <div className="pt-1 flex flex-wrap items-center gap-3">
              {activeSlide === 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate('weather')}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl text-sm font-bold whitespace-nowrap transition-transform hover:scale-[1.02] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.isLight ? '#ffffff' : '#080a0c',
                  }}
                >
                  <CloudSun className="w-4 h-4" />
                  Ver Previsão Completa
                </button>
              )}

              {activeSlide === 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate('news')}
                    className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl text-sm font-bold whitespace-nowrap transition-transform hover:scale-[1.02] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    style={{
                      backgroundColor: theme.accent,
                      color: theme.isLight ? '#ffffff' : '#080a0c',
                    }}
                  >
                    <Newspaper className="w-4 h-4" />
                    Ler Notícias na TV
                  </button>
                  {headlines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setNewsIdx((n) => (n + 1) % headlines.length)}
                      className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold text-white bg-white/14 hover:bg-white/24 backdrop-blur-md transition-colors whitespace-nowrap"
                    >
                      Próxima manchete
                    </button>
                  )}
                </>
              )}

              {activeSlide === 2 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      highlightedMatch ? onOpenMatch(highlightedMatch) : onNavigate('sports')
                    }
                    className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl text-sm font-bold whitespace-nowrap transition-transform hover:scale-[1.02] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    style={{
                      backgroundColor: theme.accent,
                      color: theme.isLight ? '#ffffff' : '#080a0c',
                    }}
                  >
                    <Trophy className="w-4 h-4" />
                    Estatísticas & Placar
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTeamPicker((v) => !v)}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold text-white bg-white/14 hover:bg-white/24 backdrop-blur-md transition-colors whitespace-nowrap"
                  >
                    <Star className="w-4 h-4" style={{ color: theme.accent }} />
                    {showTeamPicker ? 'Fechar lista' : `Trocar time (${favoriteTeam})`}
                  </button>
                </>
              )}

              {activeSlide === 3 && (
                <button
                  type="button"
                  onClick={() => onNavigate('iptv-live')}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl text-sm font-bold whitespace-nowrap transition-transform hover:scale-[1.02] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.isLight ? '#ffffff' : '#080a0c',
                  }}
                >
                  <Tv className="w-4 h-4" />
                  Assistir TV ao Vivo
                </button>
              )}

              {activeSlide !== 3 && (
                <button
                  type="button"
                  onClick={() => onNavigate('iptv-live')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white bg-white/14 hover:bg-white/24 backdrop-blur-md transition-colors whitespace-nowrap"
                >
                  <Tv className="w-4 h-4" style={{ color: theme.accent }} />
                  TV ao Vivo
                </button>
              )}

              <button
                type="button"
                onClick={onOpenDefaultSetup}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold text-white bg-white/10 hover:bg-white/20 backdrop-blur-md transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Home className="w-4 h-4" style={launcherModeActive ? { color: theme.accent } : undefined} />
                {launcherModeActive ? 'Launcher Padrão Ativo' : 'Definir Launcher Padrão'}
              </button>
            </div>
          </div>

          {/* Live Now Playing Mini-Card inside Hero when audio/radio is active */}
          {(activeTrack || activeRadio) && (
            <div
              className="rounded-2xl p-4 flex items-center gap-4 backdrop-blur-md max-w-sm shrink-0"
              style={{
                backgroundColor: 'rgba(12, 14, 18, 0.76)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
              }}
            >
              <VinylArt
                theme={theme}
                size={54}
                spinning={isAudioPlaying}
                coverUrl={activeRadio?.favicon || activeTrack?.coverUrl}
                label={nowTitle}
              />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-semibold" style={{ color: theme.accent }}>
                  {isAudioPlaying ? 'Tocando agora' : 'Pausado'}
                </div>
                <div className="text-sm font-bold text-white truncate">{nowTitle}</div>
                <div className="text-xs text-zinc-300 truncate">{nowSub}</div>
              </div>
              <button
                type="button"
                onClick={onToggleAudioPlay}
                className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.isLight ? '#ffffff' : '#080a0c',
                }}
                aria-label={isAudioPlaying ? 'Pausar' : 'Continuar'}
              >
                {isAudioPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 1.5 CONTINUE WATCHING & RECENTS RAIL */}
      {recentHistory.length > 0 && (
        <section className="space-y-3.5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold tracking-tight flex items-center gap-2">
              <History className="w-5 h-5" style={{ color: theme.accent }} />
              Continuar Assistindo & Recentes
            </h2>
            <button
              type="button"
              onClick={onClearRecent}
              className="text-xs font-semibold hover:underline whitespace-nowrap"
              style={{ color: theme.muted }}
            >
              Limpar histórico
            </button>
          </div>
          <div className="flex items-stretch gap-3.5 overflow-x-auto pb-2">
            {recentHistory.map((item) => {
              const kindLabel =
                item.kind === 'iptv'
                  ? 'TV ao Vivo'
                  : item.kind === 'radio'
                  ? 'Rádio'
                  : item.kind === 'video'
                  ? 'Vídeo'
                  : 'Música';
              const KindIcon =
                item.kind === 'iptv'
                  ? Tv
                  : item.kind === 'radio'
                  ? Radio
                  : item.kind === 'video'
                  ? Film
                  : Music2;
              return (
                <button
                  key={`${item.kind}-${item.id}`}
                  type="button"
                  onClick={() => onResumeRecent(item)}
                  className="w-60 shrink-0 rounded-2xl p-4 text-left flex items-center gap-3.5 transition-all duration-200 hover:scale-[1.03] focus-visible:scale-[1.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  style={{
                    backgroundColor: theme.panel,
                    border: `1px solid ${themeHairline(theme)}`,
                  }}
                >
                  <div
                    className="w-11 h-11 rounded-xl shrink-0 overflow-hidden flex items-center justify-center"
                    style={{ backgroundColor: rgbToRgba(theme.accent, 0.14) }}
                  >
                    {item.artworkUrl ? (
                      <img
                        src={item.artworkUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain p-1"
                      />
                    ) : (
                      <KindIcon className="w-5 h-5" style={{ color: theme.accent }} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold" style={{ color: theme.accent }}>
                      {kindLabel}
                    </div>
                    <div className="text-sm font-bold truncate">{item.title}</div>
                    <div className="text-xs truncate" style={{ color: theme.muted }}>
                      {item.subtitle || 'Retomar agora'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. EMBEDDED LAUNCHER MODULES RAIL (Android TV 10-Foot Focus Cards) */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-bold tracking-tight">Central Embutida</h2>
          <span className="text-xs" style={{ color: theme.muted }}>
            Use as setas ou clique para abrir instantaneamente
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {builtInModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.target}
                type="button"
                onClick={() => onNavigate(mod.target)}
                className="group relative rounded-2xl p-5 text-left flex flex-col justify-between min-h-[126px] transition-all duration-200 hover:scale-[1.03] focus-visible:scale-[1.04] focus-visible:outline-none"
                style={{
                  backgroundColor: theme.panel,
                  border: `1px solid ${themeHairline(theme)}`,
                }}
              >
                <div className="flex items-center justify-between">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center transition-colors"
                    style={{ backgroundColor: rgbToRgba(theme.accent, 0.15) }}
                  >
                    <Icon className="w-5 h-5" style={{ color: theme.accent }} />
                  </div>
                </div>
                <div className="mt-4">
                  <div className="text-base font-bold leading-snug truncate">{mod.title}</div>
                  <div className="text-xs mt-0.5 truncate" style={{ color: theme.muted }}>
                    {mod.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. PINNED ANDROID TV APPS ROW (Customizable TV Box App Launcher) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight">Seus Apps do TV Box</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('apps')}
            className="text-xs font-semibold hover:underline whitespace-nowrap"
            style={{ color: theme.accent }}
          >
            Gerenciar e fixar apps
          </button>
        </div>

        <div className="flex items-stretch gap-3.5 overflow-x-auto pb-2">
          {pinnedApps
            .filter((a) => a.pinned)
            .map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => onLaunchTvApp(app)}
                className="w-44 shrink-0 rounded-2xl p-4 text-left flex flex-col justify-between gap-4 transition-all duration-200 hover:scale-[1.04] focus-visible:scale-[1.05] focus-visible:outline-none"
                style={{
                  backgroundColor: theme.panel,
                  border: `1px solid ${themeHairline(theme)}`,
                }}
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center font-extrabold text-base text-white shadow-inner"
                  style={{ backgroundColor: app.accentHex }}
                >
                  {app.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">{app.name}</div>
                  <div className="text-xs truncate mt-0.5" style={{ color: theme.muted }}>
                    {app.category}
                  </div>
                </div>
              </button>
            ))}

          <button
            type="button"
            onClick={() => onNavigate('apps')}
            className="w-40 shrink-0 rounded-2xl p-4 text-left flex flex-col justify-center items-center gap-2 transition-all hover:scale-[1.03]"
            style={{
              backgroundColor: theme.elevated,
              border: `1px dashed ${themeHairline(theme, true)}`,
              color: theme.muted,
            }}
          >
            <AppWindow className="w-6 h-6" style={{ color: theme.accent }} />
            <span className="text-xs font-semibold text-center">Todos os Apps</span>
          </button>
        </div>
      </section>

      {/* 4. LIVE ZAP SHELF — Direct IPTV Channels & Radios right on the Home Screen */}
      {(quickChannels.length > 0 || quickRadios.length > 0) && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Quick IPTV Channels */}
          <div className="lg:col-span-7 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold tracking-tight">Zapping Rápido · IPTV</h2>
              <button
                type="button"
                onClick={() => onNavigate('iptv-live')}
                className="text-xs font-semibold hover:underline"
                style={{ color: theme.accent }}
              >
                Ver grade completa
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {quickChannels.slice(0, 6).map((ch, idx) => (
                <button
                  key={`${ch.id || ch.name}-${idx}`}
                  type="button"
                  onClick={() => onPlayChannel(ch)}
                  className="rounded-xl p-3.5 text-left flex items-center gap-3 transition-all hover:scale-[1.02]"
                  style={{
                    backgroundColor: theme.panel,
                    border: `1px solid ${themeHairline(theme)}`,
                  }}
                >
                  <div
                    className="w-10 h-10 rounded-lg shrink-0 overflow-hidden flex items-center justify-center"
                    style={{ backgroundColor: theme.elevated }}
                  >
                    {ch.logo ? (
                      <img
                        src={ch.logo}
                        alt={ch.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain p-1"
                      />
                    ) : (
                      <Tv className="w-4 h-4" style={{ color: theme.accent }} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate">{ch.name}</div>
                    <div className="text-xs truncate" style={{ color: theme.muted }}>
                      {ch.epgNow?.title || ch.group || 'Ao vivo'}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Quick Live Radios */}
          <div className="lg:col-span-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold tracking-tight">Rádios ao Vivo</h2>
              <button
                type="button"
                onClick={() => onNavigate('radio')}
                className="text-xs font-semibold hover:underline"
                style={{ color: theme.accent }}
              >
                Abrir sintonizador
              </button>
            </div>
            <div className="space-y-2.5">
              {quickRadios.slice(0, 4).map((st) => {
                const isThisPlaying = activeRadio?.uuid === st.uuid && isAudioPlaying;
                return (
                  <button
                    key={st.uuid}
                    type="button"
                    onClick={() => onPlayRadio(st)}
                    className="w-full rounded-xl px-4 py-3 text-left flex items-center justify-between gap-3 transition-all hover:scale-[1.01]"
                    style={{
                      backgroundColor: isThisPlaying
                        ? rgbToRgba(theme.accent, 0.14)
                        : theme.panel,
                      border: isThisPlaying
                        ? `1px solid ${theme.accent}`
                        : `1px solid ${themeHairline(theme)}`,
                    }}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{st.name}</div>
                      <div className="text-xs truncate" style={{ color: theme.muted }}>
                        {st.country || 'Brasil'} · {st.codec || 'MP3'}
                        {st.bitrate ? ` · ${st.bitrate} kbps` : ''}
                      </div>
                    </div>
                    <span className="shrink-0" style={{ color: theme.accent }}>
                      {isThisPlaying ? (
                        <Pause className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 5. LIVE SPORTS & BREAKING NEWS EMBEDDED ROW */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Placar da Bola Embedded Strip */}
        <div className="lg:col-span-6 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight">Placar da Bola</h2>
            <button
              type="button"
              onClick={() => onNavigate('sports')}
              className="text-xs font-semibold hover:underline"
              style={{ color: theme.accent }}
            >
              Ver todos os jogos
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {featuredMatches.length > 0 ? (
              featuredMatches.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onOpenMatch(m)}
                  className="rounded-xl p-4 text-left space-y-2.5 transition-all hover:scale-[1.02]"
                  style={{
                    backgroundColor: theme.panel,
                    border: `1px solid ${themeHairline(theme)}`,
                  }}
                >
                  <div className="flex items-center justify-between text-xs" style={{ color: theme.muted }}>
                    <span className="truncate">{m.league}</span>
                    <span
                      className="font-semibold shrink-0 tabular-nums"
                      style={{ color: m.state === 'in' ? theme.accent : theme.muted }}
                    >
                      {m.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-sm font-bold">
                    <span className="truncate flex-1">{m.home}</span>
                    <span className="tabular-nums px-2" style={{ color: theme.accent }}>
                      {m.score}
                    </span>
                    <span className="truncate flex-1 text-right">{m.away}</span>
                  </div>
                </button>
              ))
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('sports')}
                className="sm:col-span-2 rounded-xl p-5 text-left text-sm"
                style={{
                  backgroundColor: theme.panel,
                  border: `1px solid ${themeHairline(theme)}`,
                  color: theme.muted,
                }}
              >
                Abrir Placar da Bola para acompanhar campeonatos do Brasil e da Europa.
              </button>
            )}
          </div>
        </div>

        {/* Breaking News Embedded Strip */}
        <div className="lg:col-span-6 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight">Manchetes na TV</h2>
            <button
              type="button"
              onClick={() => onNavigate('news')}
              className="text-xs font-semibold hover:underline"
              style={{ color: theme.accent }}
            >
              Abrir jornal completo
            </button>
          </div>
          <div
            className="rounded-2xl divide-y overflow-hidden"
            style={{
              backgroundColor: theme.panel,
              border: `1px solid ${themeHairline(theme)}`,
              borderColor: themeHairline(theme),
            }}
          >
            {headlines.length > 0 ? (
              headlines.slice(0, 4).map((art) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => onNavigate('news')}
                  className="w-full px-4 py-3 text-left flex items-center justify-between gap-4 hover:bg-white/5 transition-colors"
                  style={{ borderColor: themeHairline(theme) }}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold line-clamp-1">{art.title}</div>
                    <div className="text-xs mt-0.5 truncate" style={{ color: theme.muted }}>
                      {art.source} · {art.categoryLabel || 'Brasil'}
                    </div>
                  </div>
                </button>
              ))
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('news')}
                className="w-full p-5 text-left text-sm"
                style={{ color: theme.muted }}
              >
                Abrir leitor de notícias em português para tela grande.
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 6. SYSTEM & LAUNCHER PREFERENCES FOOTER STRIP */}
      <section
        className="pt-6 border-t flex flex-wrap items-center justify-between gap-4 text-xs"
        style={{ borderColor: themeHairline(theme), color: theme.muted }}
      >
        <div>
          KPlayer TV Launcher v3.3.0 · Controle remoto: Setas navegam · OK abre · ESC volta ao Início · / Busca global · S Modo Ambiente
        </div>
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="inline-flex items-center gap-1.5 font-semibold hover:underline"
          style={{ color: theme.text }}
        >
          <Settings className="w-3.5 h-3.5" style={{ color: theme.accent }} />
          Personalizar Launcher, Temas e Controle Parental
        </button>
      </section>
    </div>
  );
};
