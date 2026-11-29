import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Film,
  Grid2x2,
  History,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  Monitor,
  Music2,
  Pin,
  Play,
  Radio,
  Sparkles,
  Star,
  Trophy,
  Tv,
  Volume2,
  VolumeX,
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
import { describeWeatherCode } from '../utils/weather';
import { rgbToRgba } from './TvMediaVisuals';
import { WeatherGlyph } from './TvWeatherView';
import { FlixDuoClock, FlixSunArc } from './FlixWidgets';
import {
  FLIX_GENRES,
  FLIX_LOOK_SPECS,
  FLIX_SCENERY_SCENES,
  formatTemperature,
  getDimOpacity,
  type FlixGenre,
  type FlixLauncherConfig,
} from '../flixSettings';
import shelfSportsImg from '../assets/images/gtv_shelf_sports_1795881331270.jpg';
import shelfMusicImg from '../assets/images/gtv_shelf_music_1795881332643.jpg';
import wpCinemaImg from '../assets/images/tv_launcher_wallpaper_cinema_1795838852849.jpg';
import wpOceanImg from '../assets/images/flix_scenery_aerial_ocean_1795883998946.jpg';
import wpCityImg from '../assets/images/flix_scenery_city_night_1795884000515.jpg';
import wpSpaceImg from '../assets/images/flix_scenery_space_earth_1795884002587.jpg';

export type LauncherTarget =
  | 'iptv'
  | 'iptv-live'
  | 'iptv-movies'
  | 'iptv-series'
  | 'movies'
  | 'series'
  | 'radio'
  | 'music'
  | 'videos'
  | 'sports'
  | 'news'
  | 'weather'
  | 'storage'
  | 'smarthome'
  | 'apps'
  | 'settings';

export interface PinnedTvApp {
  id: string;
  name: string;
  category: string;
  packageName: string;
  accentHex: string;
  pinned: boolean;
}

interface FlixCatalogEntry {
  id: string;
  title: string;
  subtitle: string;
  genre: Exclude<FlixGenre, 'Todos'>;
  year: string;
  rating: string;
  backdropUrl: string;
  target: LauncherTarget;
  channel?: IptvChannel;
  accentHex: string;
}

const DEFAULT_CATALOG_ENTRIES: FlixCatalogEntry[] = [
  {
    id: 'cat-1',
    title: 'Horizonte Orbital',
    subtitle: 'Cinema 4K · Catálogo Filmes IPTV',
    genre: 'Ficção',
    year: '2026',
    rating: '8.9',
    backdropUrl: wpSpaceImg,
    target: 'movies',
    accentHex: '#3B82F6',
  },
  {
    id: 'cat-2',
    title: 'Costa das Sombras',
    subtitle: 'Série Original · 3 Temporadas',
    genre: 'Suspense',
    year: '2026',
    rating: '8.6',
    backdropUrl: wpOceanImg,
    target: 'series',
    accentHex: '#0EA5E9',
  },
  {
    id: 'cat-3',
    title: 'Noite na Metrópole',
    subtitle: 'Ação & Crime · Dublado / Legendado',
    genre: 'Ação',
    year: '2025',
    rating: '8.4',
    backdropUrl: wpCityImg,
    target: 'movies',
    accentHex: '#E50914',
  },
  {
    id: 'cat-4',
    title: 'Estádio em Chamas',
    subtitle: 'Documentário Esportivo · Ao Vivo & VOD',
    genre: 'Esportes',
    year: '2026',
    rating: '9.1',
    backdropUrl: shelfSportsImg,
    target: 'sports',
    accentHex: '#10B981',
  },
  {
    id: 'cat-5',
    title: 'Sessão de Projeção',
    subtitle: 'Clássicos Restaurados em Full HD',
    genre: 'Drama',
    year: '2025',
    rating: '8.7',
    backdropUrl: wpCinemaImg,
    target: 'movies',
    accentHex: '#F59E0B',
  },
  {
    id: 'cat-6',
    title: 'Acústico Hi-Fi Ao Vivo',
    subtitle: 'Concertos & Rádios em Alta Fidelidade',
    genre: 'Animação',
    year: '2026',
    rating: '8.5',
    backdropUrl: shelfMusicImg,
    target: 'music',
    accentHex: '#8B5CF6',
  },
];

