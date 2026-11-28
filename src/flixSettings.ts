import wpOceanImg from './assets/images/flix_scenery_aerial_ocean_1795883998946.jpg';
import wpCityImg from './assets/images/flix_scenery_city_night_1795884000515.jpg';
import wpSpaceImg from './assets/images/flix_scenery_space_earth_1795884002587.jpg';
import wpFireplaceImg from './assets/images/flix_scenery_cozy_fireplace_1795884001811.jpg';
import wpHorizonImg from './assets/images/tv_launcher_wallpaper_horizon_1795838852366.jpg';
import wpCinemaImg from './assets/images/tv_launcher_wallpaper_cinema_1795838852849.jpg';
import wpGtvHeroImg from './assets/images/gtv_hero_cinema_1795881331331.jpg';

export type FlixLookTheme = 'cinema' | 'glass' | 'midnight' | 'minimal';
export type FlixHomeFocus = 'apps' | 'watching';
export type FlixIconShape = 'circle' | 'squircle' | 'rounded' | 'banner';
export type FlixIconSize = 'small' | 'medium' | 'large';
export type FlixLabelMode = 'always' | 'focus' | 'never';
export type FlixMotionMode = 'spring' | 'smooth' | 'none';
export type FlixClockStyle = 'duo' | 'thin' | 'bold';
export type FlixClockFormat = '24' | '12';
export type FlixTempUnit = 'c' | 'f';
export type FlixDimLevel = 'low' | 'medium' | 'high';
export type FlixIdleSeconds = 0 | 30 | 60 | 120 | 300;
export type FlixPosterSize = 'small' | 'medium' | 'large';
export type FlixTrailerDelay = 1 | 2 | 3 | 5 | 8;

export interface FlixAddonRow {
  id: string;
  name: string;
  url: string;
  kind: 'stremio' | 'm3u';
  enabled: boolean;
}

export interface FlixProfile {
  id: string;
  name: string;
  initials: string;
  color: string;
  isKids?: boolean;
}

export interface FlixSceneryScene {
  id: string;
  label: string;
  category: string;
  location: string;
  url: string;
  isPlain?: boolean;
}

export const FLIX_SCENERY_SCENES: FlixSceneryScene[] = [
  {
    id: 'ocean',
    label: 'Costa Vulcânica',
    category: 'Oceano',
    location: 'Atlântico Norte · Crepúsculo',
    url: wpOceanImg,
  },
  {
    id: 'city',
    label: 'Metrópole Noturna',
    category: 'Cidades',
    location: 'Baía Costeira · Vista Aérea',
    url: wpCityImg,
  },
  {
    id: 'space',
    label: 'Terra em Órbita',
    category: 'Espaço',
    location: 'Órbita Baixa · Horizonte Azul',
    url: wpSpaceImg,
  },
  {
    id: 'fireplace',
    label: 'Lareira Minimalista',
    category: 'Ambiente',
    location: 'Sala Escura · Brasas Suaves',
    url: wpFireplaceImg,
  },
  {
    id: 'coast',
    label: 'Penhascos ao Entardecer',
    category: 'Natureza',
    location: 'Costa Serena · Hora Azul',
    url: wpGtvHeroImg,
  },
  {
    id: 'horizon',
    label: 'Horizonte Alpino',
    category: 'Natureza',
    location: 'Cordilheira · Neblina Matinal',
    url: wpHorizonImg,
  },
  {
    id: 'cinema',
    label: 'Sala de Projeção',
    category: 'Cinema',
    location: 'Estúdio KPlayer · 4K HDR',
    url: wpCinemaImg,
  },
  {
    id: 'plain',
    label: 'Escuro Puro',
    category: 'Minimal',
    location: 'Sem imagem de fundo',
    url: '',
    isPlain: true,
  },
];

export const FLIX_GENRES = [
  'Todos',
  'Ação',
  'Comédia',
  'Drama',
  'Suspense',
  'Terror',
  'Ficção',
  'Animação',
  'Esportes',
] as const;

export type FlixGenre = (typeof FLIX_GENRES)[number];

export interface FlixLauncherConfig {
  // Look
  lookTheme: FlixLookTheme;
  homeOpensOn: FlixHomeFocus;
  // Icons & Apps Dock
  iconShape: FlixIconShape;
  iconSize: FlixIconSize;
  appLabels: FlixLabelMode;
  colorGlow: boolean;
  focusMotion: FlixMotionMode;
  showAllAppsRow: boolean;
  showAllAppsTile: boolean;
  // Clock & Weather
  clockStyle: FlixClockStyle;
  clockFormat: FlixClockFormat;
  showGreeting: boolean;
  showDate: boolean;
  showSunArc: boolean;
  showWeather: boolean;
  showForecast3Day: boolean;
  tempUnit: FlixTempUnit;
  // Wallpaper & Ambient Scenery
  sceneryId: string;
  shuffleScenes: boolean;
  bgDimming: FlixDimLevel;
  showSceneName: boolean;
  idleSeconds: FlixIdleSeconds;
  // Movies, Shows & Rows
  showCatalogRows: boolean;
  showBillboard: boolean;
  showContinueWatching: boolean;
  showTopTen: boolean;
  showLiveTvRow: boolean;
  genreFilter: FlixGenre;
  posterSize: FlixPosterSize;
  showRatingBadge: boolean;
  backdropPreview: boolean;
  playTrailers: boolean;
  trailerDelaySec: FlixTrailerDelay;
  trailerSound: boolean;
  hiddenTitleIds: string[];
  customAddonRows: FlixAddonRow[];
  // Profiles
  activeProfileId: string;
  profiles: FlixProfile[];
}

