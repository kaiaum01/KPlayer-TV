import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CloudSun,
  Film,
  HardDrive,
  Home,
  Monitor,
  Music2,
  Newspaper,
  Pause,
  Play,
  Radio,
  Settings,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Trophy,
  Tv,
  Upload,
} from 'lucide-react';
import { KP_THEMES } from './themes';
import type {
  EqPresetName,
  FootballMatch,
  IptvChannel,
  LanguageCode,
  MediaTrack,
  RadioStation,
  RepeatMode,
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
import { describeWeatherCode, formatWeatherLocationShort } from './utils/weather';
import { getWeatherHomeHero } from './utils/weatherMood';
import { BootSplashScreen } from './components/BootSplashScreen';
import { ScreensaverOverlay } from './components/ScreensaverOverlay';
import { VideoScreen } from './components/VideoScreen';
import { TvIptvView } from './components/TvIptvView';
import { TvRadioView } from './components/TvRadioView';
import { TvMusicView } from './components/TvMusicView';
import { TvSportsView } from './components/TvSportsView';
import { TvNewsView } from './components/TvNewsView';
import { TvWeatherView, WeatherGlyph } from './components/TvWeatherView';
import { TvStorageView } from './components/TvStorageView';
import { TvSettingsView } from './components/TvSettingsView';
import {
  VIZ_LABELS,
  VinylArt,
  rgbToRgba,
  themeHairline,
  tvCardStyle,
  tvPanelStyle,
} from './components/TvMediaVisuals';
import heroBackdropImg from './assets/images/tv_hero_cinema_backdrop_1795837093300.jpg';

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
  | 'settings';

interface ActiveVideoState {
  title: string;
  subtitle?: string;
  src: string;
  fallbackUrls?: string[];
  isLive: boolean;
}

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

const NAV_ITEMS: Array<{ id: TvSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'iptv', label: 'IPTV', icon: Tv },
  { id: 'radio', label: 'Rádio', icon: Radio },
  { id: 'music', label: 'Músicas', icon: Music2 },
  { id: 'videos', label: 'Vídeos', icon: Film },
  { id: 'sports', label: 'Placar', icon: Trophy },
  { id: 'news', label: 'Notícias', icon: Newspaper },
  { id: 'weather', label: 'Clima', icon: CloudSun },
  { id: 'storage', label: 'Arquivos USB', icon: HardDrive },
  { id: 'settings', label: 'Ajustes', icon: Settings },
];

const TvClock: React.FC = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10_000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="text-xl font-bold tabular-nums tracking-tight">
      {now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
    </div>
  );
};