export const TvLauncherHome: React.FC<{
  theme: KpTheme;
  flixConfig: FlixLauncherConfig;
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
  onUpdateFlixConfig: (patch: Partial<FlixLauncherConfig>) => void;
  onOpenProfiles: () => void;
  onOpenSceneryMode: () => void;
  onNavigate: (target: LauncherTarget) => void;
  onOpenMatch: (match: FootballMatch) => void;
  onSelectFavoriteTeam: (team: string) => void;
  onPlayChannel: (channel: IptvChannel) => void;
  onPlayRadio: (station: RadioStation) => void;
  onResumeRecent: (item: RecentMediaItem) => void;
  onClearRecent: () => void;
  onToggleAudioPlay: () => void;
  onTogglePinApp: (appId: string) => void;
  onLaunchTvApp: (app: PinnedTvApp) => void;
  onOpenDefaultSetup: () => void;
}> = ({
  theme,
  flixConfig,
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
  onUpdateFlixConfig,
  onOpenProfiles,
  onOpenSceneryMode,
  onNavigate,
  onOpenMatch,
  onPlayChannel,
  onPlayRadio,
  onResumeRecent,
  onClearRecent,
  onToggleAudioPlay,
  onTogglePinApp,
  onLaunchTvApp,
  onOpenDefaultSetup,
}) => {
  const look = FLIX_LOOK_SPECS[flixConfig.lookTheme] || FLIX_LOOK_SPECS.cinema;
  const activeProfile =
    flixConfig.profiles.find((p) => p.id === flixConfig.activeProfileId) || flixConfig.profiles[0];

  // Active scenery scene with optional shuffle
  const [shuffledSceneIdx, setShuffledSceneIdx] = useState(0);
  const nonPlainScenes = useMemo(() => FLIX_SCENERY_SCENES.filter((s) => !s.isPlain), []);

  useEffect(() => {
    if (!flixConfig.shuffleScenes) return;
    const id = window.setInterval(() => {
      setShuffledSceneIdx((i) => (i + 1) % nonPlainScenes.length);
    }, 60000);
    return () => window.clearInterval(id);
  }, [flixConfig.shuffleScenes, nonPlainScenes.length]);

  const activeScene = useMemo(() => {
    if (flixConfig.shuffleScenes) {
      return nonPlainScenes[shuffledSceneIdx % nonPlainScenes.length] || FLIX_SCENERY_SCENES[0];
    }
    return FLIX_SCENERY_SCENES.find((s) => s.id === flixConfig.sceneryId) || FLIX_SCENERY_SCENES[0];
  }, [flixConfig.sceneryId, flixConfig.shuffleScenes, nonPlainScenes, shuffledSceneIdx]);

  // Dynamic backdrop preview when hovering/focusing titles
  const [hoveredBackdrop, setHoveredBackdrop] = useState<string | null>(null);
  const [hoveredTitleId, setHoveredTitleId] = useState<string | null>(null);
  const [trailerPlayingId, setTrailerPlayingId] = useState<string | null>(null);

  useEffect(() => {
    if (!flixConfig.playTrailers || !hoveredTitleId) {
      setTrailerPlayingId(null);
      return;
    }
    const timer = window.setTimeout(() => {
      setTrailerPlayingId(hoveredTitleId);
    }, flixConfig.trailerDelaySec * 1000);
    return () => window.clearTimeout(timer);
  }, [flixConfig.playTrailers, flixConfig.trailerDelaySec, hoveredTitleId]);

  // Build unified catalog entries (real live channels + curated cinema entries)
  const catalogEntries = useMemo<FlixCatalogEntry[]>(() => {
    const channelEntries: FlixCatalogEntry[] = quickChannels.slice(0, 6).map((ch, idx) => {
      const grp = (ch.group || '').toLowerCase();
      const genre: Exclude<FlixGenre, 'Todos'> = grp.includes('esport')
        ? 'Esportes'
        : grp.includes('film') || grp.includes('cine')
        ? 'Ação'
        : grp.includes('infan') || grp.includes('kid')
        ? 'Animação'
        : grp.includes('ser')
        ? 'Drama'
        : idx % 2 === 0
        ? 'Ação'
        : 'Suspense';
      const fallbackImgs = [wpOceanImg, wpCityImg, wpSpaceImg, wpCinemaImg, shelfSportsImg, shelfMusicImg];
      return {
        id: `ch-${ch.id}`,
        title: ch.name,
        subtitle: ch.epgNow?.title ? `Agora: ${ch.epgNow.title}` : ch.group || 'TV ao Vivo',
        genre,
        year: 'AO VIVO',
        rating: 'HD',
        backdropUrl: fallbackImgs[idx % fallbackImgs.length],
        target: 'iptv',
        channel: ch,
        accentHex: look.accentHex,
      };
    });

    const combined = [...DEFAULT_CATALOG_ENTRIES, ...channelEntries];
    const hiddenSet = new Set(flixConfig.hiddenTitleIds);
    return combined.filter((item) => !hiddenSet.has(item.id));
  }, [quickChannels, flixConfig.hiddenTitleIds, look.accentHex]);

  const filteredCatalog = useMemo(() => {
    if (flixConfig.genreFilter === 'Todos') return catalogEntries;
    const exact = catalogEntries.filter((c) => c.genre === flixConfig.genreFilter);
    return exact.length > 0 ? exact : catalogEntries;
  }, [catalogEntries, flixConfig.genreFilter]);

  // Featured billboard carousel state
  const [billboardIdx, setBillboardIdx] = useState(0);
  const billboardSlides = useMemo(() => {
    const slides = filteredCatalog.slice(0, 5);
    return slides.length > 0 ? slides : DEFAULT_CATALOG_ENTRIES.slice(0, 3);
  }, [filteredCatalog]);

  useEffect(() => {
    if (!flixConfig.showBillboard || billboardSlides.length <= 1) return;
    const id = window.setInterval(() => {
      setBillboardIdx((i) => (i + 1) % billboardSlides.length);
    }, 8500);
    return () => window.clearInterval(id);
  }, [flixConfig.showBillboard, billboardSlides.length]);

  const currentBillboard = billboardSlides[billboardIdx % billboardSlides.length] || DEFAULT_CATALOG_ENTRIES[0];

  const backdropSrc =
    flixConfig.backdropPreview && hoveredBackdrop
      ? hoveredBackdrop
      : activeScene.isPlain
      ? ''
      : activeScene.url;
  const dimAlpha = getDimOpacity(flixConfig.bgDimming);

  const cardMotionClass =
    flixConfig.focusMotion === 'spring'
      ? 'flix-card-spring'
      : flixConfig.focusMotion === 'smooth'
      ? 'flix-card-smooth'
      : 'flix-card-none';

  const appScaleVar =
    flixConfig.focusMotion === 'spring' ? '1.12' : flixConfig.focusMotion === 'smooth' ? '1.05' : '1';

  const appTileDimensions = useMemo(() => {
    if (flixConfig.iconShape === 'banner') {
      return flixConfig.iconSize === 'small'
        ? 'w-32 h-18'
        : flixConfig.iconSize === 'large'
        ? 'w-44 h-24'
        : 'w-36 h-20';
    }
    return flixConfig.iconSize === 'small'
      ? 'w-14 h-14'
      : flixConfig.iconSize === 'large'
      ? 'w-20 h-20'
      : 'w-16 h-16';
  }, [flixConfig.iconShape, flixConfig.iconSize]);

  const appTileRadius =
    flixConfig.iconShape === 'circle'
      ? 'rounded-full'
      : flixConfig.iconShape === 'squircle'
      ? 'rounded-[28%]'
      : flixConfig.iconShape === 'banner'
      ? 'rounded-2xl'
      : 'rounded-2xl';

  const posterWidthClass =
    flixConfig.posterSize === 'small'
      ? 'w-44 sm:w-48'
      : flixConfig.posterSize === 'large'
      ? 'w-64 sm:w-72'
      : 'w-52 sm:w-56';

  const favoriteApps = useMemo(() => pinnedApps.filter((a) => a.pinned), [pinnedApps]);
  const liveMatches = useMemo(() => matches.filter((m) => m.state === 'in'), [matches]);
  const favoriteTeamMatch = useMemo(() => {
    const q = favoriteTeam.trim().toLowerCase();
    return (
      matches.find((m) => m.home.toLowerCase().includes(q) || m.away.toLowerCase().includes(q)) ||
      liveMatches[0] ||
      matches[0] ||
      null
    );
  }, [matches, liveMatches, favoriteTeam]);

  const weatherSummary = weatherData
    ? describeWeatherCode(weatherData.current.weatherCode, weatherData.current.isDay)
    : null;

  const hideTitle = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!flixConfig.hiddenTitleIds.includes(id)) {
      onUpdateFlixConfig({ hiddenTitleIds: [...flixConfig.hiddenTitleIds, id] });
    }
  };

  const launchCatalogEntry = (entry: FlixCatalogEntry) => {
    if (entry.channel) {
      onPlayChannel(entry.channel);
    } else {
      onNavigate(entry.target);
    }
  };

  const primaryBtnText =
    flixConfig.lookTheme === 'glass' || flixConfig.lookTheme === 'minimal' ? '#0B0C0E' : '#FFFFFF';

  const enabledCustomAddons = useMemo(
    () => flixConfig.customAddonRows.filter((r) => r.enabled),
    [flixConfig.customAddonRows]
  );

  return (
    <div
      className="relative h-full overflow-y-auto no-scrollbar pb-14"
      style={{ ['--flix-focus-ring' as string]: look.focusHex }}
    >
      {/* FULL-BLEED FLIX AMBIENT SCENERY / DYNAMIC BACKDROP LAYER */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {backdropSrc && (
          <img
            src={backdropSrc}
            alt=""
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover transition-all duration-700 ${
              trailerPlayingId ? 'scale-110 brightness-110' : 'scale-105'
            }`}
          />
        )}
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background: `linear-gradient(180deg, rgba(8,10,15,${Math.min(0.92, dimAlpha + 0.08)}) 0%, rgba(8,10,15,${dimAlpha}) 38%, ${rgbToRgba(theme.bg, 0.96)} 90%)`,
          }}
        />
      </div>

      <div className="relative z-10 max-w-[1440px] mx-auto space-y-8 pt-1">
        {/* FLIX SIGNATURE HEADER WIDGET STRIP: DUO CLOCK + SUN ARC + WEATHER + 3-DAY FORECAST + PROFILE */}
        <section className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex flex-wrap items-end gap-6 sm:gap-8">
            <FlixDuoClock
              style={flixConfig.clockStyle}
              format={flixConfig.clockFormat}
              showGreeting={flixConfig.showGreeting}
              showDate={flixConfig.showDate}
            />

            {flixConfig.showSunArc && (
              <div className="pb-1">
                <FlixSunArc
                  sunrise={weatherData?.daily?.[0]?.sunrise}
                  sunset={weatherData?.daily?.[0]?.sunset}
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* Weather + Optional 3-Day Forecast */}
            {flixConfig.showWeather && weatherData && weatherSummary && (
              <button
                type="button"
                onClick={() => onNavigate('weather')}
                className="flex items-center gap-4 px-4 py-2.5 text-left transition-transform hover:scale-[1.02]"
                style={{
                  backgroundColor: look.panelBg,
                  border: `1px solid ${look.panelEdge}`,
                  borderRadius: `${Math.min(20, look.cardRadiusPx)}px`,
                  backdropFilter: 'blur(14px)',
                }}
              >
                <div className="flex items-center gap-2.5">
                  <WeatherGlyph kind={weatherSummary.icon} className="w-6 h-6" color={look.focusHex} />
                  <div>
                    <div className="text-lg font-bold text-white tabular-nums leading-none">
                      {formatTemperature(weatherData.current.temp, flixConfig.tempUnit)}
                    </div>
                    <div className="text-[11px] text-white/65 mt-0.5 truncate max-w-[130px]">
                      {weatherData.location.name} · {weatherSummary.label}
                    </div>
                  </div>
                </div>

                {flixConfig.showForecast3Day && weatherData.daily.length > 1 && (
                  <div className="hidden lg:flex items-center gap-3 pl-4 border-l border-white/12">
                    {weatherData.daily.slice(1, 4).map((d) => {
                      const info = describeWeatherCode(d.weatherCode, true);
                      return (
                        <div key={d.date} className="text-center">
                          <div className="text-[10px] font-semibold text-white/60 uppercase">
                            {d.dayLabel}
                          </div>
                          <div className="my-0.5 flex justify-center">
                            <WeatherGlyph kind={info.icon} className="w-3.5 h-3.5" color="#E5E7EB" />
                          </div>
                          <div className="text-[11px] font-semibold text-white tabular-nums">
                            {formatTemperature(d.tempMax, flixConfig.tempUnit)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </button>
            )}

            {/* Scene Name + Ambient Scenery quick button */}
            <button
              type="button"
              onClick={onOpenSceneryMode}
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-white/85 hover:text-white transition-colors whitespace-nowrap shrink-0"
              style={{
                backgroundColor: look.panelBg,
                border: `1px solid ${look.panelEdge}`,
                borderRadius: `${Math.min(18, look.cardRadiusPx)}px`,
                backdropFilter: 'blur(14px)',
              }}
              title="Entrar no Modo Ambiente / Paisagem (S)"
            >
              <Monitor className="w-4 h-4" style={{ color: look.focusHex }} />
              {flixConfig.showSceneName ? activeScene.label : 'Modo Ambiente'}
            </button>

            {/* Who's Watching Profile Avatar */}
            {activeProfile && (
              <button
                type="button"
                onClick={onOpenProfiles}
                className="flex items-center gap-2.5 pr-3.5 pl-1.5 py-1.5 rounded-full hover:bg-white/12 transition-colors shrink-0"
                style={{
                  backgroundColor: look.panelBg,
                  border: `1px solid ${look.panelEdge}`,
                }}
                title="Trocar perfil (Quem está assistindo?)"
              >
                <span
                  className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
                  style={{ backgroundColor: activeProfile.color }}
                >
                  {activeProfile.initials}
                </span>
                <span className="hidden md:inline text-xs font-semibold text-white whitespace-nowrap">
                  {activeProfile.name}
                </span>
              </button>
            )}
          </div>
        </section>

        {/* FEATURED ROTATING BILLBOARD CAROUSEL (Flix Billboard) */}
        {flixConfig.showBillboard && currentBillboard && (
          <section
            className="relative overflow-hidden min-h-[270px] sm:min-h-[320px] flex flex-col justify-end p-6 sm:p-9"
            style={{
              borderRadius: `${look.billboardRadiusPx}px`,
              border: `1px solid ${look.panelEdge}`,
            }}
            onMouseEnter={() => {
              setHoveredTitleId(currentBillboard.id);
              if (flixConfig.backdropPreview) setHoveredBackdrop(currentBillboard.backdropUrl);
            }}
            onMouseLeave={() => {
              setHoveredTitleId(null);
              setHoveredBackdrop(null);
            }}
          >
            <img
              src={currentBillboard.backdropUrl}
              alt={currentBillboard.title}
              referrerPolicy="no-referrer"
              className={`absolute inset-0 w-full h-full object-cover transition-transform duration-1000 ${
                trailerPlayingId === currentBillboard.id ? 'scale-110' : 'scale-100'
              }`}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, rgba(6,9,14,0.92) 0%, rgba(6,9,14,0.68) 48%, rgba(6,9,14,0.18) 100%)',
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080C12]/90 via-transparent to-transparent" />

            {/* Top right carousel controls & trailer audio toggle */}
            <div className="relative z-10 flex items-center justify-between gap-4 mb-auto">
              <div className="flex items-center gap-2 text-xs font-semibold text-white/80">
                <span>Destaque KPlayer</span>
                <span aria-hidden="true">·</span>
                <span>{currentBillboard.genre}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{currentBillboard.year}</span>
                {flixConfig.showRatingBadge && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-amber-300 tabular-nums">
                      <Star className="w-3 h-3 fill-current" />
                      {currentBillboard.rating}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                {trailerPlayingId === currentBillboard.id && (
                  <button
                    type="button"
                    onClick={() => onUpdateFlixConfig({ trailerSound: !flixConfig.trailerSound })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/55 text-xs font-medium text-white hover:bg-black/75 transition-colors"
                    title="Alternar som da prévia"
                  >
                    {flixConfig.trailerSound ? (
                      <Volume2 className="w-3.5 h-3.5" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5" />
                    )}
                    <span>Prévia ativa</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setBillboardIdx((i) => (i - 1 + billboardSlides.length) % billboardSlides.length)
                  }
                  className="w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center transition-colors"
                  aria-label="Destaque anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setBillboardIdx((i) => (i + 1) % billboardSlides.length)}
                  className="w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center transition-colors"
                  aria-label="Próximo destaque"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative z-10 max-w-2xl mt-8 space-y-4">
              <h1
                className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.06]"
                style={{ textWrap: 'balance' }}
              >
                {currentBillboard.title}
              </h1>
              <p className="text-sm sm:text-base text-white/78 max-w-xl leading-relaxed">
                {currentBillboard.subtitle}
                {headlines[0] ? ` · Manchete: ${headlines[0].title}` : ''}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => launchCatalogEntry(currentBillboard)}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full text-sm font-bold transition-transform hover:scale-[1.03] whitespace-nowrap shrink-0 shadow-lg"
                  style={{
                    backgroundColor: look.accentHex,
                    color: primaryBtnText,
                  }}
                >
                  <Play className="w-4 h-4 fill-current" />
                  Assistir agora
                </button>

                {recentHistory[0] && (
                  <button
                    type="button"
                    onClick={() => onResumeRecent(recentHistory[0])}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-semibold text-white bg-white/14 hover:bg-white/22 backdrop-blur-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <History className="w-4 h-4" />
                    Continuar: {recentHistory[0].title}
                  </button>
                )}

                {!launcherModeActive && (
                  <button
                    type="button"
                    onClick={onOpenDefaultSetup}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-full text-sm font-semibold text-white/85 hover:text-white bg-white/10 hover:bg-white/18 backdrop-blur-md transition-colors whitespace-nowrap shrink-0"
                  >
                    Definir como Home
                  </button>
                )}

                {(activeTrack || activeRadio) && (
                  <button
                    type="button"
                    onClick={onToggleAudioPlay}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-full text-sm font-semibold text-white bg-white/12 hover:bg-white/20 backdrop-blur-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Music2 className="w-4 h-4" style={{ color: look.focusHex }} />
                    {isAudioPlaying ? 'Pausar áudio' : 'Retomar áudio'}
                  </button>
                )}
              </div>

              {/* Billboard slide progress indicators */}
              <div className="flex items-center gap-2 pt-2">
                {billboardSlides.map((slide, i) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setBillboardIdx(i)}
                    className="h-1 rounded-full transition-all"
                    style={{
                      width: i === billboardIdx % billboardSlides.length ? '28px' : '8px',
                      backgroundColor:
                        i === billboardIdx % billboardSlides.length
                          ? look.accentHex
                          : 'rgba(255,255,255,0.3)',
                    }}
                    aria-label={`Ir para destaque ${i + 1}`}
                  />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* YOUR APPS DOCK (Flix Signature: Shapes, Sizes, Labels, Dynamic Colour Glow, All Apps Tile) */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-white">
              Seus apps favoritos
            </h2>
            <div className="flex items-center gap-4 text-xs text-white/65">
              <button
                type="button"
                onClick={() => onUpdateFlixConfig({ showAllAppsRow: !flixConfig.showAllAppsRow })}
                className="hover:text-white transition-colors whitespace-nowrap"
              >
                {flixConfig.showAllAppsRow ? 'Ocultar grade completa' : 'Expandir todos na inicial'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('apps')}
                className="font-semibold hover:text-white transition-colors whitespace-nowrap"
                style={{ color: look.focusHex }}
              >
                Gerenciar apps
              </button>
            </div>
          </div>

          <div className="flex items-start gap-5 overflow-x-auto no-scrollbar py-3 px-2 -mx-2">
            {/* Built-in KPlayer Media Shortcuts + Pinned Android TV Apps */}
            {[
              { id: 'kp-iptv', name: 'TV ao Vivo', accentHex: '#E50914', icon: Tv, onClick: () => onNavigate('iptv') },
              { id: 'kp-movies', name: 'Filmes', accentHex: '#2563EB', icon: Film, onClick: () => onNavigate('movies') },
              { id: 'kp-radio', name: 'Rádio', accentHex: '#0EA5E9', icon: Radio, onClick: () => onNavigate('radio') },
              { id: 'kp-music', name: 'Músicas', accentHex: '#8B5CF6', icon: Music2, onClick: () => onNavigate('music') },
              { id: 'kp-sports', name: 'Placar', accentHex: '#10B981', icon: Trophy, onClick: () => onNavigate('sports') },
              { id: 'kp-smarthome', name: 'Casa Smart', accentHex: '#F59E0B', icon: Lightbulb, onClick: () => onNavigate('smarthome') },
            ].map((hub) => {
              const Icon = hub.icon;
              return (
                <button
                  key={hub.id}
                  type="button"
                  onClick={hub.onClick}
                  className="group flex flex-col items-center gap-2 shrink-0 focus:outline-none"
                >
                  <div
                    className={`flix-app-tile ${appTileDimensions} ${appTileRadius} flex items-center justify-center text-white relative overflow-hidden`}
                    style={{
                      background: `linear-gradient(145deg, ${hub.accentHex}, #0E121A)`,
                      ['--flix-app-glow' as string]: flixConfig.colorGlow
                        ? `${hub.accentHex}99`
                        : 'rgba(255,255,255,0.28)',
                      ['--flix-app-scale' as string]: appScaleVar,
                    }}
                  >
                    <Icon className={flixConfig.iconSize === 'large' ? 'w-8 h-8' : 'w-6 h-6'} />
                    {flixConfig.iconShape === 'banner' && (
                      <span className="ml-2.5 text-sm font-bold tracking-tight">{hub.name}</span>
                    )}
                  </div>
                  {flixConfig.iconShape !== 'banner' && flixConfig.appLabels !== 'never' && (
                    <span
                      className={`text-xs font-medium text-white/85 truncate max-w-[82px] transition-opacity ${
                        flixConfig.appLabels === 'focus'
                          ? 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                          : 'opacity-100'
                      }`}
                    >
                      {hub.name}
                    </span>
                  )}
                </button>
              );
            })}

            {favoriteApps.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => onLaunchTvApp(app)}
                className="group flex flex-col items-center gap-2 shrink-0 focus:outline-none"
              >
                <div
                  className={`flix-app-tile ${appTileDimensions} ${appTileRadius} flex items-center justify-center text-white font-extrabold tracking-tight`}
                  style={{
                    background: `linear-gradient(145deg, ${app.accentHex}, rgba(12,16,24,0.92))`,
                    ['--flix-app-glow' as string]: flixConfig.colorGlow
                      ? `${app.accentHex}AA`
                      : 'rgba(255,255,255,0.28)',
                    ['--flix-app-scale' as string]: appScaleVar,
                  }}
                >
                  <span className={flixConfig.iconShape === 'banner' ? 'text-sm px-3 truncate' : 'text-lg'}>
                    {flixConfig.iconShape === 'banner' ? app.name : app.name.slice(0, 2).toUpperCase()}
                  </span>
                </div>
                {flixConfig.iconShape !== 'banner' && flixConfig.appLabels !== 'never' && (
                  <span
                    className={`text-xs font-medium text-white/80 truncate max-w-[82px] transition-opacity ${
                      flixConfig.appLabels === 'focus'
                        ? 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                        : 'opacity-100'
                    }`}
                  >
                    {app.name}
                  </span>
                )}
              </button>
            ))}

            {/* Flix "All Apps" Tile at end of favorites */}
            {flixConfig.showAllAppsTile && (
              <button
                type="button"
                onClick={() => onNavigate('apps')}
                className="group flex flex-col items-center gap-2 shrink-0 focus:outline-none"
              >
                <div
                  className={`flix-app-tile ${appTileDimensions} ${appTileRadius} flex items-center justify-center text-white`}
                  style={{
                    backgroundColor: look.panelBg,
                    border: `1px solid ${look.panelEdge}`,
                    ['--flix-app-glow' as string]: flixConfig.colorGlow
                      ? `${look.focusHex}88`
                      : 'rgba(255,255,255,0.28)',
                    ['--flix-app-scale' as string]: appScaleVar,
                  }}
                >
                  <Grid2x2 className="w-6 h-6" />
                  {flixConfig.iconShape === 'banner' && (
                    <span className="ml-2.5 text-sm font-bold">Todos os apps</span>
                  )}
                </div>
                {flixConfig.iconShape !== 'banner' && flixConfig.appLabels !== 'never' && (
                  <span className="text-xs font-medium text-white/75 whitespace-nowrap">Todos</span>
                )}
              </button>
            )}
          </div>

          {/* Optional Integrated All Apps Grid right on the Home Screen (Flix signature) */}
          {flixConfig.showAllAppsRow && (
            <div
              className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 p-4 mt-2"
              style={{
                backgroundColor: look.panelBg,
                border: `1px solid ${look.panelEdge}`,
                borderRadius: `${look.cardRadiusPx}px`,
                backdropFilter: 'blur(14px)',
              }}
            >
              {pinnedApps.map((app) => (
                <div
                  key={app.id}
                  className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onLaunchTvApp(app)}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                  >
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0"
                      style={{ backgroundColor: app.accentHex }}
                    >
                      {app.name.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="text-xs font-semibold text-white truncate">{app.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTogglePinApp(app.id)}
                    className="p-1.5 rounded-lg hover:bg-white/15 transition-colors shrink-0"
                    style={{ color: app.pinned ? look.focusHex : 'rgba(255,255,255,0.4)' }}
                    title={app.pinned ? 'Desafixar dos favoritos' : 'Fixar nos favoritos'}
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* CONTINUE WATCHING ROW */}
        {flixConfig.showContinueWatching && recentHistory.length > 0 && (
          <section className="space-y-3.5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-white">
                Continuar assistindo
              </h2>
              <button
                type="button"
                onClick={onClearRecent}
                className="text-xs font-semibold text-white/60 hover:text-white transition-colors whitespace-nowrap"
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
                  className={`${cardMotionClass} group shrink-0 w-64 sm:w-72 overflow-hidden text-left flex flex-col`}
                  style={{
                    backgroundColor: look.panelBg,
                    border: `1px solid ${look.panelEdge}`,
                    borderRadius: `${look.cardRadiusPx}px`,
                  }}
                >
                  <div className="relative aspect-video w-full bg-black/50 flex items-center justify-center overflow-hidden">
                    {item.artworkUrl ? (
                      <img
                        src={item.artworkUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-20 h-20 object-contain"
                      />
                    ) : item.kind === 'radio' ? (
                      <Radio className="w-8 h-8" style={{ color: look.focusHex }} />
                    ) : item.kind === 'music' ? (
                      <Music2 className="w-8 h-8" style={{ color: look.focusHex }} />
                    ) : (
                      <Tv className="w-8 h-8" style={{ color: look.focusHex }} />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                    <div
                      className="absolute bottom-3 right-3 w-9 h-9 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
                      style={{ backgroundColor: look.accentHex, color: primaryBtnText }}
                    >
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </div>
                    <div className="absolute bottom-0 inset-x-0 h-1 bg-white/18">
                      <div className="h-full w-2/5" style={{ backgroundColor: look.accentHex }} />
                    </div>
                  </div>
                  <div className="px-4 py-3">
                    <div className="text-sm font-semibold text-white truncate">{item.title}</div>
                    <div className="text-xs text-white/60 truncate mt-0.5">{item.subtitle}</div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* FLIX GENRE FILTER + TOP 10 NUMBERED ROW */}
        {flixConfig.showCatalogRows && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <h2 className="text-base sm:text-lg font-bold tracking-tight text-white">
                  {flixConfig.showTopTen ? 'Top 10 em alta hoje' : 'Catálogo em destaque'}
                </h2>
                {flixConfig.hiddenTitleIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onUpdateFlixConfig({ hiddenTitleIds: [] })}
                    className="text-xs text-white/55 hover:text-white transition-colors"
                  >
                    Restaurar {flixConfig.hiddenTitleIds.length} oculto(s)
                  </button>
                )}
              </div>

              {/* Interactive Genre Filter Segmented Row */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
                {FLIX_GENRES.map((genre) => {
                  const active = flixConfig.genreFilter === genre;
                  return (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => onUpdateFlixConfig({ genreFilter: genre })}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                      style={{
                        backgroundColor: active ? look.accentHex : 'rgba(255,255,255,0.08)',
                        color: active ? primaryBtnText : 'rgba(255,255,255,0.78)',
                      }}
                    >
                      {genre}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-stretch gap-5 overflow-x-auto no-scrollbar py-3 px-2 -mx-2">
              {filteredCatalog.slice(0, 10).map((entry, idx) => (
                <div
                  key={entry.id}
                  className="relative flex items-end shrink-0"
                  onMouseEnter={() => {
                    setHoveredTitleId(entry.id);
                    if (flixConfig.backdropPreview) setHoveredBackdrop(entry.backdropUrl);
                  }}
                  onMouseLeave={() => {
                    setHoveredTitleId(null);
                    setHoveredBackdrop(null);
                  }}
                >
                  {/* Signature Flix / Netflix Giant Top 10 Numeral */}
                  {flixConfig.showTopTen && (
                    <span
                      aria-hidden="true"
                      className="select-none font-black tabular-nums leading-[0.82] -mr-4 z-0 pointer-events-none"
                      style={{
                        fontSize: flixConfig.posterSize === 'large' ? '6.5rem' : '5.25rem',
                        color: 'transparent',
                        WebkitTextStroke: '2px rgba(255,255,255,0.34)',
                      }}
                    >
                      {idx + 1}
                    </span>
                  )}

                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => launchCatalogEntry(entry)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        launchCatalogEntry(entry);
                      }
                    }}
                    className={`${cardMotionClass} group relative z-10 ${posterWidthClass} overflow-hidden text-left flex flex-col cursor-pointer`}
                    style={{
                      backgroundColor: look.panelBg,
                      border: `1px solid ${look.panelEdge}`,
                      borderRadius: `${look.cardRadiusPx}px`,
                    }}
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-black/50">
                      <img
                        src={entry.backdropUrl}
                        alt={entry.title}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover transition-transform duration-500 ${
                          trailerPlayingId === entry.id ? 'scale-110' : 'group-hover:scale-105'
                        }`}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />

                      {/* Hide title quick button on hover */}
                      <button
                        type="button"
                        onClick={(e) => hideTitle(entry.id, e)}
                        className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-black/60 text-white/80 hover:text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Ocultar título da tela inicial"
                        aria-label={`Ocultar ${entry.title}`}
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                      </button>

                      <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[11px] font-semibold text-white/85">
                        <span className="truncate">{entry.genre}</span>
                        {flixConfig.showRatingBadge && (
                          <span className="inline-flex items-center gap-1 text-amber-300 tabular-nums shrink-0">
                            <Star className="w-3 h-3 fill-current" />
                            {entry.rating}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="px-3.5 py-3">
                      <div className="text-sm font-semibold text-white truncate">{entry.title}</div>
                      <div className="text-xs text-white/60 truncate mt-0.5">{entry.subtitle}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* LIVE TV / IPTV ROW WITH EPG PROGRESS */}
        {flixConfig.showLiveTvRow && (
          <section className="space-y-3.5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-white">
                Ao vivo agora na TV
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('iptv')}
                className="text-xs font-semibold hover:underline whitespace-nowrap"
                style={{ color: look.focusHex }}
              >
                Abrir guia completo →
              </button>
            </div>

            {quickChannels.length === 0 ? (
              <button
                type="button"
                onClick={() => onNavigate('iptv')}
                className={`${cardMotionClass} w-full p-6 text-left flex items-center justify-between gap-4`}
                style={{
                  backgroundColor: look.panelBg,
                  border: `1px solid ${look.panelEdge}`,
                  borderRadius: `${look.cardRadiusPx}px`,
                }}
              >
                <div>
                  <div className="text-base font-bold text-white">Explorar canais IPTV ao vivo</div>
                  <div className="text-sm text-white/65 mt-1">
                    Carregue canais abertos do Brasil, filmes e séries ou adicione sua própria lista .m3u8.
                  </div>
                </div>
                <span
                  className="px-5 py-2.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0"
                  style={{ backgroundColor: look.accentHex, color: primaryBtnText }}
                >
                  Abrir IPTV
                </span>
              </button>
            ) : (
              <div className="flex items-stretch gap-5 overflow-x-auto no-scrollbar py-2 px-1 -mx-1">
                {quickChannels.slice(0, 10).map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onPlayChannel(ch)}
                    className={`${cardMotionClass} group shrink-0 w-60 sm:w-64 overflow-hidden text-left flex flex-col`}
                    style={{
                      backgroundColor: look.panelBg,
                      border: `1px solid ${look.panelEdge}`,
                      borderRadius: `${look.cardRadiusPx}px`,
                    }}
                  >
                    <div className="relative aspect-video w-full bg-black/55 flex items-center justify-center p-5 overflow-hidden">
                      {ch.logo ? (
                        <img
                          src={ch.logo}
                          alt={ch.name}
                          referrerPolicy="no-referrer"
                          className="max-h-14 max-w-[72%] object-contain"
                        />
                      ) : (
                        <Tv className="w-8 h-8" style={{ color: look.focusHex }} />
                      )}
                      <span className="absolute top-2.5 left-3 text-[11px] font-bold text-red-400">
                        AO VIVO
                      </span>
                      <div
                        className="absolute bottom-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{ backgroundColor: look.accentHex, color: primaryBtnText }}
                      >
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      </div>
                      {typeof ch.epgNow?.progressPct === 'number' && ch.epgNow.progressPct > 0 && (
                        <div className="absolute bottom-0 inset-x-0 h-1 bg-white/15">
                          <div
                            className="h-full"
                            style={{
                              width: `${Math.min(100, Math.max(4, ch.epgNow.progressPct))}%`,
                              backgroundColor: look.accentHex,
                            }}
                          />
                        </div>
                      )}
                    </div>
                    <div className="px-4 py-3">
                      <div className="text-sm font-semibold text-white truncate">{ch.name}</div>
                      <div className="text-xs text-white/60 truncate mt-0.5">
                        {ch.epgNow?.title || ch.group || 'Transmissão ao vivo'}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* CUSTOM ADDON ROWS (Stremio / M3U Addons from Flix Settings) */}
        {enabledCustomAddons.length > 0 && (
          <section className="space-y-3.5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4" style={{ color: look.focusHex }} />
                <h2 className="text-base sm:text-lg font-bold tracking-tight text-white">
                  Fileiras de Addons & Catálogos
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="text-xs font-semibold hover:underline whitespace-nowrap"
                style={{ color: look.focusHex }}
              >
                Gerenciar addons →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {enabledCustomAddons.map((addon) => (
                <button
                  key={addon.id}
                  type="button"
                  onClick={() => onNavigate(addon.kind === 'stremio' ? 'movies' : 'iptv')}
                  className={`${cardMotionClass} p-4 text-left flex items-center justify-between gap-4`}
                  style={{
                    backgroundColor: look.panelBg,
                    border: `1px solid ${look.panelEdge}`,
                    borderRadius: `${look.cardRadiusPx}px`,
                  }}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white/60">
                      {addon.kind === 'stremio' ? 'Catálogo Stremio / Cinemeta' : 'Playlist IPTV (.m3u)'}
                    </div>
                    <div className="text-sm font-bold text-white truncate mt-0.5">{addon.name}</div>
                    <div className="text-[11px] text-white/45 truncate mt-1 font-mono">{addon.url}</div>
                  </div>
                  <Play className="w-4 h-4 shrink-0" style={{ color: look.focusHex }} />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* LIVE SPORTS & RADIO QUICK SHELF */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Placar da Bola */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">Placar da Bola</h2>
              <button
                type="button"
                onClick={() => onNavigate('sports')}
                className="text-xs font-semibold hover:underline"
                style={{ color: look.focusHex }}
              >
                Ver estatísticas →
              </button>
            </div>
            {favoriteTeamMatch ? (
              <button
                type="button"
                onClick={() => onOpenMatch(favoriteTeamMatch)}
                className={`${cardMotionClass} w-full p-5 text-left flex items-center justify-between gap-4`}
                style={{
                  backgroundColor: look.panelBg,
                  border: `1px solid ${look.panelEdge}`,
                  borderRadius: `${look.cardRadiusPx}px`,
                }}
              >
                <div className="min-w-0">
                  <div className="text-xs text-white/60">
                    {favoriteTeamMatch.league} · {favoriteTeamMatch.status}
                  </div>
                  <div className="text-lg font-bold text-white mt-1 truncate">
                    {favoriteTeamMatch.home} vs {favoriteTeamMatch.away}
                  </div>
                  <div className="text-xs text-white/55 mt-1">
                    Toque para abrir estatísticas, eventos e escalações
                  </div>
                </div>
                <div className="text-2xl font-black tabular-nums text-white shrink-0">
                  {favoriteTeamMatch.score || 'vs'}
                </div>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('sports')}
                className={`${cardMotionClass} w-full p-5 text-left text-sm text-white/75`}
                style={{
                  backgroundColor: look.panelBg,
                  border: `1px solid ${look.panelEdge}`,
                  borderRadius: `${look.cardRadiusPx}px`,
                }}
              >
                Abrir Placar da Bola ao vivo e estatísticas completas.
              </button>
            )}
          </div>

          {/* Rádios ao Vivo */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">Rádios ao vivo</h2>
              <button
                type="button"
                onClick={() => onNavigate('radio')}
                className="text-xs font-semibold hover:underline"
                style={{ color: look.focusHex }}
              >
                Explorar estações →
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {quickRadios.slice(0, 2).map((st) => (
                <button
                  key={st.uuid}
                  type="button"
                  onClick={() => onPlayRadio(st)}
                  className={`${cardMotionClass} p-4 text-left flex items-center gap-3`}
                  style={{
                    backgroundColor: look.panelBg,
                    border: `1px solid ${look.panelEdge}`,
                    borderRadius: `${look.cardRadiusPx}px`,
                  }}
                >
                  <div className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                    {st.favicon ? (
                      <img
                        src={st.favicon}
                        alt={st.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Radio className="w-5 h-5" style={{ color: look.focusHex }} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{st.name}</div>
                    <div className="text-xs text-white/60 truncate">
                      {st.country || 'Brasil'} · {st.bitrate ? `${st.bitrate} kbps` : 'Ao vivo'}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* SUBTLE SCENE NAME & QUICK SCENERY FOOTER */}
        {flixConfig.showSceneName && (
          <div className="flex items-center justify-between gap-4 pt-2 text-xs text-white/50">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-3.5 h-3.5" />
              <span>
                Paisagem: {activeScene.label} · {activeScene.location}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                const idx = FLIX_SCENERY_SCENES.findIndex((s) => s.id === activeScene.id);
                const next = FLIX_SCENERY_SCENES[(idx + 1) % FLIX_SCENERY_SCENES.length];
                onUpdateFlixConfig({ sceneryId: next.id, shuffleScenes: false });
              }}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Trocar paisagem
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
