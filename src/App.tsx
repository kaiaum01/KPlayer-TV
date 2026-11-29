import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Film,
  HardDrive,
  Monitor,
  Pause,
  Play,
  Search,
  Settings,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { KP_THEMES } from './themes';
import type {
  AppUpdateStatus,
  EqPresetName,
  FootballMatch,
  IptvChannel,
  IptvSourceKey,
  LanguageCode,
  MediaTrack,
  NewsArticle,
  RadioStation,
  RecentMediaItem,
  RepeatMode,
  SmartDevice,
  VideoFit,
  WeatherData,
  WeatherLocation,
  WeatherMode,
} from './types';
import {
  AUDIO_EXT_RE,
  VIDEO_EXT_RE,
  createInitialDemoTracks,
  formatBytes,
  formatTime,
  parseLrc,
} from './utils/media';
import { playUiSfx, setUiSfxEnabled } from './utils/sfx';
import { focusFirstTvElement, moveSpatialFocus } from './utils/tvDpadNav';
import { BootSplashScreen } from './components/BootSplashScreen';
import { ScreensaverOverlay } from './components/ScreensaverOverlay';
import { VideoScreen } from './components/VideoScreen';
import { TvLauncherHome, type LauncherTarget, type PinnedTvApp } from './components/TvLauncherHome';
import { TvAppsDrawerView, TvDefaultLauncherModal } from './components/TvAppsDrawerView';
import { TvSpotlightSearch } from './components/TvSpotlightSearch';
import { TvIptvView } from './components/TvIptvView';
import { TvRadioView } from './components/TvRadioView';
import { TvMusicView } from './components/TvMusicView';
import { TvSportsView } from './components/TvSportsView';
import { TvNewsView } from './components/TvNewsView';
import { TvWeatherView } from './components/TvWeatherView';
import { TvStorageView } from './components/TvStorageView';
import { TvSmartHomeView } from './components/TvSmartHomeView';
import { TvSettingsView } from './components/TvSettingsView';
import { FlixWhosWatchingModal } from './components/FlixWidgets';
import {
  DEFAULT_FLIX_CONFIG,
  FLIX_LOOK_SPECS,
  mergeFlixConfig,
  type FlixLauncherConfig,
  type FlixLookTheme,
} from './flixSettings';
import {
  VIZ_LABELS,
  VinylArt,
  rgbToRgba,
  themeHairline,
  tvCardStyle,
  tvPanelStyle,
} from './components/TvMediaVisuals';
import wpGtvHeroImg from './assets/images/gtv_hero_cinema_1795881331331.jpg';
import wpHorizonImg from './assets/images/tv_launcher_wallpaper_horizon_1795838852366.jpg';
import wpCinemaImg from './assets/images/tv_launcher_wallpaper_cinema_1795838852849.jpg';
import wpObsidianImg from './assets/images/tv_hero_cinema_backdrop_1795837093300.jpg';

type TvSection =
  | 'home'
  | 'iptv'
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

interface ActiveVideoState {
  title: string;
  subtitle?: string;
  src: string;
  fallbackUrls?: string[];
  isLive: boolean;
  channel?: IptvChannel | null;
  queue?: IptvChannel[];
}