export const DEFAULT_FLIX_PROFILES: FlixProfile[] = [
  { id: 'main', name: 'Principal', initials: 'KP', color: '#E50914' },
  { id: 'living', name: 'Sala de Estar', initials: 'SL', color: '#5AA9FF' },
  { id: 'kids', name: 'Infantil', initials: 'KD', color: '#10B981', isKids: true },
];

export const DEFAULT_FLIX_ADDON_ROWS: FlixAddonRow[] = [
  {
    id: 'cinemeta-movies',
    name: 'Filmes em Alta · Catálogo Aberto',
    url: 'https://v3-cinemeta.strem.io/manifest.json',
    kind: 'stremio',
    enabled: true,
  },
  {
    id: 'iptv-brasil-live',
    name: 'TV Aberta & Esportes Brasil',
    url: 'https://iptv-org.github.io/iptv/countries/br.m3u',
    kind: 'm3u',
    enabled: true,
  },
];

export const DEFAULT_FLIX_CONFIG: FlixLauncherConfig = {
  lookTheme: 'cinema',
  homeOpensOn: 'apps',
  iconShape: 'circle',
  iconSize: 'medium',
  appLabels: 'always',
  colorGlow: true,
  focusMotion: 'spring',
  showAllAppsRow: false,
  showAllAppsTile: true,
  clockStyle: 'duo',
  clockFormat: '24',
  showGreeting: true,
  showDate: true,
  showSunArc: true,
  showWeather: true,
  showForecast3Day: true,
  tempUnit: 'c',
  sceneryId: 'ocean',
  shuffleScenes: false,
  bgDimming: 'medium',
  showSceneName: true,
  idleSeconds: 60,
  showCatalogRows: true,
  showBillboard: true,
  showContinueWatching: true,
  showTopTen: true,
  showLiveTvRow: true,
  genreFilter: 'Todos',
  posterSize: 'medium',
  showRatingBadge: true,
  backdropPreview: true,
  playTrailers: true,
  trailerDelaySec: 2,
  trailerSound: false,
  hiddenTitleIds: [],
  customAddonRows: DEFAULT_FLIX_ADDON_ROWS,
  activeProfileId: 'main',
  profiles: DEFAULT_FLIX_PROFILES,
};

export interface FlixLookSpec {
  id: FlixLookTheme;
  label: string;
  description: string;
  themeIndex: number;
  accentHex: string;
  focusHex: string;
  panelBg: string;
  panelEdge: string;
  cardRadiusPx: number;
  billboardRadiusPx: number;
}

export const FLIX_LOOK_SPECS: Record<FlixLookTheme, FlixLookSpec> = {
  cinema: {
    id: 'cinema',
    label: 'Cinema',
    description: 'Vermelho cinema sobre vidro escuro e foco azul',
    themeIndex: 0,
    accentHex: '#E50914',
    focusHex: '#5AA9FF',
    panelBg: 'rgba(8, 12, 18, 0.72)',
    panelEdge: 'rgba(255, 255, 255, 0.14)',
    cardRadiusPx: 18,
    billboardRadiusPx: 22,
  },
  glass: {
    id: 'glass',
    label: 'Glass',
    description: 'Painéis translúcidos estilo Apple TV, bordas suaves e foco branco',
    themeIndex: 1,
    accentHex: '#F5F5F7',
    focusHex: '#8EC5FF',
    panelBg: 'rgba(255, 255, 255, 0.14)',
    panelEdge: 'rgba(255, 255, 255, 0.28)',
    cardRadiusPx: 24,
    billboardRadiusPx: 28,
  },
  midnight: {
    id: 'midnight',
    label: 'Midnight',
    description: 'Violeta profundo para sessões noturnas na TV',
    themeIndex: 2,
    accentHex: '#8B5CF6',
    focusHex: '#A78BFA',
    panelBg: 'rgba(20, 11, 46, 0.72)',
    panelEdge: 'rgba(139, 92, 246, 0.28)',
    cardRadiusPx: 20,
    billboardRadiusPx: 24,
  },
  minimal: {
    id: 'minimal',
    label: 'Minimal',
    description: 'Neutro monocromático e cantos discretos para destacar a arte',
    themeIndex: 3,
    accentHex: '#E5E7EB',
    focusHex: '#FFFFFF',
    panelBg: 'rgba(14, 15, 18, 0.68)',
    panelEdge: 'rgba(255, 255, 255, 0.10)',
    cardRadiusPx: 10,
    billboardRadiusPx: 12,
  },
};

export function formatTemperature(tempC: number, unit: FlixTempUnit): string {
  if (unit === 'f') {
    return `${Math.round((tempC * 9) / 5 + 32)}°F`;
  }
  return `${Math.round(tempC)}°C`;
}

export function getDimOpacity(level: FlixDimLevel): number {
  if (level === 'low') return 0.42;
  if (level === 'high') return 0.84;
  return 0.64;
}

export function mergeFlixConfig(raw: unknown): FlixLauncherConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_FLIX_CONFIG;
  const obj = raw as Partial<FlixLauncherConfig>;
  return {
    ...DEFAULT_FLIX_CONFIG,
    ...obj,
    hiddenTitleIds: Array.isArray(obj.hiddenTitleIds) ? obj.hiddenTitleIds : DEFAULT_FLIX_CONFIG.hiddenTitleIds,
    customAddonRows: Array.isArray(obj.customAddonRows) ? obj.customAddonRows : DEFAULT_FLIX_ADDON_ROWS,
    profiles:
      Array.isArray(obj.profiles) && obj.profiles.length > 0 ? obj.profiles : DEFAULT_FLIX_PROFILES,
  };
}