export function App() {
  // Persisted TV preferences
  const [themeIdx, setThemeIdx] = useState<number>(() => {
    const saved = readStored<number>('themeIdx', 0);
    return saved >= 0 && saved < KP_THEMES.length ? saved : 0;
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
  const [pendingNoticeTarget, setPendingNoticeTarget] = useState<TvSection | null>(null);

  // Navigation & overlays
  const [showBoot, setShowBoot] = useState(true);
  const [section, setSection] = useState<TvSection>('home');
  const [screensaverActive, setScreensaverActive] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [heroSeed] = useState(() => Math.floor(Math.random() * 100));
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

  // Active Audio / Radio playback
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeTrack, setActiveTrack] = useState<MediaTrack | null>(null);
  const [activeRadio, setActiveRadio] = useState<RadioStation | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioCurMs, setAudioCurMs] = useState(0);
  const [audioDurMs, setAudioDurMs] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>(0);

  // Web Audio EQ + Analyser (attached cleanly for local tracks)
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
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

  // Sports & Weather live data
  const [matches, setMatches] = useState<FootballMatch[]>([]);
  const [weatherMode, setWeatherMode] = useState<WeatherMode>(() =>
    readStored<WeatherMode>('weatherMode', 'ip')
  );
  const [savedWeatherLoc, setSavedWeatherLoc] = useState<WeatherLocation | null>(() =>
    readStored<WeatherLocation | null>('weatherLoc', null)
  );
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [bootPreload, setBootPreload] = useState({ weather: false, football: false, ready: false });

  // Hidden file inputs for local media import
  const audioImportRef = useRef<HTMLInputElement | null>(null);
  const videoImportRef = useRef<HTMLInputElement | null>(null);

  const theme = KP_THEMES[themeIdx] ?? KP_THEMES[0];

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
  useEffect(() => writeStored('lang', lang), [lang]);
  useEffect(() => writeStored('eqPreset', eqPreset), [eqPreset]);
  useEffect(() => writeStored('screensaverSec', screensaverSec), [screensaverSec]);
  useEffect(() => writeStored('screensaverViz', screensaverViz), [screensaverViz]);
  useEffect(() => writeStored('screensaverClock', screensaverClock), [screensaverClock]);
  useEffect(() => writeStored('adultUnlocked', adultUnlocked), [adultUnlocked]);
  useEffect(() => writeStored('favTracks', Array.from(favoriteTrackIds)), [favoriteTrackIds]);
  useEffect(() => writeStored('favRadios', favoriteRadios), [favoriteRadios]);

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
  const loadWeatherForLocation = useCallback(
    async (loc: WeatherLocation, force = false) => {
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
    },
    []
  );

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

  // Initial preload of Weather & Live Football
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
      analyserRef.current = analyser;
      eqNodesRef.current = { low, mid, high };
      setAnalyserNode(analyser);
    } catch {
      // Fallback to native HTMLAudioElement playback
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
      playUiSfx('confirm');
    },
    [ensureWebAudio]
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
        })
        .catch(() => {
          setIsAudioPlaying(false);
          notify('Não foi possível conectar a esta rádio agora.');
        });
      playUiSfx('confirm');
    },
    [activeRadio, isAudioPlaying, notify]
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

  // Video launcher (pauses background audio cleanly)
  const launchVideo = useCallback((videoState: ActiveVideoState) => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsAudioPlaying(false);
    }
    setVideoPaused(false);
    setActiveVideo(videoState);
    playUiSfx('confirm');
  }, []);

  const handlePlayIptvChannel = useCallback(
    (ch: IptvChannel, sourceLabel: string) => {
      const isLive = ch.mediaType ? ch.mediaType === 'live' : sourceLabel === 'Canais ao Vivo';
      launchVideo({
        title: ch.name,
        subtitle: ch.group || sourceLabel,
        src: ch.url,
        fallbackUrls: ch.fallbackUrls,
        isLive,
      });
    },
    [launchVideo]
  );

  // Navigation with transparency notice gate on IPTV/Radio
  const navigateTo = useCallback(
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

  // Import local audio + LRC files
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
      setTracks((prev) =>
        prev.map((t) => (t.id === activeTrack.id ? { ...t, lyrics: parsed } : t))
      );
      setActiveTrack((t) => (t ? { ...t, lyrics: parsed } : t));
      notify('Letra sincronizada (.LRC) aplicada à faixa atual.');
    }
  };

  // Import local video files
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

  // Global TV remote keyboard shortcuts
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

      if (inInput) return;

      if (e.key === 'MediaPlayPause' || (e.key === 'p' && !e.ctrlKey && !e.metaKey)) {
        e.preventDefault();
        toggleAudioPlayPause();
      } else if (e.key === 's' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setScreensaverActive(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showBoot, activeVideo, screensaverActive, toggleAudioPlayPause]);

  // Derived Home data
  const weatherHero = useMemo(
    () => getWeatherHomeHero(weatherData, heroSeed),
    [weatherData, heroSeed]
  );
  const topMatch = useMemo(() => {
    const live = matches.find((m) => m.state === 'in');
    return live ?? matches[0] ?? null;
  }, [matches]);

  const currentNavMeta = NAV_ITEMS.find((n) => n.id === section) ?? NAV_ITEMS[0];

  const nowPlayingTitle = activeRadio ? activeRadio.name : activeTrack?.title || '';
  const nowPlayingSubtitle = activeRadio
    ? `Rádio Online · ${activeRadio.country || 'Ao vivo'}`
    : activeTrack
    ? `${activeTrack.artist} · ${activeTrack.format}`
    : '';

  return (
    <div
      className="h-screen w-screen overflow-hidden flex flex-col select-none"
      style={{ backgroundColor: theme.bg, color: theme.text }}
    >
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

      {/* Main 10-Foot TV Box Shell */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Persistent Left TV Navigation Rail */}
        <aside
          className="w-20 md:w-56 shrink-0 flex flex-col justify-between py-5 px-3 border-r"
          style={{
            backgroundColor: theme.panel,
            borderColor: themeHairline(theme),
          }}
        >
          <div className="flex flex-col gap-5 min-h-0">
            {/* Brand Header */}
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="flex items-center gap-3 px-2.5 py-1.5 text-left"
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.isLight ? '#ffffff' : '#080a0c',
                }}
              >
                <Tv className="w-5 h-5" />
              </div>
              <div className="hidden md:block min-w-0">
                <div className="text-base font-extrabold tracking-tight leading-tight">
                  KPlayer TV
                </div>
                <div className="text-xs truncate" style={{ color: theme.muted }}>
                  Android TV Box
                </div>
              </div>
            </button>

            {/* Primary TV Rail Items */}
            <nav className="flex flex-col gap-1 overflow-y-auto pr-0.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap"
                    style={{
                      backgroundColor: active ? theme.accent : 'transparent',
                      color: active ? (theme.isLight ? '#ffffff' : '#080a0c') : theme.text,
                    }}
                    title={item.label}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span className="hidden md:inline truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Ambient Screensaver Shortcut */}
          <button
            type="button"
            onClick={() => setScreensaverActive(true)}
            className="flex items-center justify-center md:justify-start gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap"
            style={{
              backgroundColor: theme.elevated,
              color: theme.muted,
              border: `1px solid ${themeHairline(theme)}`,
            }}
            title="Ativar Modo Ambiente (S)"
          >
            <Monitor className="w-4 h-4 shrink-0" style={{ color: theme.accent }} />
            <span className="hidden md:inline truncate">Modo Ambiente</span>
          </button>
        </aside>

        {/* Right Content Canvas */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          {/* Top Contextual TV Bar */}
          <header
            className="h-16 px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0 border-b"
            style={{ borderColor: themeHairline(theme) }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <h1 className="text-xl font-bold tracking-tight truncate">
                {currentNavMeta.label}
              </h1>
              {sleepMinutes > 0 && (
                <span className="text-xs font-medium tabular-nums" style={{ color: theme.accent }}>
                  · Sleep {sleepMinutes} min
                </span>
              )}
            </div>

            <div className="flex items-center gap-5 shrink-0">
              {weatherData && (
                <button
                  type="button"
                  onClick={() => navigateTo('weather')}
                  className="hidden sm:flex items-center gap-2 text-sm font-semibold hover:opacity-85 transition-opacity whitespace-nowrap"
                >
                  <WeatherGlyph
                    kind={
                      describeWeatherCode(
                        weatherData.current.weatherCode,
                        weatherData.current.isDay
                      ).icon
                    }
                    className="w-4 h-4"
                    color={theme.accent}
                  />
                  <span className="tabular-nums">{Math.round(weatherData.current.temp)}°C</span>
                  <span className="text-xs font-normal" style={{ color: theme.muted }}>
                    {weatherData.location.name}
                  </span>
                </button>
              )}

              <TvClock />
            </div>
          </header>

          {/* Main Active View */}
          <main className="flex-1 min-h-0 overflow-hidden p-6 lg:p-8 kp-screen-enter" key={section}>
            {section === 'home' && (
              <div className="h-full overflow-y-auto pr-1 space-y-6">
                {/* Focal Cinema Hero Card */}
                <div
                  className="relative rounded-2xl overflow-hidden min-h-[270px] flex items-end"
                  style={{ border: `1px solid ${themeHairline(theme, true)}` }}
                >
                  <img
                    src={heroBackdropImg}
                    alt="KPlayer TV Home Cinema"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/65 to-black/25" />
                  <div className="relative z-10 p-8 max-w-2xl space-y-4">
                    <div className="text-xs font-semibold text-zinc-300 flex items-center gap-2">
                      <span style={{ color: theme.accent }}>KPlayer TV v3.0.0</span>
                      <span aria-hidden="true">·</span>
                      <span>Central de Mídia Android TV Box</span>
                    </div>
                    <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
                      {weatherHero ? (
                        <>
                          {weatherHero.headline},{' '}
                          <span style={{ color: theme.accent }} className="tabular-nums">
                            {weatherHero.accentSuffix}
                          </span>
                        </>
                      ) : (
                        <>
                          Sua sala. <span style={{ color: theme.accent }}>Sua tela.</span>
                        </>
                      )}
                    </h2>
                    <p className="text-sm lg:text-base text-zinc-200 leading-relaxed max-w-xl">
                      {weatherHero
                        ? weatherHero.subtitle
                        : 'IPTV ao vivo com guia EPG, filmes, séries, rádios do mundo, músicas com letras sincronizadas e vídeos do seu pen drive USB.'}
                    </p>
                    <div className="pt-1 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => navigateTo('iptv')}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold whitespace-nowrap transition-transform active:scale-95"
                        style={{
                          backgroundColor: theme.accent,
                          color: theme.isLight ? '#ffffff' : '#080a0c',
                        }}
                      >
                        <Tv className="w-4 h-4" />
                        Abrir IPTV e Filmes
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTo('storage')}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-white/12 hover:bg-white/20 text-white whitespace-nowrap transition-colors"
                      >
                        <HardDrive className="w-4 h-4" />
                        Explorar Pen Drive USB
                      </button>
                    </div>
                  </div>
                </div>

                {/* Quick Media Launch Grid */}
                <div>
                  <h3 className="text-sm font-bold mb-3" style={{ color: theme.muted }}>
                    Acesso Rápido na TV
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
                    {[
                      { id: 'iptv' as TvSection, title: 'IPTV & EPG', desc: 'TV, filmes e séries', icon: Tv },
                      { id: 'radio' as TvSection, title: 'Rádio Online', desc: 'Estações ao vivo', icon: Radio },
                      { id: 'music' as TvSection, title: 'Músicas Hi-Fi', desc: 'Letras e 10 visuais', icon: Music2 },
                      { id: 'videos' as TvSection, title: 'Vídeos Locais', desc: 'Cinema MP4 / MKV', icon: Film },
                      { id: 'news' as TvSection, title: 'Notícias', desc: 'Manchetes do dia', icon: Newspaper },
                      { id: 'storage' as TvSection, title: 'Arquivos USB', desc: 'Pastas e playlists', icon: HardDrive },
                    ].map((tile) => {
                      const Icon = tile.icon;
                      return (
                        <button
                          key={tile.id}
                          type="button"
                          onClick={() => navigateTo(tile.id)}
                          className="p-4 rounded-2xl text-left flex flex-col justify-between gap-4 kp-tile-anim hover:scale-[1.02]"
                          style={tvCardStyle(theme, false)}
                        >
                          <div
                            className="w-10 h-10 rounded-xl flex items-center justify-center"
                            style={{ backgroundColor: rgbToRgba(theme.accent, 0.14) }}
                          >
                            <Icon className="w-5 h-5" style={{ color: theme.accent }} />
                          </div>
                          <div>
                            <div className="text-sm font-bold truncate">{tile.title}</div>
                            <div className="text-xs mt-0.5 truncate" style={{ color: theme.muted }}>
                              {tile.desc}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Sports & Weather Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <button
                    type="button"
                    onClick={() => navigateTo('sports')}
                    className="p-5 rounded-2xl text-left flex flex-col justify-between gap-4 transition-all hover:scale-[1.01]"
                    style={tvPanelStyle(theme)}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold flex items-center gap-2">
                        <Trophy className="w-4 h-4" style={{ color: theme.accent }} />
                        Placar da Bola
                      </span>
                      <span className="text-xs tabular-nums" style={{ color: theme.muted }}>
                        {matches.length} jogos hoje
                      </span>
                    </div>
                    {topMatch ? (
                      <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="text-xs truncate mb-1" style={{ color: theme.muted }}>
                            {topMatch.league} · {topMatch.status}
                          </div>
                          <div className="text-lg font-bold truncate">
                            {topMatch.home} <span style={{ color: theme.accent }} className="tabular-nums mx-1.5">{topMatch.score}</span> {topMatch.away}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-sm" style={{ color: theme.muted }}>
                        Abra para acompanhar placares, estatísticas e escalações ao vivo.
                      </div>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTo('weather')}
                    className="p-5 rounded-2xl text-left flex items-center justify-between gap-4 transition-all hover:scale-[1.01]"
                    style={tvPanelStyle(theme)}
                  >
                    {weatherData ? (
                      <>
                        <div className="min-w-0">
                          <div className="text-xs font-medium truncate" style={{ color: theme.muted }}>
                            {formatWeatherLocationShort(weatherData.location)}
                          </div>
                          <div className="text-3xl font-extrabold tabular-nums mt-1">
                            {Math.round(weatherData.current.temp)}°C
                          </div>
                          <div className="text-sm mt-0.5" style={{ color: theme.muted }}>
                            {describeWeatherCode(weatherData.current.weatherCode, weatherData.current.isDay).label}
                          </div>
                        </div>
                        <div
                          className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0"
                          style={{ backgroundColor: rgbToRgba(theme.accent, 0.14) }}
                        >
                          <WeatherGlyph
                            kind={
                              describeWeatherCode(
                                weatherData.current.weatherCode,
                                weatherData.current.isDay
                              ).icon
                            }
                            className="w-8 h-8"
                            color={theme.accent}
                          />
                        </div>
                      </>
                    ) : (
                      <div className="text-sm" style={{ color: theme.muted }}>
                        Carregando previsão do tempo para sua TV...
                      </div>
                    )}
                  </button>
                </div>
              </div>
            )}

            {section === 'iptv' && (
              <TvIptvView
                theme={theme}
                adultUnlocked={adultUnlocked}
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
                    <div className="text-base font-bold">Biblioteca de Vídeos Locais</div>
                    <div className="text-xs" style={{ color: theme.muted }}>
                      Importe arquivos MP4, MKV ou WebM ou reproduza direto da pasta Arquivos USB.
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigateTo('storage')}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap"
                      style={tvCardStyle(theme, false)}
                    >
                      <HardDrive className="w-4 h-4" />
                      Abrir /Movies no USB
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
                    <div className="text-lg font-bold">Nenhum vídeo importado nesta sessão</div>
                    <p className="text-sm mt-1.5 max-w-md mb-6" style={{ color: theme.muted }}>
                      Selecione filmes ou gravações MP4, MKV ou WebM do seu aparelho para reproduzir em tela cheia com controles de TV.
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
                      Escolher vídeos agora
                    </button>
                  </div>
                ) : (
                  <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 content-start">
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
                        className="p-4 rounded-2xl text-left flex flex-col gap-3 transition-all hover:scale-[1.01]"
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

            {section === 'settings' && (
              <TvSettingsView
                theme={theme}
                themeIdx={themeIdx}
                lang={lang}
                uiSfxEnabled={uiSfx}
                eqPreset={eqPreset}
                sleepMinutes={sleepMinutes}
                screensaverSec={screensaverSec}
                screensaverViz={screensaverViz}
                screensaverClock={screensaverClock}
                adultUnlocked={adultUnlocked}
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
                notify={notify}
              />
            )}
          </main>

          {/* Persistent Bottom Now Playing Dock */}
          {(activeTrack || activeRadio) && (
            <div
              className="h-20 px-6 lg:px-8 border-t flex items-center justify-between gap-6 shrink-0"
              style={{
                backgroundColor: theme.panel,
                borderColor: themeHairline(theme, true),
              }}
            >
              <button
                type="button"
                onClick={() => navigateTo(activeRadio ? 'radio' : 'music')}
                className="flex items-center gap-3.5 min-w-0 text-left"
              >
                <VinylArt
                  theme={theme}
                  size={48}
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

              <div className="flex items-center gap-3 shrink-0">
                {!activeRadio && (
                  <button
                    type="button"
                    onClick={() => stepTrack(-1)}
                    className="p-2 rounded-lg hover:bg-white/10"
                    aria-label="Faixa anterior"
                  >
                    <SkipBack className="w-5 h-5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={toggleAudioPlayPause}
                  className="w-10 h-10 rounded-full flex items-center justify-center"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.isLight ? '#ffffff' : '#080a0c',
                  }}
                  aria-label={isAudioPlaying ? 'Pausar' : 'Reproduzir'}
                >
                  {isAudioPlaying ? (
                    <Pause className="w-5 h-5 fill-current" />
                  ) : (
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  )}
                </button>
                {!activeRadio && (
                  <button
                    type="button"
                    onClick={() => stepTrack(1)}
                    className="p-2 rounded-lg hover:bg-white/10"
                    aria-label="Próxima faixa"
                  >
                    <SkipForward className="w-5 h-5" />
                  </button>
                )}
              </div>

              <div className="hidden md:flex items-center gap-4 shrink-0 text-xs tabular-nums" style={{ color: theme.muted }}>
                {activeRadio ? (
                  <span className="font-semibold" style={{ color: theme.accent }}>
                    AO VIVO
                  </span>
                ) : (
                  <span>
                    {formatTime(audioCurMs)} / {formatTime(audioDurMs)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setScreensaverActive(true)}
                  className="px-3 py-1.5 rounded-lg font-semibold"
                  style={{
                    backgroundColor: theme.elevated,
                    color: theme.text,
                    border: `1px solid ${themeHairline(theme)}`,
                  }}
                >
                  Tela cheia
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Transparency Notice Modal (First Entry to IPTV / Radio) */}
      {pendingNoticeTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-6">
          <div
            className="w-full max-w-xl rounded-2xl p-7 space-y-5"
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
                  Antes de acessar IPTV ou Rádio Online no KPlayer TV
                </p>
              </div>
            </div>

            <div className="space-y-3 text-sm leading-relaxed" style={{ color: theme.muted }}>
              <p>
                Todos os dados de IPTV e Rádio exibidos no KPlayer TV são obtidos de agregadores públicos da internet e fontes abertas (como o diretório Radio-Browser). O aplicativo é apenas um reprodutor e não hospeda conteúdo próprio.
              </p>
              <p>
                Você pode adicionar suas próprias listas <strong style={{ color: theme.text }}>.m3u / .m3u8</strong> pela aba Minhas Listas ou pelas pastas de armazenamento USB do Android TV Box a qualquer momento.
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

      {/* Ambient TV Screensaver */}
      {screensaverActive && !activeVideo && (
        <ScreensaverOverlay
          theme={theme}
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