function hashPinCode(pin: string): string {
  let h = 2166136261;
  const salted = `kp_tv_pin::${pin}`;
  for (let i = 0; i < salted.length; i += 1) {
    h ^= salted.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

const WALLPAPERS = [
  { id: 'gtv-cinema', label: 'Google TV Horizonte', url: wpGtvHeroImg },
  { id: 'horizon', label: 'Horizonte Alpino', url: wpHorizonImg },
  { id: 'cinema', label: 'Sala Cinema', url: wpCinemaImg },
  { id: 'obsidian', label: 'Obsidiana', url: wpObsidianImg },
] as const;

const DEFAULT_PINNED_APPS: PinnedTvApp[] = [
  { id: 'youtube', name: 'YouTube', category: 'Vídeo', packageName: 'com.google.android.youtube.tv', accentHex: '#d92626', pinned: true },
  { id: 'netflix', name: 'Netflix', category: 'Streaming', packageName: 'com.netflix.ninja', accentHex: '#b91c1c', pinned: true },
  { id: 'prime', name: 'Prime Video', category: 'Streaming', packageName: 'com.amazon.amazonvideo.livingroom', accentHex: '#0284c7', pinned: true },
  { id: 'disney', name: 'Disney+', category: 'Streaming', packageName: 'com.disney.disneyplus', accentHex: '#1d4ed8', pinned: true },
  { id: 'globoplay', name: 'Globoplay', category: 'TV & Séries', packageName: 'com.globo.globotv', accentHex: '#ea580c', pinned: true },
  { id: 'spotify', name: 'Spotify TV', category: 'Música', packageName: 'com.spotify.tv.android', accentHex: '#15803d', pinned: true },
  { id: 'kodi', name: 'Kodi', category: 'Mídia', packageName: 'org.xbmc.kodi', accentHex: '#0369a1', pinned: false },
  { id: 'playstore', name: 'Play Store', category: 'Loja Android', packageName: 'com.android.vending', accentHex: '#0f766e', pinned: false },
];

const LS_PREFIX = 'kplayer_tv_v3_';

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(LS_PREFIX + key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStored<T>(key: string, value: T): void {
  try {
    localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
  } catch {
    // ignore storage quota
  }
}

function detectHomeIntentFromEnvironment(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    if (
      params.get('home') === '1' ||
      params.get('launcher') === '1' ||
      params.get('mode') === 'launcher'
    ) {
      return true;
    }
    if (
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.matchMedia?.('(display-mode: fullscreen)').matches
    ) {
      return true;
    }
  } catch {
    // ignore restricted environment
  }
  return false;
}

const EQ_GAINS: Record<EqPresetName, [number, number, number]> = {
  Desativada: [0, 0, 0],
  Flat: [0, 0, 0],
  'Bass Boost': [6, 1, -1],
  Rock: [4, -1, 4],
  Pop: [-1, 3, 2],
  Jazz: [2, 1, 3],
  Classical: [1, -1, 4],
  Electronic: [5, 0, 5],
};

// Minimalist 5-item Top Bar Navigation (clean single-line typography)
const TOP_TABS: Array<{ id: TvSection; label: string; group?: TvSection[] }> = [
  { id: 'home', label: 'Início' },
  { id: 'iptv', label: 'Ao Vivo' },
  { id: 'music', label: 'Mídia', group: ['music', 'radio', 'videos', 'sports', 'news', 'weather'] },
  { id: 'smarthome', label: 'Casa Smart' },
  { id: 'apps', label: 'Apps', group: ['apps', 'storage'] },
];

export function App() {
  // Persisted TV Launcher preferences
  const [themeIdx, setThemeIdx] = useState<number>(() => {
    const saved = readStored<number>('themeIdx', 0);
    return saved >= 0 && saved < KP_THEMES.length ? saved : 0;
  });
  const [wallpaperIdx, setWallpaperIdx] = useState<number>(() => {
    const saved = readStored<number>('wallpaperIdx', 0);
    return saved >= 0 && saved < WALLPAPERS.length ? saved : 0;
  });
  const [lang, setLang] = useState<LanguageCode>(() => readStored<LanguageCode>('lang', 0));
  const [uiSfx, setUiSfx] = useState<boolean>(() => readStored<boolean>('uiSfx', true));
  const [eqPreset, setEqPreset] = useState<EqPresetName>(() =>
    readStored<EqPresetName>('eqPreset', 'Desativada')
  );
  const [sleepMinutes, setSleepMinutes] = useState<number>(0);
  const [screensaverSec, setScreensaverSec] = useState<number>(() =>
    readStored<number>('screensaverSec', 180)
  );
  const [screensaverViz, setScreensaverViz] = useState<number>(() =>
    readStored<number>('screensaverViz', 0)
  );
  const [screensaverClock, setScreensaverClock] = useState<boolean>(() =>
    readStored<boolean>('screensaverClock', true)
  );
  const [adultUnlocked, setAdultUnlocked] = useState<boolean>(() =>
    readStored<boolean>('adultUnlocked', false)
  );
  const [noticeAccepted, setNoticeAccepted] = useState<boolean>(() =>
    readStored<boolean>('noticeAccepted', false)
  );
  const [pinnedApps, setPinnedApps] = useState<PinnedTvApp[]>(() =>
    readStored<PinnedTvApp[]>('pinnedApps', DEFAULT_PINNED_APPS)
  );
  const [recentHistory, setRecentHistory] = useState<RecentMediaItem[]>(() =>
    readStored<RecentMediaItem[]>('recentHistory', [])
  );
  const [parentalPinHash, setParentalPinHash] = useState<string>(() =>
    readStored<string>('parentalPinHash', '')
  );
  const [privateListUnlocked, setPrivateListUnlocked] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  // Default Launcher (Home/Launcher Intent) detection & immersive status bar hiding
  const [homeIntentDetected] = useState<boolean>(() => detectHomeIntentFromEnvironment());
  const [launcherModeActive, setLauncherModeActive] = useState<boolean>(() => {
    const stored = readStored<boolean | null>('defaultLauncherMode', null);
    if (stored !== null) return stored;
    return detectHomeIntentFromEnvironment();
  });
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );

  // Navigation & overlays
  const [showBoot, setShowBoot] = useState(true);
  const [section, setSection] = useState<TvSection>('home');
  const [iptvInitialSource, setIptvInitialSource] = useState<IptvSourceKey>('canais');
  const [iptvCategoryHint, setIptvCategoryHint] = useState<string>('');
  const [favoriteTeam, setFavoriteTeam] = useState<string>(() =>
    readStored<string>('favoriteTeam', 'Flamengo')
  );
  const [selectedSportsMatch, setSelectedSportsMatch] = useState<FootballMatch | null>(null);
  const [pendingNoticeTarget, setPendingNoticeTarget] = useState<TvSection | null>(null);
  const [flixConfig, setFlixConfig] = useState<FlixLauncherConfig>(() =>
    mergeFlixConfig(readStored<unknown>('flixConfig', DEFAULT_FLIX_CONFIG))
  );
  const [profilesOpen, setProfilesOpen] = useState(false);
  const [screensaverActive, setScreensaverActive] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [defaultSetupOpen, setDefaultSetupOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<'flix-home' | 'updates'>('flix-home');
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Casa Smart (Tuya / Smart Life) shared state for Home ON/OFF toggle buttons
  const [smartDevices, setSmartDevices] = useState<SmartDevice[]>([]);
  const [smartBusyId, setSmartBusyId] = useState<string>('');
  const [smartRefreshing, setSmartRefreshing] = useState<boolean>(false);
  const [homeSmartPins, setHomeSmartPins] = useState<string[]>(() =>
    readStored<string[]>('homeSmartPins', [])
  );
  const [homeSmartCustomized, setHomeSmartCustomized] = useState<boolean>(() =>
    readStored<boolean>('homeSmartCustomized', false)
  );

  // Automatic Background Update Checker (every new version)
  const [autoUpdateEnabled, setAutoUpdateEnabled] = useState<boolean>(() =>
    readStored<boolean>('autoUpdateEnabled', true)
  );
  const [updateStatus, setUpdateStatus] = useState<AppUpdateStatus | null>(null);
  const autoAppliedVersionRef = useRef<string>('');

  useEffect(() => {
    writeStored('flixConfig', flixConfig);
    setScreensaverSec(flixConfig.idleSeconds);
  }, [flixConfig]);

  const updateFlixConfig = useCallback((patch: Partial<FlixLauncherConfig>) => {
    setFlixConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSelectLookTheme = useCallback((look: FlixLookTheme) => {
    const spec = FLIX_LOOK_SPECS[look];
    setFlixConfig((prev) => ({ ...prev, lookTheme: look }));
    setThemeIdx(spec.themeIndex);
  }, []);

  const handleBootFinish = useCallback(() => setShowBoot(false), []);

  // Media libraries
  const [tracks, setTracks] = useState<MediaTrack[]>(() => createInitialDemoTracks());
  const [videos, setVideos] = useState<MediaTrack[]>([]);
  const [favoriteTrackIds, setFavoriteTrackIds] = useState<Set<string>>(
    () => new Set(readStored<string[]>('favTracks', []))
  );
  const [favoriteRadios, setFavoriteRadios] = useState<RadioStation[]>(() =>
    readStored<RadioStation[]>('favRadios', [])
  );

  // Live Launcher shelves preloaded data
  const [matches, setMatches] = useState<FootballMatch[]>([]);
  const [headlines, setHeadlines] = useState<NewsArticle[]>([]);
  const [quickChannels, setQuickChannels] = useState<IptvChannel[]>([]);
  const [quickRadios, setQuickRadios] = useState<RadioStation[]>([]);

  // Active Audio / Radio playback
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeTrack, setActiveTrack] = useState<MediaTrack | null>(null);
  const [activeRadio, setActiveRadio] = useState<RadioStation | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioCurMs, setAudioCurMs] = useState(0);
  const [audioDurMs, setAudioDurMs] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>(0);

  // Web Audio EQ + Analyser
  const audioCtxRef = useRef<AudioContext | null>(null);
  const eqNodesRef = useRef<{
    low: BiquadFilterNode;
    mid: BiquadFilterNode;
    high: BiquadFilterNode;
  } | null>(null);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);

  // Fullscreen TV Video Player
  const [activeVideo, setActiveVideo] = useState<ActiveVideoState | null>(null);
  const [videoPaused, setVideoPaused] = useState(false);
  const [videoFit, setVideoFit] = useState<VideoFit>(0);
  const [videoRate, setVideoRate] = useState(1);

  // Weather live data
  const [weatherMode, setWeatherMode] = useState<WeatherMode>(() =>
    readStored<WeatherMode>('weatherMode', 'ip')
  );
  const [savedWeatherLoc, setSavedWeatherLoc] = useState<WeatherLocation | null>(() =>
    readStored<WeatherLocation | null>('weatherLoc', null)
  );
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [bootPreload, setBootPreload] = useState({ weather: false, football: false, ready: false });

  // Hidden local media importers
  const audioImportRef = useRef<HTMLInputElement | null>(null);
  const videoImportRef = useRef<HTMLInputElement | null>(null);

  const theme = KP_THEMES[themeIdx] ?? KP_THEMES[0];
  const wallpaper = WALLPAPERS[wallpaperIdx] ?? WALLPAPERS[0];

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Sync preferences
  useEffect(() => {
    setUiSfxEnabled(uiSfx);
    writeStored('uiSfx', uiSfx);
  }, [uiSfx]);
  useEffect(() => writeStored('themeIdx', themeIdx), [themeIdx]);
  useEffect(() => writeStored('wallpaperIdx', wallpaperIdx), [wallpaperIdx]);
  useEffect(() => writeStored('lang', lang), [lang]);
  useEffect(() => writeStored('eqPreset', eqPreset), [eqPreset]);
  useEffect(() => writeStored('screensaverSec', screensaverSec), [screensaverSec]);
  useEffect(() => writeStored('screensaverViz', screensaverViz), [screensaverViz]);
  useEffect(() => writeStored('screensaverClock', screensaverClock), [screensaverClock]);
  useEffect(() => writeStored('adultUnlocked', adultUnlocked), [adultUnlocked]);
  useEffect(() => writeStored('homeSmartPins', homeSmartPins), [homeSmartPins]);
  useEffect(() => writeStored('homeSmartCustomized', homeSmartCustomized), [homeSmartCustomized]);
  useEffect(() => writeStored('autoUpdateEnabled', autoUpdateEnabled), [autoUpdateEnabled]);

  const fetchHomeSmartDevices = useCallback(async (runScan = false) => {
    setSmartRefreshing(true);
    try {
      const resp = await fetch(runScan ? '/api/tuya/scan' : '/api/tuya/devices', {
        method: runScan ? 'POST' : 'GET',
      });
      if (!resp.ok) return;
      const data = (await resp.json()) as { devices?: SmartDevice[] };
      if (Array.isArray(data.devices)) {
        setSmartDevices(data.devices);
      }
    } catch {
      // Smart Home optional until configured
    } finally {
      setSmartRefreshing(false);
    }
  }, []);

  const handleToggleHomeSmartPin = useCallback(
    (deviceId: string) => {
      setHomeSmartPins((prev) => {
        const baseline = homeSmartCustomized
          ? prev
          : smartDevices.slice(0, 4).map((d) => d.id);
        const exists = baseline.includes(deviceId);
        const next = exists
          ? baseline.filter((id) => id !== deviceId)
          : [...baseline, deviceId];
        notify(
          exists
            ? 'Botão removido da tela inicial.'
            : 'Botão Liga/Desliga fixado na tela inicial.'
        );
        return next;
      });
      setHomeSmartCustomized(true);
    },
    [homeSmartCustomized, smartDevices, notify]
  );

  const handleToggleHomeSmartDevice = useCallback(
    async (dev: SmartDevice) => {
      if (smartBusyId === dev.id || !dev.online) return;
      const nextOn = !dev.isOn;
      setSmartBusyId(dev.id);
      try {
        const resp = await fetch(`/api/tuya/devices/${encodeURIComponent(dev.id)}/commands`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            commands: [{ code: dev.powerDpCode, value: nextOn }],
            ip: dev.ip,
          }),
        });
        const data = (await resp.json()) as { success?: boolean; error?: string };
        if (!resp.ok || !data.success) {
          notify(data.error || `Falha ao acionar ${dev.name}.`);
          return;
        }
        setSmartDevices((prev) =>
          prev.map((item) => (item.id === dev.id ? { ...item, isOn: nextOn } : item))
        );
        playUiSfx('confirm');
        notify(`${dev.name}: ${nextOn ? 'Ligado' : 'Desligado'}.`);
      } catch {
        notify(`Sem resposta ao controlar ${dev.name}.`);
      } finally {
        setSmartBusyId('');
      }
    },
    [smartBusyId, notify]
  );

  const handleBulkHomeSmartOff = useCallback(async () => {
    try {
      const resp = await fetch('/api/tuya/devices/bulk-power', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ on: false }),
      });
      if (!resp.ok) return;
      setSmartDevices((prev) => prev.map((d) => (d.online ? { ...d, isOn: false } : d)));
      playUiSfx('confirm');
      notify('Todos os dispositivos smart foram desligados.');
    } catch {
      notify('Falha ao desligar dispositivos smart.');
    }
  }, [notify]);

  useEffect(() => {
    void fetchHomeSmartDevices(false);
  }, [fetchHomeSmartDevices]);

  // Automatic Update Check on startup & every 15 minutes
  useEffect(() => {
    let cancelled = false;
    const runCheck = async () => {
      try {
        const res = await fetch('/api/update/check');
        if (!res.ok) return;
        const data = (await res.json()) as AppUpdateStatus;
        if (cancelled) return;
        setUpdateStatus(data);
        if (
          data.updateAvailable &&
          autoUpdateEnabled &&
          autoAppliedVersionRef.current !== data.latestVersion
        ) {
          autoAppliedVersionRef.current = data.latestVersion;
          try {
            await fetch('/api/update/apply', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ force: false }),
            });
          } catch {
            // keep notification even if apply fails transiently
          }
          if (!cancelled) {
            notify(`Nova versão v${data.latestVersion} detectada e sincronizada automaticamente!`);
          }
        }
      } catch {
        // silent background check
      }
    };
    void runCheck();
    const timer = window.setInterval(() => void runCheck(), 15 * 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [autoUpdateEnabled, notify]);
  useEffect(() => writeStored('pinnedApps', pinnedApps), [pinnedApps]);
  useEffect(() => writeStored('recentHistory', recentHistory), [recentHistory]);
  useEffect(() => writeStored('parentalPinHash', parentalPinHash), [parentalPinHash]);
  useEffect(() => writeStored('favTracks', Array.from(favoriteTrackIds)), [favoriteTrackIds]);
  useEffect(() => writeStored('favRadios', favoriteRadios), [favoriteRadios]);
  useEffect(() => writeStored('defaultLauncherMode', launcherModeActive), [launcherModeActive]);
  useEffect(() => writeStored('favoriteTeam', favoriteTeam), [favoriteTeam]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const pushRecentItem = useCallback((entry: Omit<RecentMediaItem, 'playedAt'>) => {
    if (!entry.streamUrl || entry.streamUrl.startsWith('blob:')) return;
    setRecentHistory((prev) => {
      const filtered = prev.filter(
        (item) => !(item.kind === entry.kind && item.streamUrl === entry.streamUrl)
      );
      return [{ ...entry, playedAt: Date.now() }, ...filtered].slice(0, 8);
    });
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen?.().catch(() => {});
      } else {
        void document.documentElement.requestFullscreen?.().catch(() => {});
      }
    } catch {
      // ignore if restricted by iframe
    }
  }, []);

  const handleToggleLauncherMode = useCallback(
    (enabled: boolean) => {
      setLauncherModeActive(enabled);
      playUiSfx('confirm');
      if (enabled) {
        try {
          if (!document.fullscreenElement) {
            void document.documentElement.requestFullscreen?.().catch(() => {});
          }
        } catch {
          // ignore fullscreen restriction
        }
        notify('Modo Lançador Padrão ativado: barra de status do sistema removida.');
      } else {
        try {
          if (document.fullscreenElement) {
            void document.exitFullscreen?.().catch(() => {});
          }
        } catch {
          // ignore
        }
        notify('Modo aplicativo restaurado: barra de status do sistema visível.');
      }
    },
    [notify]
  );

  // Sleep Timer
  useEffect(() => {
    if (sleepMinutes <= 0) return;
    const id = window.setTimeout(() => {
      if (audioRef.current) audioRef.current.pause();
      setIsAudioPlaying(false);
      setVideoPaused(true);
      setSleepMinutes(0);
      notify('Timer de sono concluído: reprodução pausada.');
    }, sleepMinutes * 60_000);
    return () => window.clearTimeout(id);
  }, [sleepMinutes, notify]);

  // Idle Screensaver timer
  const lastActivityRef = useRef(Date.now());
  useEffect(() => {
    const bump = () => {
      lastActivityRef.current = Date.now();
    };
    window.addEventListener('pointerdown', bump);
    window.addEventListener('keydown', bump);
    window.addEventListener('mousemove', bump);
    const id = window.setInterval(() => {
      if (
        screensaverSec > 0 &&
        !screensaverActive &&
        !activeVideo &&
        !showBoot &&
        Date.now() - lastActivityRef.current >= screensaverSec * 1000
      ) {
        setScreensaverActive(true);
      }
    }, 3000);
    return () => {
      window.removeEventListener('pointerdown', bump);
      window.removeEventListener('keydown', bump);
      window.removeEventListener('mousemove', bump);
      window.clearInterval(id);
    };
  }, [screensaverSec, screensaverActive, activeVideo, showBoot]);

  // Weather fetcher
  const loadWeatherForLocation = useCallback(async (loc: WeatherLocation, force = false) => {
    setWeatherLoading(true);
    try {
      const params = new URLSearchParams({
        lat: String(loc.latitude),
        lon: String(loc.longitude),
        name: loc.name,
        region: loc.region || '',
        country: loc.country || '',
      });
      if (force) params.set('refresh', '1');
      const res = await fetch(`/api/weather?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as WeatherData;
        if (data?.current) setWeatherData(data);
      }
    } catch {
      // silent fallback
    } finally {
      setWeatherLoading(false);
      setBootPreload((p) => ({ ...p, weather: true, ready: true }));
    }
  }, []);

  const loadWeatherByIp = useCallback(
    async (force = false) => {
      setWeatherLoading(true);
      try {
        const res = await fetch('/api/location');
        const locData = (await res.json()) as {
          city?: string;
          region?: string;
          country?: string;
          latitude?: number;
          longitude?: number;
        };
        const loc: WeatherLocation = {
          name: locData.city || 'São Paulo',
          region: locData.region || 'São Paulo',
          country: locData.country || 'Brasil',
          latitude: typeof locData.latitude === 'number' ? locData.latitude : -23.5505,
          longitude: typeof locData.longitude === 'number' ? locData.longitude : -46.6333,
        };
        await loadWeatherForLocation(loc, force);
      } catch {
        await loadWeatherForLocation(
          { name: 'São Paulo', region: 'São Paulo', country: 'Brasil', latitude: -23.5505, longitude: -46.6333 },
          force
        );
      }
    },
    [loadWeatherForLocation]
  );

  // Preload live Launcher Home shelves (Weather, Football, News, Quick IPTV & Radios)
  useEffect(() => {
    if (weatherMode === 'manual' && savedWeatherLoc) {
      void loadWeatherForLocation(savedWeatherLoc, false);
    } else {
      void loadWeatherByIp(false);
    }

    fetch('/api/football')
      .then((r) => r.json())
      .then((data: { matches?: FootballMatch[] }) => {
        if (Array.isArray(data.matches)) setMatches(data.matches);
      })
      .catch(() => {})
      .finally(() => setBootPreload((p) => ({ ...p, football: true, ready: true })));

    fetch('/api/news?category=all')
      .then((r) => r.json())
      .then((data: { articles?: NewsArticle[] }) => {
        if (Array.isArray(data.articles)) setHeadlines(data.articles);
      })
      .catch(() => {});

    fetch('/api/radio?category=Brasil')
      .then((r) => r.json())
      .then((data: { stations?: RadioStation[] }) => {
        if (Array.isArray(data.stations)) setQuickRadios(data.stations.slice(0, 12));
      })
      .catch(() => {});

    fetch('/api/iptv/items?source=canais&category=all&limit=12')
      .then((r) => r.json())
      .then((data: { items?: IptvChannel[] }) => {
        if (Array.isArray(data.items)) setQuickChannels(data.items.slice(0, 12));
      })
      .catch(() => {});
  }, [weatherMode, savedWeatherLoc, loadWeatherForLocation, loadWeatherByIp]);

  // Apply EQ Gains
  useEffect(() => {
    const eq = eqNodesRef.current;
    if (!eq) return;
    const [low, mid, high] = EQ_GAINS[eqPreset] ?? [0, 0, 0];
    eq.low.gain.value = low;
    eq.mid.gain.value = mid;
    eq.high.gain.value = high;
  }, [eqPreset]);

  const ensureWebAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || audioCtxRef.current) return;
    try {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      const ctx = new Ctor();
      const src = ctx.createMediaElementSource(audio);
      const low = ctx.createBiquadFilter();
      low.type = 'lowshelf';
      low.frequency.value = 180;
      const mid = ctx.createBiquadFilter();
      mid.type = 'peaking';
      mid.frequency.value = 1000;
      mid.Q.value = 1;
      const high = ctx.createBiquadFilter();
      high.type = 'highshelf';
      high.frequency.value = 4200;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;

      const [gLow, gMid, gHigh] = EQ_GAINS[eqPreset] ?? [0, 0, 0];
      low.gain.value = gLow;
      mid.gain.value = gMid;
      high.gain.value = gHigh;

      src.connect(low);
      low.connect(mid);
      mid.connect(high);
      high.connect(analyser);
      analyser.connect(ctx.destination);

      audioCtxRef.current = ctx;
      eqNodesRef.current = { low, mid, high };
      setAnalyserNode(analyser);
    } catch {
      // fallback to native audio
    }
  }, [eqPreset]);

  // Audio playback controls
  const playTrack = useCallback(
    (track: MediaTrack) => {
      const audio = audioRef.current;
      if (!audio || !track.url) return;
      ensureWebAudio();
      if (audioCtxRef.current?.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      setActiveRadio(null);
      setActiveTrack(track);
      setAudioCurMs(0);
      setAudioDurMs(track.durationMs || 0);
      audio.src = track.url;
      audio
        .play()
        .then(() => setIsAudioPlaying(true))
        .catch(() => setIsAudioPlaying(false));
      pushRecentItem({
        id: track.id,
        kind: 'music',
        title: track.title,
        subtitle: track.artist || track.format,
        streamUrl: track.url,
        artworkUrl: track.coverUrl,
      });
      playUiSfx('confirm');
    },
    [ensureWebAudio, pushRecentItem]
  );

  const playRadioStation = useCallback(
    (station: RadioStation) => {
      const audio = audioRef.current;
      if (!audio) return;
      if (activeRadio?.uuid === station.uuid && isAudioPlaying) {
        audio.pause();
        setIsAudioPlaying(false);
        return;
      }
      if (audioCtxRef.current?.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      setActiveTrack(null);
      setActiveRadio(station);
      setAudioCurMs(0);
      setAudioDurMs(0);
      const streamUrl =
        station.url.startsWith('http://') || station.url.startsWith('https://')
          ? `/api/stream?url=${encodeURIComponent(station.url)}`
          : station.url;
      audio.src = streamUrl;
      audio
        .play()
        .then(() => {
          setIsAudioPlaying(true);
          notify(`Sintonizado: ${station.name}`);
          pushRecentItem({
            id: station.uuid || station.name,
            kind: 'radio',
            title: station.name,
            subtitle: station.country || 'Rádio ao vivo',
            streamUrl: station.url,
            artworkUrl: station.favicon || undefined,
            isLive: true,
          });
        })
        .catch(() => {
          setIsAudioPlaying(false);
          notify('Não foi possível conectar a esta rádio agora.');
        });
      playUiSfx('confirm');
    },
    [activeRadio, isAudioPlaying, notify, pushRecentItem]
  );

  const toggleAudioPlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!activeTrack && !activeRadio && tracks.length > 0) {
      playTrack(tracks[0]);
      return;
    }
    if (isAudioPlaying) {
      audio.pause();
      setIsAudioPlaying(false);
    } else {
      if (audioCtxRef.current?.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      audio
        .play()
        .then(() => setIsAudioPlaying(true))
        .catch(() => {});
    }
  }, [activeTrack, activeRadio, tracks, isAudioPlaying, playTrack]);

  const stepTrack = useCallback(
    (delta: number) => {
      if (tracks.length === 0) return;
      if (shuffle && tracks.length > 1) {
        const rand = tracks[Math.floor(Math.random() * tracks.length)];
        playTrack(rand);
        return;
      }
      const curIdx = activeTrack ? tracks.findIndex((t) => t.id === activeTrack.id) : -1;
      const nextIdx = (curIdx + delta + tracks.length) % tracks.length;
      playTrack(tracks[nextIdx]);
    },
    [tracks, shuffle, activeTrack, playTrack]
  );

  const seekAudioMs = useCallback((ms: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Math.max(0, ms / 1000);
    setAudioCurMs(ms);
  }, []);

  const handleAudioEnded = useCallback(() => {
    if (activeRadio) return;
    if (repeatMode === 1 && activeTrack) {
      playTrack(activeTrack);
    } else if (repeatMode === 2 || tracks.length > 1) {
      stepTrack(1);
    } else {
      setIsAudioPlaying(false);
    }
  }, [activeRadio, repeatMode, activeTrack, tracks.length, playTrack, stepTrack]);

  const launchVideo = useCallback(
    (videoState: ActiveVideoState) => {
      if (audioRef.current) {
        audioRef.current.pause();
        setIsAudioPlaying(false);
      }
      setVideoPaused(false);
      setActiveVideo(videoState);
      if (!videoState.channel) {
        pushRecentItem({
          id: videoState.src,
          kind: 'video',
          title: videoState.title,
          subtitle: videoState.subtitle || 'Vídeo',
          streamUrl: videoState.src,
          isLive: videoState.isLive,
          fallbackUrls: videoState.fallbackUrls,
        });
      }
      playUiSfx('confirm');
    },
    [pushRecentItem]
  );

  const handlePlayIptvChannel = useCallback(
    (ch: IptvChannel, sourceLabel = 'Canais ao Vivo', queue?: IptvChannel[]) => {
      const isLive = ch.mediaType ? ch.mediaType === 'live' : sourceLabel === 'Canais ao Vivo' || sourceLabel === 'TV ao Vivo';
      const resolvedQueue = queue && queue.length > 0 ? queue : quickChannels;
      launchVideo({
        title: ch.name,
        subtitle: ch.group || sourceLabel,
        src: ch.url,
        fallbackUrls: ch.fallbackUrls,
        isLive,
        channel: ch,
        queue: resolvedQueue,
      });
      pushRecentItem({
        id: ch.id || ch.name,
        kind: 'iptv',
        title: ch.name,
        subtitle: ch.group || sourceLabel,
        streamUrl: ch.url,
        artworkUrl: ch.logo || undefined,
        isLive,
        fallbackUrls: ch.fallbackUrls,
      });
    },
    [launchVideo, quickChannels, pushRecentItem]
  );

  const handleResumeRecent = useCallback(
    (item: RecentMediaItem) => {
      if (item.kind === 'iptv') {
        handlePlayIptvChannel(
          {
            id: item.id,
            name: item.title,
            url: item.streamUrl,
            logo: item.artworkUrl || '',
            group: item.subtitle,
            mediaType: item.isLive === false ? 'movie' : 'live',
            fallbackUrls: item.fallbackUrls,
          },
          item.subtitle || 'TV ao Vivo'
        );
      } else if (item.kind === 'radio') {
        playRadioStation({
          uuid: item.id,
          name: item.title,
          url: item.streamUrl,
          tags: '',
          country: item.subtitle || 'Brasil',
          codec: 'MP3',
          favicon: item.artworkUrl || '',
          bitrate: 0,
        });
      } else if (item.kind === 'music') {
        const match = tracks.find((t) => t.id === item.id || t.url === item.streamUrl);
        if (match) {
          playTrack(match);
        } else {
          playTrack({
            id: item.id,
            name: item.title,
            title: item.title,
            artist: item.subtitle || 'Biblioteca',
            album: 'Recentes',
            kind: 'audio',
            format: 'AUDIO',
            sizeBytes: 0,
            durationMs: 0,
            url: item.streamUrl,
            folder: '/Music',
            coverUrl: item.artworkUrl,
          });
        }
      } else {
        launchVideo({
          title: item.title,
          subtitle: item.subtitle,
          src: item.streamUrl,
          fallbackUrls: item.fallbackUrls,
          isLive: Boolean(item.isLive),
        });
      }
    },
    [handlePlayIptvChannel, playRadioStation, tracks, playTrack, launchVideo]
  );

  // Navigate to section (with Transparency Notice gate for IPTV/Radio)
  const navigateToSection = useCallback(
    (target: TvSection) => {
      if ((target === 'iptv' || target === 'radio') && !noticeAccepted) {
        setPendingNoticeTarget(target);
        return;
      }
      setSection(target);
      playUiSfx('move');
    },
    [noticeAccepted]
  );

  const handleLauncherNavigate = useCallback(
    (target: LauncherTarget) => {
      setIptvCategoryHint('');
      if (target === 'iptv-live') {
        setIptvInitialSource('canais');
        navigateToSection('iptv');
      } else if (target === 'iptv-movies' || target === 'movies') {
        setIptvInitialSource('filmes');
        navigateToSection('iptv');
      } else if (target === 'iptv-series' || target === 'series') {
        setIptvInitialSource('series');
        navigateToSection('iptv');
      } else {
        navigateToSection(target);
      }
    },
    [navigateToSection]
  );

  const handleOpenMatchStats = useCallback(
    (match: FootballMatch) => {
      setSelectedSportsMatch(match);
      navigateToSection('sports');
    },
    [navigateToSection]
  );

  const handleWatchLiveSports = useCallback(() => {
    setIptvInitialSource('canais');
    setIptvCategoryHint('esportes');
    navigateToSection('iptv');
  }, [navigateToSection]);

  const handleLaunchTvApp = useCallback(
    (app: PinnedTvApp) => {
      playUiSfx('confirm');
      notify(`No Android TV Box, "${app.name}" (${app.packageName}) abre diretamente via Launcher.`);
    },
    [notify]
  );

  const handleExportBackup = useCallback(() => {
    const payload = {
      app: 'KPlayer TV',
      version: '0.0.2',
      exportedAt: new Date().toISOString(),
      themeIdx,
      favoriteTeam,
      pinnedApps,
      flixConfig,
      homeSmartPins,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kplayer-tv-backup-v0.0.2.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Backup das configurações exportado (.json).');
  }, [themeIdx, favoriteTeam, pinnedApps, flixConfig, homeSmartPins, notify]);

  const handleImportBackup = useCallback(
    (rawJson: string) => {
      try {
        const parsed = JSON.parse(rawJson) as {
          themeIdx?: number;
          favoriteTeam?: string;
          pinnedApps?: PinnedTvApp[];
          flixConfig?: Partial<FlixLauncherConfig>;
          homeSmartPins?: string[];
        };
        if (typeof parsed.themeIdx === 'number') setThemeIdx(parsed.themeIdx);
        if (typeof parsed.favoriteTeam === 'string' && parsed.favoriteTeam.trim()) {
          setFavoriteTeam(parsed.favoriteTeam.trim());
        }
        if (Array.isArray(parsed.pinnedApps) && parsed.pinnedApps.length > 0) {
          setPinnedApps(parsed.pinnedApps);
        }
        if (parsed.flixConfig) {
          setFlixConfig(mergeFlixConfig(parsed.flixConfig));
        }
        if (Array.isArray(parsed.homeSmartPins)) {
          setHomeSmartPins(parsed.homeSmartPins.filter((x): x is string => typeof x === 'string'));
          setHomeSmartCustomized(true);
        }
        notify('Backup restaurado com sucesso!');
      } catch {
        notify('Arquivo de backup inválido. Selecione um JSON gerado pelo KPlayer TV.');
      }
    },
    [notify]
  );

  const handleResetFlixDefaults = useCallback(() => {
    setFlixConfig(DEFAULT_FLIX_CONFIG);
    setThemeIdx(FLIX_LOOK_SPECS[DEFAULT_FLIX_CONFIG.lookTheme].themeIndex);
    notify('Configurações restauradas para o padrão v0.0.2.');
  }, [notify]);

  const handleAddProfile = useCallback(
    (name: string) => {
      const colors = ['#E50914', '#5AA9FF', '#8B5CF6', '#10B981', '#F59E0B', '#EC4899'];
      const color = colors[flixConfig.profiles.length % colors.length];
      const initials = name
        .split(/\s+/)
        .map((w) => w[0] || '')
        .join('')
        .slice(0, 2)
        .toUpperCase();
      const id = `profile-${Date.now()}`;
      setFlixConfig((prev) => ({
        ...prev,
        activeProfileId: id,
        profiles: [...prev.profiles, { id, name, initials: initials || 'TV', color }],
      }));
      notify(`Perfil "${name}" criado e ativado.`);
    },
    [flixConfig.profiles.length, notify]
  );

  // Local media file handlers
  const handleAudioFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const lrcMap = new Map<string, string>();
    for (const f of files) {
      if (f.name.toLowerCase().endsWith('.lrc')) {
        const base = f.name.replace(/\.lrc$/i, '').toLowerCase();
        lrcMap.set(base, await f.text());
      }
    }

    const added: MediaTrack[] = [];
    for (const f of files) {
      if (!AUDIO_EXT_RE.test(f.name)) continue;
      const base = f.name.replace(/\.[^.]+$/, '');
      const lrcRaw = lrcMap.get(base.toLowerCase());
      added.push({
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: f.name,
        title: base,
        artist: 'Biblioteca Local / USB',
        album: 'Android TV Box',
        kind: 'audio',
        format: f.name.split('.').pop()?.toUpperCase() || 'AUDIO',
        sizeBytes: f.size,
        durationMs: 0,
        url: URL.createObjectURL(f),
        folder: '/Music',
        lyrics: lrcRaw ? parseLrc(lrcRaw) : undefined,
      });
    }

    if (added.length > 0) {
      setTracks((prev) => [...added, ...prev]);
      notify(`${added.length} música(s) adicionada(s) à biblioteca.`);
      playTrack(added[0]);
    } else if (lrcMap.size > 0 && activeTrack) {
      const firstLrc = Array.from(lrcMap.values())[0];
      const parsed = parseLrc(firstLrc);
      setTracks((prev) => prev.map((t) => (t.id === activeTrack.id ? { ...t, lyrics: parsed } : t)));
      setActiveTrack((t) => (t ? { ...t, lyrics: parsed } : t));
      notify('Letra sincronizada (.LRC) aplicada à faixa atual.');
    }
  };

  const handleVideoFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    const added: MediaTrack[] = [];
    for (const f of files) {
      if (!VIDEO_EXT_RE.test(f.name)) continue;
      const base = f.name.replace(/\.[^.]+$/, '');
      added.push({
        id: `vid-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: f.name,
        title: base,
        artist: 'Vídeo Local / USB',
        album: '/Movies',
        kind: 'video',
        format: f.name.split('.').pop()?.toUpperCase() || 'MP4',
        sizeBytes: f.size,
        durationMs: 0,
        url: URL.createObjectURL(f),
        folder: '/Movies',
      });
    }
    if (added.length > 0) {
      setVideos((prev) => [...added, ...prev]);
      notify(`${added.length} vídeo(s) importado(s) para a TV.`);
    }
  };

  // Global TV Remote keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showBoot || activeVideo) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA';

      if (screensaverActive) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setScreensaverActive(false);
        } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          setScreensaverViz((v) => (v + 1) % VIZ_LABELS.length);
        }
        return;
      }

      if (e.key === 'Escape') {
        if (searchOpen) {
          setSearchOpen(false);
          return;
        }
        if (defaultSetupOpen) {
          setDefaultSetupOpen(false);
          return;
        }
        if (pendingNoticeTarget) {
          setPendingNoticeTarget(null);
          return;
        }
        if (!inInput && section !== 'home') {
          setSection('home');
          playUiSfx('back');
        }
        return;
      }

      if (inInput || tag === 'SELECT') return;

      // Spatial 2D D-Pad / Arrow-Key button navigation
      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight'
      ) {
        const dirMap = {
          ArrowUp: 'up',
          ArrowDown: 'down',
          ArrowLeft: 'left',
          ArrowRight: 'right',
        } as const;
        if (moveSpatialFocus(dirMap[e.key])) {
          e.preventDefault();
          playUiSfx('move');
        }
        return;
      }

      if (e.key === 'Home') {
        e.preventDefault();
        setSearchOpen(false);
        setDefaultSetupOpen(false);
        setPendingNoticeTarget(null);
        setSection('home');
        playUiSfx('move');
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'MediaPlayPause' || (e.key === 'p' && !e.ctrlKey && !e.metaKey)) {
        e.preventDefault();
        toggleAudioPlayPause();
      } else if (e.key === 's' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setScreensaverActive(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    showBoot,
    activeVideo,
    screensaverActive,
    searchOpen,
    defaultSetupOpen,
    pendingNoticeTarget,
    section,
    toggleAudioPlayPause,
  ]);

  // Autofocus primary TV button when entering Home so D-Pad works immediately
  useEffect(() => {
    if (showBoot || activeVideo || section !== 'home') return;
    const t = window.setTimeout(() => {
      focusFirstTvElement();
    }, 60);
    return () => window.clearTimeout(t);
  }, [showBoot, activeVideo, section]);

  const nowPlayingTitle = activeRadio ? activeRadio.name : activeTrack?.title || '';
  const nowPlayingSubtitle = activeRadio
    ? `Rádio Online · ${activeRadio.country || 'Ao vivo'}`
    : activeTrack
    ? `${activeTrack.artist} · ${activeTrack.format}`
    : '';

  // Contextual sub-navigation bar for grouped Launcher sections
  const subBarItems = useMemo(() => {
    if (section === 'music' || section === 'radio' || section === 'videos') {
      return [
        { id: 'radio' as TvSection, label: 'Rádio Online' },
        { id: 'music' as TvSection, label: 'Músicas Hi-Fi' },
        { id: 'videos' as TvSection, label: 'Vídeos Locais' },
      ];
    }
    if (section === 'sports' || section === 'news' || section === 'weather') {
      return [
        { id: 'sports' as TvSection, label: 'Placar da Bola' },
        { id: 'news' as TvSection, label: 'Notícias' },
        { id: 'weather' as TvSection, label: 'Clima' },
      ];
    }
    if (section === 'apps' || section === 'storage') {
      return [
        { id: 'apps' as TvSection, label: 'Apps do TV Box' },
        { id: 'storage' as TvSection, label: 'Pen Drive & Arquivos USB' },
      ];
    }
    return null;
  }, [section]);

  return (
    <div
      className="relative h-screen w-screen overflow-hidden flex flex-col select-none"
      style={{ backgroundColor: theme.bg, color: theme.text }}
    >
      {/* Subtle Ambient Wallpaper Backdrop behind the entire TV OS Shell */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <img
          src={wallpaper.url}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-20 blur-2xl scale-105 transition-all duration-700"
        />
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, ${rgbToRgba(theme.bg, 0.86)} 0%, ${rgbToRgba(theme.bg, 0.96)} 100%)`,
          }}
        />
      </div>

      {/* Hidden Audio Engine & Local Importers */}
      <audio
        ref={audioRef}
        crossOrigin="anonymous"
        onTimeUpdate={(e) => setAudioCurMs(e.currentTarget.currentTime * 1000)}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration)) {
            setAudioDurMs(e.currentTarget.duration * 1000);
          }
        }}
        onEnded={handleAudioEnded}
        onPlay={() => setIsAudioPlaying(true)}
        onPause={() => setIsAudioPlaying(false)}
      />
      <input
        ref={audioImportRef}
        type="file"
        multiple
        accept=".mp3,.flac,.ogg,.wav,.m4a,.aac,.opus,.lrc"
        className="hidden"
        onChange={handleAudioFilesSelected}
      />
      <input
        ref={videoImportRef}
        type="file"
        multiple
        accept=".mp4,.mkv,.webm,.mov,.avi,.m4v"
        className="hidden"
        onChange={handleVideoFilesSelected}
      />

      {/* MINIMALIST 3-ZONE TOP NAVIGATION BAR */}
      <header
        className="relative z-20 h-16 px-6 lg:px-10 flex items-center justify-between gap-8 shrink-0 backdrop-blur-md border-b"
        style={{
          backgroundColor: rgbToRgba(theme.bg, 0.88),
          borderColor: themeHairline(theme),
        }}
      >
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          data-tv-focusable="true"
          onClick={() => navigateToSection('home')}
          className="text-lg font-bold tracking-tight whitespace-nowrap shrink-0 hover:opacity-85 transition-opacity rounded-lg px-2 py-1"
          style={{ color: theme.text }}
        >
          KPlayer TV
        </button>

        {/* Zone 2: 5 Clean Single-Line Navigation Links */}
        <nav className="flex items-center gap-7 overflow-x-auto no-scrollbar">
          {TOP_TABS.map((tab) => {
            const active = tab.group ? tab.group.includes(section) : section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-tv-focusable="true"
                onClick={() => navigateToSection(tab.id)}
                className="relative py-2 px-1 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors hover:text-white rounded-md"
                style={{ color: active ? theme.text : theme.muted }}
              >
                {tab.label}
                {active && (
                  <span
                    className="absolute bottom-0 inset-x-0 h-[2.5px] rounded-full"
                    style={{ backgroundColor: theme.isLight ? theme.accent : '#F1F3F4' }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => {
              setSettingsInitialTab(updateStatus?.updateAvailable ? 'updates' : 'flix-home');
              navigateToSection('settings');
            }}
            className="tv-focus-btn inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0"
            style={{
              backgroundColor:
                section === 'settings' || updateStatus?.updateAvailable
                  ? theme.accent
                  : rgbToRgba(theme.text, 0.1),
              color:
                section === 'settings' || updateStatus?.updateAvailable
                  ? theme.isLight
                    ? '#ffffff'
                    : '#080a0c'
                  : theme.text,
            }}
          >
            <Settings className="w-4 h-4" />
            {updateStatus?.updateAvailable ? `Atualizar v${updateStatus.latestVersion}` : 'Ajustes'}
          </button>
        </div>
      </header>

      {/* Secondary Sub-Bar when inside grouped Launcher hubs */}
      {subBarItems && (
        <div
          className="relative z-10 px-6 lg:px-10 py-2.5 flex items-center justify-between gap-4 border-b shrink-0"
          style={{
            backgroundColor: rgbToRgba(theme.panel, 0.72),
            borderColor: themeHairline(theme),
          }}
        >
          <div className="flex items-center gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => navigateToSection('home')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold mr-2 whitespace-nowrap shrink-0"
              style={{ color: theme.muted }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Início
            </button>
            {subBarItems.map((sub) => {
              const active = section === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => navigateToSection(sub.id)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                  style={{
                    backgroundColor: active ? theme.accent : theme.elevated,
                    color: active ? (theme.isLight ? '#ffffff' : '#080a0c') : theme.text,
                  }}
                >
                  {sub.label}
                </button>
              );
            })}
          </div>
          {sleepMinutes > 0 && (
            <span className="text-xs font-semibold tabular-nums shrink-0" style={{ color: theme.accent }}>
              Sleep {sleepMinutes} min
            </span>
          )}
        </div>
      )}

      {/* MAIN FULL-WIDTH TV LAUNCHER CANVAS */}
      <main
        className="relative z-10 flex-1 min-h-0 overflow-hidden px-6 lg:px-10 py-6 kp-screen-enter"
        key={section}
      >
        {section === 'home' && (
          <TvLauncherHome
            theme={theme}
            flixConfig={flixConfig}
            weatherData={weatherData}
            matches={matches}
            headlines={headlines}
            favoriteTeam={favoriteTeam}
            quickChannels={quickChannels}
            quickRadios={quickRadios}
            pinnedApps={pinnedApps}
            recentHistory={recentHistory}
            activeTrack={activeTrack}
            activeRadio={activeRadio}
            isAudioPlaying={isAudioPlaying}
            launcherModeActive={launcherModeActive}
            smartDevices={smartDevices}
            smartBusyId={smartBusyId}
            smartRefreshing={smartRefreshing}
            homeSmartPins={homeSmartPins}
            homeSmartCustomized={homeSmartCustomized}
            updateStatus={updateStatus}
            onToggleSmartDevice={(dev) => void handleToggleHomeSmartDevice(dev)}
            onBulkSmartOff={() => void handleBulkHomeSmartOff()}
            onRefreshSmartDevices={() => void fetchHomeSmartDevices(true)}
            onToggleHomeSmartPin={handleToggleHomeSmartPin}
            onOpenUpdates={() => {
              setSettingsInitialTab('updates');
              navigateToSection('settings');
            }}
            onUpdateFlixConfig={updateFlixConfig}
            onOpenProfiles={() => setProfilesOpen(true)}
            onOpenSceneryMode={() => setScreensaverActive(true)}
            onNavigate={handleLauncherNavigate}
            onOpenMatch={handleOpenMatchStats}
            onSelectFavoriteTeam={(team) => {
              setFavoriteTeam(team);
              notify(`Time favorito atualizado para ${team}.`);
            }}
            onPlayChannel={(ch) => handlePlayIptvChannel(ch, 'Canais ao Vivo', quickChannels)}
            onPlayRadio={playRadioStation}
            onResumeRecent={handleResumeRecent}
            onClearRecent={() => {
              setRecentHistory([]);
              notify('Histórico recente limpo.');
            }}
            onToggleAudioPlay={toggleAudioPlayPause}
            onTogglePinApp={(id) =>
              setPinnedApps((prev) =>
                prev.map((a) => (a.id === id ? { ...a, pinned: !a.pinned } : a))
              )
            }
            onLaunchTvApp={handleLaunchTvApp}
            onOpenDefaultSetup={() => setDefaultSetupOpen(true)}
          />
        )}

        {section === 'iptv' && (
          <TvIptvView
            theme={theme}
            adultUnlocked={adultUnlocked}
            privateListLocked={Boolean(parentalPinHash) && !privateListUnlocked}
            onVerifyPrivatePin={(pin) => {
              if (hashPinCode(pin) === parentalPinHash) {
                setPrivateListUnlocked(true);
                return true;
              }
              return false;
            }}
            initialSource={iptvInitialSource}
            initialCategoryHint={iptvCategoryHint}
            onPlayChannel={handlePlayIptvChannel}
            notify={notify}
          />
        )}

        {section === 'radio' && (
          <TvRadioView
            theme={theme}
            activeRadio={activeRadio}
            isPlaying={isAudioPlaying}
            favoriteRadios={favoriteRadios}
            onPlayStation={playRadioStation}
            onToggleFavorite={(st) => {
              setFavoriteRadios((prev) => {
                const exists = prev.some((r) => r.uuid === st.uuid);
                return exists ? prev.filter((r) => r.uuid !== st.uuid) : [st, ...prev];
              });
            }}
          />
        )}

        {section === 'music' && (
          <TvMusicView
            theme={theme}
            tracks={tracks}
            activeTrack={activeTrack}
            isPlaying={isAudioPlaying && Boolean(activeTrack)}
            currentMs={audioCurMs}
            durationMs={audioDurMs}
            favoriteIds={favoriteTrackIds}
            shuffle={shuffle}
            repeatMode={repeatMode}
            eqPreset={eqPreset}
            vizStyle={screensaverViz}
            analyser={analyserNode}
            onPlayTrack={playTrack}
            onTogglePlayPause={toggleAudioPlayPause}
            onStepTrack={stepTrack}
            onSeekMs={seekAudioMs}
            onToggleFavorite={(id) => {
              setFavoriteTrackIds((prev) => {
                const next = new Set(prev);
                if (next.has(id)) next.delete(id);
                else next.add(id);
                return next;
              });
            }}
            onToggleShuffle={() => setShuffle((s) => !s)}
            onCycleRepeat={() => setRepeatMode((r) => ((r + 1) % 3) as RepeatMode)}
            onSetEqPreset={setEqPreset}
            onCycleViz={() => setScreensaverViz((v) => (v + 1) % VIZ_LABELS.length)}
            onImportFiles={() => audioImportRef.current?.click()}
            onOpenScreensaver={() => setScreensaverActive(true)}
          />
        )}

        {section === 'videos' && (
          <div className="h-full flex flex-col gap-5 min-h-0">
            <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div>
                <h2 className="text-lg font-bold">Vídeos Locais & Cinema USB</h2>
                <p className="text-xs" style={{ color: theme.muted }}>
                  Importe filmes MP4, MKV ou WebM ou navegue direto pelo Pen Drive USB.
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => navigateToSection('storage')}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap"
                  style={tvCardStyle(theme, false)}
                >
                  <HardDrive className="w-4 h-4" />
                  Abrir /Movies USB
                </button>
                <button
                  type="button"
                  onClick={() => videoImportRef.current?.click()}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.isLight ? '#ffffff' : '#080a0c',
                  }}
                >
                  <Upload className="w-4 h-4" />
                  Importar vídeos
                </button>
              </div>
            </div>

            {videos.length === 0 ? (
              <div
                className="flex-1 rounded-2xl p-10 flex flex-col items-center justify-center text-center"
                style={tvPanelStyle(theme)}
              >
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
                  style={{ backgroundColor: rgbToRgba(theme.accent, 0.14) }}
                >
                  <Film className="w-8 h-8" style={{ color: theme.accent }} />
                </div>
                <div className="text-lg font-bold">Nenhum vídeo importado ainda</div>
                <p className="text-sm mt-1.5 max-w-md mb-6" style={{ color: theme.muted }}>
                  Escolha arquivos MP4, MKV ou WebM para reproduzir em tela cheia com controles do controle remoto.
                </p>
                <button
                  type="button"
                  onClick={() => videoImportRef.current?.click()}
                  className="px-6 py-3 rounded-xl text-sm font-bold"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.isLight ? '#ffffff' : '#080a0c',
                  }}
                >
                  Selecionar vídeos
                </button>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 content-start">
                {videos.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() =>
                      v.url &&
                      launchVideo({
                        title: v.title,
                        subtitle: `${v.format} · ${formatBytes(v.sizeBytes)}`,
                        src: v.url,
                        isLive: false,
                      })
                    }
                    className="p-4 rounded-2xl text-left flex flex-col gap-3 transition-all hover:scale-[1.02]"
                    style={tvCardStyle(theme, false)}
                  >
                    <div
                      className="aspect-video rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: theme.elevated }}
                    >
                      <Play className="w-9 h-9" style={{ color: theme.accent }} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">{v.title}</div>
                      <div className="text-xs mt-0.5 tabular-nums" style={{ color: theme.muted }}>
                        {v.format} · {formatBytes(v.sizeBytes)}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {section === 'sports' && (
          <TvSportsView
            theme={theme}
            initialMatches={matches}
            favoriteTeam={favoriteTeam}
            initialSelectedMatch={selectedSportsMatch}
            onClearInitialMatch={() => setSelectedSportsMatch(null)}
            onSelectFavoriteTeam={(team) => {
              setFavoriteTeam(team);
              notify(`Time favorito atualizado para ${team}.`);
            }}
            onWatchLiveSports={handleWatchLiveSports}
            onMatchesLoaded={setMatches}
          />
        )}

        {section === 'news' && (
          <TvNewsView
            theme={theme}
            onPlayVideo={(title, url, subtitle) =>
              launchVideo({ title, src: url, subtitle, isLive: false })
            }
          />
        )}

        {section === 'weather' && (
          <TvWeatherView
            theme={theme}
            weatherData={weatherData}
            weatherMode={weatherMode}
            loading={weatherLoading}
            onRefresh={() => {
              if (weatherMode === 'manual' && savedWeatherLoc) {
                void loadWeatherForLocation(savedWeatherLoc, true);
              } else {
                void loadWeatherByIp(true);
              }
            }}
            onChooseIpLocation={() => {
              setWeatherMode('ip');
              writeStored('weatherMode', 'ip');
              void loadWeatherByIp(true);
            }}
            onSelectLocation={(loc) => {
              setWeatherMode('manual');
              setSavedWeatherLoc(loc);
              writeStored('weatherMode', 'manual');
              writeStored('weatherLoc', loc);
              void loadWeatherForLocation(loc, true);
            }}
          />
        )}

        {section === 'storage' && (
          <TvStorageView
            theme={theme}
            onPlayAudioUrl={(title, url, subtitle) => {
              const tempTrack: MediaTrack = {
                id: `usb-${Date.now()}`,
                name: title,
                title,
                artist: subtitle || 'Armazenamento USB',
                album: 'Android TV Box',
                kind: 'audio',
                format: 'AUDIO',
                sizeBytes: 0,
                durationMs: 0,
                url,
                folder: subtitle || '/USB_Drive',
              };
              playTrack(tempTrack);
            }}
            onPlayVideoUrl={(title, url, isLive, subtitle) =>
              launchVideo({ title, src: url, isLive, subtitle })
            }
            notify={notify}
          />
        )}

        {section === 'apps' && (
          <TvAppsDrawerView
            theme={theme}
            apps={pinnedApps}
            onTogglePin={(id) =>
              setPinnedApps((prev) =>
                prev.map((a) => (a.id === id ? { ...a, pinned: !a.pinned } : a))
              )
            }
            onLaunchApp={handleLaunchTvApp}
            onAddCustomApp={(name, category, packageName) => {
              const palette = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#dc2626'];
              const accentHex = palette[pinnedApps.length % palette.length];
              setPinnedApps((prev) => [
                {
                  id: `custom-${Date.now()}`,
                  name,
                  category,
                  packageName,
                  accentHex,
                  pinned: true,
                },
                ...prev,
              ]);
              notify(`"${name}" fixado na tela inicial do Launcher.`);
            }}
            onOpenDefaultSetup={() => setDefaultSetupOpen(true)}
          />
        )}

        {section === 'smarthome' && (
          <TvSmartHomeView
            theme={theme}
            notify={notify}
            homePinnedIds={
              homeSmartCustomized
                ? homeSmartPins
                : smartDevices.slice(0, 4).map((d) => d.id)
            }
            onToggleHomePin={handleToggleHomeSmartPin}
            onDevicesChange={setSmartDevices}
          />
        )}

        {section === 'settings' && (
          <TvSettingsView
            theme={theme}
            themeIdx={themeIdx}
            flixConfig={flixConfig}
            lang={lang}
            uiSfxEnabled={uiSfx}
            eqPreset={eqPreset}
            sleepMinutes={sleepMinutes}
            screensaverSec={screensaverSec}
            screensaverViz={screensaverViz}
            screensaverClock={screensaverClock}
            adultUnlocked={adultUnlocked}
            hasParentalPin={Boolean(parentalPinHash)}
            launcherModeActive={launcherModeActive}
            homeIntentDetected={homeIntentDetected}
            isFullscreen={isFullscreen}
            onUpdateFlixConfig={updateFlixConfig}
            onSelectLookTheme={handleSelectLookTheme}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onResetFlixDefaults={handleResetFlixDefaults}
            onSelectTheme={setThemeIdx}
            onSelectLang={setLang}
            onToggleUiSfx={() => setUiSfx((v) => !v)}
            onSetEqPreset={setEqPreset}
            onSetSleepMinutes={setSleepMinutes}
            onSetScreensaverSec={setScreensaverSec}
            onSetScreensaverViz={setScreensaverViz}
            onToggleScreensaverClock={() => setScreensaverClock((v) => !v)}
            onTestScreensaver={() => setScreensaverActive(true)}
            onSetAdultUnlocked={setAdultUnlocked}
            onSetParentalPin={(pin) => {
              setParentalPinHash(hashPinCode(pin));
              setPrivateListUnlocked(false);
            }}
            onClearParentalPin={() => {
              setParentalPinHash('');
              setPrivateListUnlocked(true);
            }}
            onToggleLauncherMode={handleToggleLauncherMode}
            onToggleFullscreen={toggleFullscreen}
            onOpenDefaultSetup={() => setDefaultSetupOpen(true)}
            initialTab={settingsInitialTab}
            autoUpdateEnabled={autoUpdateEnabled}
            onToggleAutoUpdate={(enabled) => {
              setAutoUpdateEnabled(enabled);
              notify(
                enabled
                  ? 'Atualização automática ativada para cada nova versão.'
                  : 'Atualização automática desativada.'
              );
            }}
            notify={notify}
          />
        )}
      </main>

      {/* Compact Persistent Now Playing Strip (when outside Home & audio/radio is active) */}
      {(activeTrack || activeRadio) && section !== 'home' && (
        <div
          className="relative z-20 h-16 px-6 lg:px-10 border-t flex items-center justify-between gap-6 shrink-0 backdrop-blur-md"
          style={{
            backgroundColor: rgbToRgba(theme.panel, 0.92),
            borderColor: themeHairline(theme, true),
          }}
        >
          <button
            type="button"
            onClick={() => navigateToSection(activeRadio ? 'radio' : 'music')}
            className="flex items-center gap-3 min-w-0 text-left"
          >
            <VinylArt
              theme={theme}
              size={40}
              spinning={isAudioPlaying}
              coverUrl={activeRadio?.favicon || activeTrack?.coverUrl}
              label={nowPlayingTitle}
            />
            <div className="min-w-0">
              <div className="text-sm font-bold truncate max-w-xs md:max-w-md">
                {nowPlayingTitle}
              </div>
              <div className="text-xs truncate" style={{ color: theme.muted }}>
                {nowPlayingSubtitle}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2.5 shrink-0">
            {!activeRadio && (
              <button
                type="button"
                onClick={() => stepTrack(-1)}
                className="p-2 rounded-lg hover:bg-white/10"
                aria-label="Faixa anterior"
              >
                <SkipBack className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={toggleAudioPlayPause}
              className="w-9 h-9 rounded-full flex items-center justify-center"
              style={{
                backgroundColor: theme.accent,
                color: theme.isLight ? '#ffffff' : '#080a0c',
              }}
              aria-label={isAudioPlaying ? 'Pausar' : 'Reproduzir'}
            >
              {isAudioPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>
            {!activeRadio && (
              <button
                type="button"
                onClick={() => stepTrack(1)}
                className="p-2 rounded-lg hover:bg-white/10"
                aria-label="Próxima faixa"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="hidden md:flex items-center gap-3 text-xs tabular-nums shrink-0" style={{ color: theme.muted }}>
            {activeRadio ? (
              <span className="font-semibold" style={{ color: theme.accent }}>
                AO VIVO
              </span>
            ) : (
              <span>
                {formatTime(audioCurMs)} / {formatTime(audioDurMs)}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Minimalist layout: bottom broadcast ticker intentionally omitted */}

      {/* Global TV Spotlight Search */}
      {searchOpen && (
        <TvSpotlightSearch
          theme={theme}
          channels={quickChannels}
          radios={quickRadios}
          tracks={tracks}
          videos={videos}
          matches={matches}
          headlines={headlines}
          apps={pinnedApps}
          onClose={() => setSearchOpen(false)}
          onPlayChannel={(ch) => handlePlayIptvChannel(ch, 'Canais ao Vivo', quickChannels)}
          onPlayRadio={playRadioStation}
          onPlayTrack={playTrack}
          onPlayVideo={(v) =>
            v.url &&
            launchVideo({
              title: v.title,
              subtitle: `${v.format} · ${formatBytes(v.sizeBytes)}`,
              src: v.url,
              isLive: false,
            })
          }
          onLaunchApp={handleLaunchTvApp}
          onNavigate={handleLauncherNavigate}
        />
      )}

      {/* Default Android TV Launcher Setup Modal */}
      {defaultSetupOpen && (
        <TvDefaultLauncherModal
          theme={theme}
          launcherModeActive={launcherModeActive}
          homeIntentDetected={homeIntentDetected}
          isFullscreen={isFullscreen}
          onToggleLauncherMode={handleToggleLauncherMode}
          onToggleFullscreen={toggleFullscreen}
          onClose={() => setDefaultSetupOpen(false)}
          notify={notify}
        />
      )}

      {/* Transparency Notice Modal (First Entry to IPTV / Radio) */}
      {pendingNoticeTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6">
          <div
            className="w-full max-w-xl rounded-3xl p-7 space-y-5"
            style={tvPanelStyle(theme, true)}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: rgbToRgba(theme.accent, 0.16) }}
              >
                <ShieldCheck className="w-6 h-6" style={{ color: theme.accent }} />
              </div>
              <div>
                <h3 className="text-lg font-bold">Aviso de Transparência</h3>
                <p className="text-xs" style={{ color: theme.muted }}>
                  Antes de acessar IPTV ou Rádio Online no KPlayer TV Launcher
                </p>
              </div>
            </div>

            <div className="space-y-3 text-sm leading-relaxed" style={{ color: theme.muted }}>
              <p>
                Os catálogos públicos de IPTV e Rádio são obtidos de fontes abertas e agregadores da internet (como Radio-Browser). O KPlayer TV é apenas um reprodutor/launcher e não hospeda conteúdo próprio.
              </p>
              <p>
                Você pode adicionar suas próprias listas <strong style={{ color: theme.text }}>.m3u / .m3u8</strong> pela aba Minhas Listas ou pelas pastas USB a qualquer momento.
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPendingNoticeTarget(null)}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold"
                style={{ backgroundColor: theme.panel, color: theme.text }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  setNoticeAccepted(true);
                  writeStored('noticeAccepted', true);
                  const dest = pendingNoticeTarget;
                  setPendingNoticeTarget(null);
                  setSection(dest);
                }}
                className="px-6 py-2.5 rounded-xl text-sm font-bold"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.isLight ? '#ffffff' : '#080a0c',
                }}
              >
                Concordo e continuar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen TV Video Player */}
      {activeVideo && (
        <VideoScreen
          theme={theme}
          lang={lang}
          title={activeVideo.title}
          subtitle={activeVideo.subtitle}
          src={activeVideo.src}
          fallbackUrls={activeVideo.fallbackUrls}
          isLive={activeVideo.isLive}
          fit={videoFit}
          rate={videoRate}
          paused={videoPaused}
          channels={activeVideo.queue ?? quickChannels}
          activeChannel={activeVideo.channel ?? null}
          onSelectChannel={(ch) =>
            handlePlayIptvChannel(
              ch,
              activeVideo.subtitle || 'TV ao Vivo',
              activeVideo.queue ?? quickChannels
            )
          }
          onTogglePause={() => setVideoPaused((p) => !p)}
          onCycleFit={() => setVideoFit((f) => ((f + 1) % 3) as VideoFit)}
          onCycleRate={() =>
            setVideoRate((r) => {
              const rates = [0.75, 1, 1.25, 1.5, 2];
              const idx = rates.indexOf(r);
              return rates[(idx + 1) % rates.length];
            })
          }
          onBack={() => setActiveVideo(null)}
          onEnded={() => setActiveVideo(null)}
        />
      )}

      {/* Who's Watching Profile Switcher Modal */}
      {profilesOpen && (
        <FlixWhosWatchingModal
          profiles={flixConfig.profiles}
          activeProfileId={flixConfig.activeProfileId}
          accentColor={FLIX_LOOK_SPECS[flixConfig.lookTheme].accentHex}
          onSelectProfile={(id) => {
            updateFlixConfig({ activeProfileId: id });
            const p = flixConfig.profiles.find((x) => x.id === id);
            if (p) notify(`Perfil alternado para ${p.name}.`);
          }}
          onAddProfile={handleAddProfile}
          onClose={() => setProfilesOpen(false)}
        />
      )}

      {/* Ambient TV Scenery / Screensaver */}
      {screensaverActive && !activeVideo && (
        <ScreensaverOverlay
          theme={theme}
          flixConfig={flixConfig}
          vizStyle={screensaverViz}
          showClock={screensaverClock}
          isPlaying={isAudioPlaying}
          title={nowPlayingTitle}
          subtitle={nowPlayingSubtitle}
          coverUrl={activeRadio?.favicon || activeTrack?.coverUrl}
          weatherData={weatherData}
          analyser={analyserNode}
          onCycleViz={() => setScreensaverViz((v) => (v + 1) % VIZ_LABELS.length)}
          onDismiss={() => setScreensaverActive(false)}
        />
      )}

      {/* Boot Splash Screen */}
      {showBoot && (
        <BootSplashScreen
          theme={theme}
          status={bootPreload}
          onFinish={handleBootFinish}
        />
      )}

      {/* Subtle Bottom-Right Toast */}
      {toast && (
        <div
          className="fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl text-sm font-semibold shadow-2xl kp-toast-in"
          style={{
            backgroundColor: theme.elevated,
            color: theme.text,
            border: `1px solid ${theme.accent}`,
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
