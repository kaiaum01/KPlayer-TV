import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  ArrowLeft,
  Film,
  FolderPlus,
  Layers,
  Link2,
  Lock,
  Maximize2,
  Play,
  RefreshCw,
  Search,
  Trash2,
  Tv,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { KpTheme } from '../themes';
import type {
  EpgChannelGuide,
  IptvCategory,
  IptvChannel,
  IptvSourceKey,
  UserPlaylistSource,
} from '../types';
import { rgbToRgba, themeHairline, tvCardStyle, tvPanelStyle } from './TvMediaVisuals';

interface TvIptvViewProps {
  theme: KpTheme;
  adultUnlocked: boolean;
  privateListLocked?: boolean;
  onVerifyPrivatePin?: (pin: string) => boolean;
  initialSource?: IptvSourceKey;
  initialCategoryHint?: string;
  onPlayChannel: (channel: IptvChannel, sourceLabel: string, queue?: IptvChannel[]) => void;
  notify: (msg: string) => void;
}

const BASE_SOURCES: Array<{ key: IptvSourceKey; label: string }> = [
  { key: 'canais', label: 'Canais' },
  { key: 'filmes', label: 'Filmes' },
  { key: 'series', label: 'Séries' },
  { key: 'usuario', label: 'Minhas Listas' },
];

interface SideLivePlayerProps {
  theme: KpTheme;
  channel: IptvChannel | null;
  isLive: boolean;
  onExpandFullscreen: () => void;
}

const SideLivePlayer: React.FC<SideLivePlayerProps> = ({
  theme,
  channel,
  isLive,
  onExpandFullscreen,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [muted, setMuted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [mirrorIdx, setMirrorIdx] = useState(0);
  const [reloadNonce, setReloadNonce] = useState(0);

  const candidates = useMemo(() => {
    if (!channel?.url) return [];
    const list = [channel.url, ...(channel.fallbackUrls || [])].filter(Boolean);
    return Array.from(new Set(list));
  }, [channel]);

  useEffect(() => {
    setMirrorIdx(0);
    setErrMsg(null);
  }, [channel?.url, channel?.name]);

  const activeUrl = candidates[mirrorIdx] || '';

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeUrl) {
      setLoading(false);
      return;
    }

    setErrMsg(null);
    setLoading(true);
    let hls: Hls | null = null;
    const lower = activeUrl.toLowerCase();
    const isHls =
      lower.includes('.m3u8') ||
      lower.includes('master.txt') ||
      lower.includes('playlist.m3u') ||
      lower.includes('/hls/');
    const streamSrc =
      activeUrl.startsWith('http://') || activeUrl.startsWith('https://')
        ? `/api/stream?url=${encodeURIComponent(activeUrl)}`
        : activeUrl;

    const failOrAdvance = () => {
      if (mirrorIdx + 1 < candidates.length) {
        setMirrorIdx((idx) => idx + 1);
      } else {
        setLoading(false);
        setErrMsg('Sinal indisponível no preview. Tente recarregar ou abrir em tela cheia.');
      }
    };

    const onCanPlay = () => setLoading(false);
    const onError = () => failOrAdvance();

    video.addEventListener('canplay', onCanPlay);
    video.addEventListener('error', onError);

    if (isHls && Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: isLive,
        maxBufferLength: 18,
      });
      hls.loadSource(streamSrc);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setLoading(false);
        video.play().catch(() => {
          // Autoplay blocked with sound — retry muted so preview starts smoothly
          video.muted = true;
          setMuted(true);
          video.play().catch(() => {});
        });
      });
      hls.on(Hls.Events.ERROR, (_ev, data) => {
        if (data.fatal) {
          hls?.destroy();
          failOrAdvance();
        }
      });
    } else {
      video.src = streamSrc;
      video.play().catch(() => {
        video.muted = true;
        setMuted(true);
        video.play().catch(() => {});
      });
    }

    return () => {
      video.removeEventListener('canplay', onCanPlay);
      video.removeEventListener('error', onError);
      if (hls) hls.destroy();
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  }, [activeUrl, isLive, mirrorIdx, candidates.length, reloadNonce]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = muted;
    }
  }, [muted]);

  if (!channel) {
    return (
      <div
        className="w-full aspect-video rounded-2xl flex flex-col items-center justify-center text-center p-6"
        style={{ backgroundColor: '#05070b', border: `1px solid ${themeHairline(theme)}` }}
      >
        <Tv className="w-10 h-10 mb-2" style={{ color: theme.muted }} />
        <p className="text-sm font-semibold">Selecione um canal ou filme à esquerda</p>
        <p className="text-xs mt-1" style={{ color: theme.muted }}>
          O vídeo reproduz automaticamente aqui ao lado.
        </p>
      </div>
    );
  }

  return (
    <div
      className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black group"
      style={{ border: `1px solid ${themeHairline(theme, true)}` }}
    >
      <video
        ref={videoRef}
        playsInline
        autoPlay
        muted={muted}
        className="w-full h-full object-contain bg-black"
      />

      {loading && !errMsg && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 backdrop-blur-[2px]">
          <RefreshCw className="w-7 h-7 animate-spin mb-2" style={{ color: theme.accent }} />
          <span className="text-xs font-semibold text-white/90">Sintonizando {channel.name}...</span>
        </div>
      )}

      {errMsg && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 p-6 text-center">
          <p className="text-sm font-semibold text-white mb-3">{errMsg}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"
              style={tvPanelStyle(theme, true)}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Recarregar
            </button>
            <button
              type="button"
              data-tv-focusable="true"
              onClick={onExpandFullscreen}
              className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
              style={{
                backgroundColor: theme.accent,
                color: theme.isLight ? '#ffffff' : '#080b0d',
              }}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Abrir Tela Cheia
            </button>
          </div>
        </div>
      )}

      {/* Subtle corner controls on hover/focus */}
      <div className="absolute top-3 right-3 flex items-center gap-2">
        <button
          type="button"
          data-tv-focusable="true"
          onClick={() => setMuted((m) => !m)}
          className="p-2 rounded-xl bg-black/65 text-white hover:bg-black/85 transition-colors"
          title={muted ? 'Ativar som' : 'Silenciar'}
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <button
          type="button"
          data-tv-focusable="true"
          onClick={() => setReloadNonce((n) => n + 1)}
          className="p-2 rounded-xl bg-black/65 text-white hover:bg-black/85 transition-colors"
          title="Recarregar sinal"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
        <button
          type="button"
          data-tv-focusable="true"
          onClick={onExpandFullscreen}
          className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
          style={{
            backgroundColor: theme.accent,
            color: theme.isLight ? '#ffffff' : '#080b0d',
          }}
        >
          <Maximize2 className="w-3.5 h-3.5" />
          Tela Cheia
        </button>
      </div>
    </div>
  );
};

export const TvIptvView: React.FC<TvIptvViewProps> = ({
  theme,
  adultUnlocked,
  privateListLocked = false,
  onVerifyPrivatePin,
  initialSource,
  initialCategoryHint,
  onPlayChannel,
  notify,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const sources = useMemo(
    () =>
      adultUnlocked
        ? [...BASE_SOURCES, { key: 'adult18' as IptvSourceKey, label: '+18' }]
        : BASE_SOURCES,
    [adultUnlocked]
  );

  const [source, setSource] = useState<IptvSourceKey>(initialSource ?? 'canais');

  useEffect(() => {
    if (initialSource) setSource(initialSource);
  }, [initialSource]);

  const [adultProvider, setAdultProvider] = useState<'pornhub' | 'xvideos'>('pornhub');
  const effectiveSource: IptvSourceKey =
    source === 'adult18' && adultProvider === 'xvideos' ? 'xvideos' : source;

  const [categories, setCategories] = useState<IptvCategory[]>([]);
  const [userPlaylists, setUserPlaylists] = useState<UserPlaylistSource[]>([]);
  const [selectedCat, setSelectedCat] = useState<IptvCategory | null>(null);
  const [showAzCategories, setShowAzCategories] = useState(false);
  const [items, setItems] = useState<IptvChannel[]>([]);
  const [catLoading, setCatLoading] = useState(false);
  const [itemsLoading, setItemsLoading] = useState(false);

  // Collapsible search modal/bar triggered ONLY by button (no permanent bar cluttering TV UI)
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(80);

  // Active item playing/previewed in the side-by-side player
  const [previewItem, setPreviewItem] = useState<IptvChannel | null>(null);
  const [epgGuide, setEpgGuide] = useState<EpgChannelGuide | null>(null);

  // Series episode drawer
  const [activeSeries, setActiveSeries] = useState<IptvChannel | null>(null);
  const [episodes, setEpisodes] = useState<IptvChannel[]>([]);
  const [episodesLoading, setEpisodesLoading] = useState(false);
  const [selectedSeason, setSelectedSeason] = useState<number>(1);

  // Add user M3U URL form
  const [showAddUrl, setShowAddUrl] = useState(false);
  const [urlName, setUrlName] = useState('');
  const [urlValue, setUrlValue] = useState('');
  const [savingUrl, setSavingUrl] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!adultUnlocked && source === 'adult18') {
      setSource('canais');
    }
  }, [adultUnlocked, source]);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  const loadCategories = useCallback(
    async (src: IptvSourceKey, refresh = false) => {
      setCatLoading(true);
      setActiveSeries(null);
      setEpisodes([]);
      setQuery('');
      setSearchOpen(false);
      setShowAzCategories(false);
      try {
        const res = await fetch(
          `/api/iptv/categories?source=${encodeURIComponent(src)}${refresh ? '&refresh=1' : ''}`
        );
        const data = (await res.json()) as {
          categories?: IptvCategory[];
          userPlaylists?: UserPlaylistSource[];
        };
        const list = Array.isArray(data.categories) ? data.categories : [];
        setCategories(list);
        setUserPlaylists(Array.isArray(data.userPlaylists) ? data.userPlaylists : []);
        if (list.length > 0) {
          const hint = initialCategoryHint?.trim().toLowerCase();
          const hinted = hint
            ? list.find(
                (c) =>
                  c.name.toLowerCase().includes(hint) ||
                  c.id.toLowerCase().includes(hint)
              )
            : undefined;
          // For TV channels, prefer first specific category or "Todos os canais"
          setSelectedCat(hinted ?? list[0]);
        } else {
          setSelectedCat(null);
          setItems([]);
          setPreviewItem(null);
        }
      } catch {
        setCategories([]);
        notify('Não foi possível carregar categorias IPTV agora.');
      } finally {
        setCatLoading(false);
      }
    },
    [initialCategoryHint, notify]
  );

  useEffect(() => {
    void loadCategories(effectiveSource, false);
  }, [effectiveSource, loadCategories]);

  const loadItems = useCallback(
    async (src: IptvSourceKey, cat: IptvCategory, refresh = false) => {
      setItemsLoading(true);
      setVisibleLimit(80);
      try {
        const res = await fetch(
          `/api/iptv/items?source=${encodeURIComponent(src)}&category=${encodeURIComponent(cat.id)}${
            refresh ? '&refresh=1' : ''
          }`
        );
        const data = (await res.json()) as { items?: IptvChannel[] };
        const list = Array.isArray(data.items) ? data.items : [];
        setItems(list);
        // Auto-select first channel/movie for the side-by-side preview player
        setPreviewItem((prev) => {
          if (prev && list.some((it) => it.url === prev.url && it.name === prev.name)) {
            return prev;
          }
          return list[0] ?? null;
        });
      } catch {
        setItems([]);
      } finally {
        setItemsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (selectedCat) {
      void loadItems(effectiveSource, selectedCat, false);
    }
  }, [effectiveSource, selectedCat, loadItems]);

  // Fetch EPG schedule when active live channel changes
  useEffect(() => {
    if (effectiveSource !== 'canais' || !previewItem) {
      setEpgGuide(null);
      return;
    }
    let cancelled = false;
    fetch(
      `/api/iptv/epg?channel=${encodeURIComponent(previewItem.name)}&tvgId=${encodeURIComponent(
        previewItem.id || ''
      )}`
    )
      .then((r) => r.json())
      .then((d: EpgChannelGuide) => {
        if (!cancelled) setEpgGuide(d);
      })
      .catch(() => {
        if (!cancelled) setEpgGuide(null);
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveSource, previewItem]);

  const openSeries = useCallback(
    async (show: IptvChannel) => {
      setActiveSeries(show);
      setEpisodesLoading(true);
      try {
        const params = new URLSearchParams({
          title: show.name,
          letter: show.letter || '',
          shard: show.shard || '',
        });
        const res = await fetch(`/api/iptv/episodes?${params.toString()}`);
        const data = (await res.json()) as { episodes?: IptvChannel[] };
        const list = Array.isArray(data.episodes) ? data.episodes : [];
        setEpisodes(list);
        const firstSeason = list[0]?.season ?? 1;
        setSelectedSeason(firstSeason);
      } catch {
        setEpisodes([]);
        notify('Não foi possível carregar episódios desta série.');
      } finally {
        setEpisodesLoading(false);
      }
    },
    [notify]
  );

  const expandFullscreen = useCallback(
    async (item: IptvChannel) => {
      if (item.mediaType === 'series-show' || (effectiveSource === 'series' && !item.url)) {
        await openSeries(item);
        return;
      }
      if (effectiveSource === 'adult18' || effectiveSource === 'xvideos') {
        try {
          const res = await fetch(
            `/api/iptv/adult/resolve?provider=${encodeURIComponent(
              effectiveSource === 'xvideos' ? 'xvideos' : 'pornhub'
            )}&id=${encodeURIComponent(item.id)}&url=${encodeURIComponent(item.url)}`
          );
          const data = (await res.json()) as { streamUrl?: string; fallbackUrls?: string[] };
          if (data.streamUrl) {
            onPlayChannel(
              { ...item, url: data.streamUrl, fallbackUrls: data.fallbackUrls },
              'IPTV +18'
            );
            return;
          }
        } catch {
          // fallback to item.url
        }
      }
      const label =
        effectiveSource === 'canais'
          ? 'TV ao Vivo'
          : effectiveSource === 'filmes'
          ? 'Filmes'
          : effectiveSource === 'series'
          ? 'Séries'
          : 'Minhas Listas';
      onPlayChannel(item, label, items);
    },
    [effectiveSource, openSeries, onPlayChannel, items]
  );

  // First click plays/previews in side-by-side player; second click on same item expands fullscreen
  const handleItemActivate = useCallback(
    async (item: IptvChannel) => {
      if (item.mediaType === 'series-show' || (effectiveSource === 'series' && !item.url)) {
        await openSeries(item);
        return;
      }
      if (effectiveSource === 'adult18' || effectiveSource === 'xvideos') {
        await expandFullscreen(item);
        return;
      }
      const isAlreadyActive =
        previewItem && previewItem.name === item.name && previewItem.url === item.url;
      if (isAlreadyActive) {
        await expandFullscreen(item);
      } else {
        setPreviewItem(item);
      }
    },
    [effectiveSource, openSeries, expandFullscreen, previewItem]
  );

  const handleAddUserUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = urlValue.trim();
    if (!cleaned) return;
    setSavingUrl(true);
    try {
      const res = await fetch('/api/iptv/user/url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: urlName.trim() || 'Minha Lista TV', url: cleaned }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (data.ok) {
        setUrlName('');
        setUrlValue('');
        setShowAddUrl(false);
        notify('Lista IPTV adicionada com sucesso.');
        await loadCategories('usuario', true);
      } else {
        notify(data.error || 'Não foi possível salvar a URL.');
      }
    } catch {
      notify('Erro ao salvar link M3U.');
    } finally {
      setSavingUrl(false);
    }
  };

  const handleUploadPlaylist = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      const res = await fetch('/api/iptv/user/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: file.name, content }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (data.ok) {
        notify(`Lista "${file.name}" importada.`);
        await loadCategories('usuario', true);
      } else {
        notify(data.error || 'Falha ao importar arquivo.');
      }
    } catch {
      notify('Falha ao ler arquivo M3U.');
    } finally {
      e.target.value = '';
    }
  };

  const handleDeletePlaylist = async (pl: UserPlaylistSource) => {
    try {
      await fetch('/api/iptv/user', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: pl.kind, target: pl.target }),
      });
      notify(`Lista "${pl.name}" removida.`);
      await loadCategories('usuario', true);
    } catch {
      notify('Não foi possível remover a lista.');
    }
  };

  // Separate primary categories (Destaques + Categorias + Gêneros) from A-Z index for Movies/Series
  const primaryCategories = useMemo(() => {
    if (effectiveSource === 'filmes' || effectiveSource === 'series') {
      const nonAz = categories.filter((c) => !c.id.startsWith('az:'));
      return nonAz.length > 0 ? nonAz : categories;
    }
    return categories;
  }, [categories, effectiveSource]);

  const azCategories = useMemo(() => {
    if (effectiveSource === 'filmes' || effectiveSource === 'series') {
      return categories.filter((c) => c.id.startsWith('az:'));
    }
    return [];
  }, [categories, effectiveSource]);

  const visibleCategories = showAzCategories && azCategories.length > 0 ? azCategories : primaryCategories;

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) => it.name.toLowerCase().includes(q) || (it.group || '').toLowerCase().includes(q)
    );
  }, [items, query]);

  const activeItemIndex = useMemo(() => {
    if (!previewItem) return 0;
    const idx = filteredItems.findIndex(
      (it) => it.name === previewItem.name && it.url === previewItem.url
    );
    return idx >= 0 ? idx + 1 : 0;
  }, [filteredItems, previewItem]);

  const seasons = useMemo(() => {
    const set = new Set<number>();
    for (const ep of episodes) set.add(ep.season || 1);
    return Array.from(set).sort((a, b) => a - b);
  }, [episodes]);

  const seasonEpisodes = useMemo(
    () => episodes.filter((ep) => (ep.season || 1) === selectedSeason),
    [episodes, selectedSeason]
  );

  const isVodMode = effectiveSource === 'filmes' || effectiveSource === 'series';

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Compact Top Bar: Search Button + Source Tabs (no bulky permanent input field) */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 pb-3.5 mb-4"
        style={{ borderBottom: `1px solid ${themeHairline(theme)}` }}
      >
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => setSearchOpen((v) => !v)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            style={{
              backgroundColor: searchOpen || query ? theme.accent : theme.panel,
              color:
                searchOpen || query
                  ? theme.isLight
                    ? '#ffffff'
                    : '#080b0d'
                  : theme.text,
              border: `1px solid ${themeHairline(theme)}`,
            }}
            title="Buscar canal, filme ou série"
          >
            <Search className="w-4 h-4" />
            <span>{query ? `Busca: ${query}` : 'Buscar'}</span>
          </button>

          <div
            className="flex items-center gap-1 p-1 rounded-xl"
            style={{ backgroundColor: theme.panel, border: `1px solid ${themeHairline(theme)}` }}
          >
            {sources.map((s) => {
              const active = source === s.key;
              return (
                <button
                  key={s.key}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => setSource(s.key)}
                  className="px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                  style={{
                    backgroundColor: active ? theme.accent : 'transparent',
                    color: active ? (theme.isLight ? '#ffffff' : '#080b0d') : theme.muted,
                  }}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {source === 'adult18' && (
            <div
              className="flex items-center gap-1 p-1 rounded-lg"
              style={{ backgroundColor: theme.panel, border: `1px solid ${themeHairline(theme)}` }}
            >
              {(['pornhub', 'xvideos'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => setAdultProvider(p)}
                  className="px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: adultProvider === p ? theme.elevated : 'transparent',
                    color: adultProvider === p ? theme.text : theme.muted,
                  }}
                >
                  {p === 'pornhub' ? 'PornHub' : 'XVideos'}
                </button>
              ))}
            </div>
          )}

          {source === 'usuario' && (
            <>
              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => setShowAddUrl((v) => !v)}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.isLight ? '#ffffff' : '#080b0d',
                }}
              >
                <Link2 className="w-3.5 h-3.5" />
                Adicionar M3U
              </button>
              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0"
                style={tvPanelStyle(theme, true)}
              >
                <Upload className="w-3.5 h-3.5" />
                Arquivo
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".m3u,.m3u8,.txt"
                onChange={handleUploadPlaylist}
                className="hidden"
              />
            </>
          )}

          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => void loadCategories(effectiveSource, true)}
            className="p-2 rounded-xl transition-colors shrink-0"
            style={tvPanelStyle(theme)}
            title="Atualizar catálogo"
          >
            <RefreshCw className={`w-4 h-4 ${catLoading || itemsLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Collapsible Search Drawer (ONLY shown when user clicks Buscar) */}
      {searchOpen && (
        <div
          className="mb-4 px-4 py-2.5 rounded-xl flex items-center gap-3"
          style={tvPanelStyle(theme, true)}
        >
          <Search className="w-4 h-4 shrink-0" style={{ color: theme.accent }} />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setSearchOpen(false);
              }
            }}
            placeholder={
              effectiveSource === 'canais'
                ? 'Digite o nome do canal...'
                : effectiveSource === 'filmes'
                ? 'Digite o nome do filme...'
                : 'Filtrar lista...'
            }
            className="bg-transparent outline-none text-sm flex-1"
            style={{ color: theme.text }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold"
              style={{ backgroundColor: theme.elevated, color: theme.muted }}
            >
              Limpar
            </button>
          )}
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="p-1.5 rounded-lg"
            style={{ backgroundColor: theme.elevated, color: theme.text }}
            title="Fechar busca"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Add User URL inline form */}
      {source === 'usuario' && showAddUrl && (
        <form
          onSubmit={handleAddUserUrl}
          className="mb-4 p-4 rounded-xl flex flex-wrap items-center gap-3"
          style={tvPanelStyle(theme, true)}
        >
          <input
            type="text"
            value={urlName}
            onChange={(e) => setUrlName(e.target.value)}
            placeholder="Nome da lista (ex: TV Sala)"
            className="px-3.5 py-2 rounded-lg text-sm outline-none w-52"
            style={{ backgroundColor: theme.bg, color: theme.text, border: `1px solid ${themeHairline(theme)}` }}
          />
          <input
            type="url"
            required
            value={urlValue}
            onChange={(e) => setUrlValue(e.target.value)}
            placeholder="https://exemplo.com/minha-lista.m3u8"
            className="px-3.5 py-2 rounded-lg text-sm outline-none flex-1 min-w-[240px]"
            style={{ backgroundColor: theme.bg, color: theme.text, border: `1px solid ${themeHairline(theme)}` }}
          />
          <button
            type="submit"
            disabled={savingUrl}
            className="px-5 py-2 rounded-lg text-sm font-bold whitespace-nowrap"
            style={{ backgroundColor: theme.accent, color: theme.isLight ? '#ffffff' : '#080b0d' }}
          >
            {savingUrl ? 'Salvando...' : 'Salvar Lista'}
          </button>
        </form>
      )}

      {/* Private List 4-Digit Parental PIN Gate */}
      {source === 'usuario' && privateListLocked && onVerifyPrivatePin ? (
        <div
          className="flex-1 rounded-2xl p-8 flex flex-col items-center justify-center text-center"
          style={tvPanelStyle(theme)}
        >
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
            style={{ backgroundColor: rgbToRgba(theme.accent, 0.16) }}
          >
            <Lock className="w-8 h-8" style={{ color: theme.accent }} />
          </div>
          <h3 className="text-xl font-bold">Minhas Listas Protegidas por PIN</h3>
          <p className="text-sm mt-1.5 max-w-md mb-6" style={{ color: theme.muted }}>
            Digite o PIN parental de 4 dígitos configurado em Ajustes para liberar suas listas privadas.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (onVerifyPrivatePin(pinInput)) {
                setPinInput('');
                setPinError(false);
                notify('Minhas Listas desbloqueadas nesta sessão.');
              } else {
                setPinError(true);
                setPinInput('');
              }
            }}
            className="flex items-center gap-3"
          >
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                setPinError(false);
              }}
              placeholder="••••"
              className="w-36 px-4 py-3 rounded-xl text-center text-xl font-bold tracking-[0.4em] outline-none tabular-nums"
              style={{
                backgroundColor: theme.bg,
                color: theme.text,
                border: `1px solid ${pinError ? '#ef4444' : themeHairline(theme, true)}`,
              }}
              autoFocus
            />
            <button
              type="submit"
              disabled={pinInput.length !== 4}
              className="px-6 py-3 rounded-xl text-sm font-bold disabled:opacity-50"
              style={{
                backgroundColor: theme.accent,
                color: theme.isLight ? '#ffffff' : '#080b0d',
              }}
            >
              Desbloquear
            </button>
          </form>
          {pinError && (
            <p className="text-xs font-semibold text-red-400 mt-3">
              PIN incorreto. Tente novamente.
            </p>
          )}
        </div>
      ) : activeSeries ? (
        /* Series Episodes Drawer */
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-4 min-w-0">
              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => setActiveSeries(null)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold shrink-0"
                style={tvPanelStyle(theme, true)}
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar às Séries
              </button>
              <div className="min-w-0">
                <h2 className="text-2xl font-bold truncate">{activeSeries.name}</h2>
                <p className="text-sm" style={{ color: theme.muted }}>
                  {seasons.length} temporada(s) · {episodes.length} episódios disponíveis
                </p>
              </div>
            </div>

            {seasons.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {seasons.map((s) => (
                  <button
                    key={s}
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => setSelectedSeason(s)}
                    className="px-3.5 py-1.5 rounded-lg text-sm font-semibold tabular-nums whitespace-nowrap"
                    style={{
                      backgroundColor: selectedSeason === s ? theme.accent : theme.panel,
                      color:
                        selectedSeason === s
                          ? theme.isLight
                            ? '#ffffff'
                            : '#080b0d'
                          : theme.muted,
                    }}
                  >
                    T{s}
                  </button>
                ))}
              </div>
            )}
          </div>

          {episodesLoading ? (
            <div className="py-16 text-center text-sm" style={{ color: theme.muted }}>
              Carregando temporadas e episódios...
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 overflow-y-auto kp-scroll pr-2">
              {seasonEpisodes.map((ep, idx) => (
                <button
                  key={`${ep.id}-${idx}`}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => onPlayChannel(ep, `${activeSeries.name} · T${ep.season || 1}`)}
                  className="text-left p-4 rounded-xl transition-transform hover:scale-[1.01] flex items-center justify-between gap-4"
                  style={tvCardStyle(theme, false)}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold tabular-nums" style={{ color: theme.accent }}>
                      Temporada {ep.season || 1} · Episódio {ep.episode || idx + 1}
                    </div>
                    <div className="text-base font-semibold truncate mt-0.5">{ep.name}</div>
                  </div>
                  <Play className="w-5 h-5 shrink-0" style={{ color: theme.accent }} />
                </button>
              ))}
            </div>
          )}
        </div>
      ) : isVodMode ? (
        /* MOVIES & SERIES VIEW: Categorized by real Genres/Destaques + Side Preview/Player */
        <div className="flex-1 min-h-0 flex flex-col gap-4">
          {/* Category Strip for Movies & Series */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 kp-scroll">
            {catLoading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="h-9 w-24 rounded-xl animate-pulse shrink-0"
                  style={{ backgroundColor: theme.panel }}
                />
              ))
            ) : (
              <>
                {visibleCategories.map((cat) => {
                  const active = selectedCat?.id === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => setSelectedCat(cat)}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5"
                      style={{
                        backgroundColor: active ? theme.accent : theme.panel,
                        color: active ? (theme.isLight ? '#ffffff' : '#080b0d') : theme.text,
                        border: `1px solid ${active ? theme.accent : themeHairline(theme)}`,
                      }}
                    >
                      <span>{cat.name}</span>
                      {cat.count > 0 && (
                        <span
                          className="tabular-nums opacity-75 text-[11px]"
                          style={{ color: active ? 'inherit' : theme.muted }}
                        >
                          {cat.count}
                        </span>
                      )}
                    </button>
                  );
                })}
                {azCategories.length > 0 && (
                  <button
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => setShowAzCategories((v) => !v)}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                    style={tvPanelStyle(theme, true)}
                  >
                    {showAzCategories ? 'Ver Gêneros' : 'Índice A–Z'}
                  </button>
                )}
              </>
            )}
          </div>

          {/* Split Movies Grid + Side Player/Preview */}
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 xl:col-span-8 min-h-0 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-bold truncate">
                  {selectedCat?.name || (effectiveSource === 'filmes' ? 'Filmes' : 'Séries')}
                </h2>
                <span className="text-xs font-semibold tabular-nums" style={{ color: theme.muted }}>
                  {filteredItems.length} títulos
                </span>
              </div>

              {itemsLoading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div
                      key={i}
                      className="aspect-[2/3] rounded-xl animate-pulse"
                      style={{ backgroundColor: theme.panel }}
                    />
                  ))}
                </div>
              ) : filteredItems.length === 0 ? (
                <div
                  className="flex-1 rounded-2xl flex flex-col items-center justify-center p-10 text-center"
                  style={tvPanelStyle(theme)}
                >
                  <FolderPlus className="w-10 h-10 mb-3" style={{ color: theme.muted }} />
                  <p className="text-base font-semibold">Nenhum título nesta categoria</p>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto kp-scroll pr-2">
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {filteredItems.slice(0, visibleLimit).map((item, idx) => {
                      const isSelected =
                        previewItem?.name === item.name && previewItem?.url === item.url;
                      return (
                        <button
                          key={`${item.id || item.name}-${idx}`}
                          type="button"
                          data-tv-focusable="true"
                          onClick={() => void handleItemActivate(item)}
                          className="group text-left rounded-xl overflow-hidden transition-transform duration-150 hover:scale-[1.02] flex flex-col"
                          style={{
                            ...tvCardStyle(theme, isSelected),
                            border: isSelected
                              ? `2px solid ${theme.accent}`
                              : `1px solid ${themeHairline(theme)}`,
                          }}
                        >
                          <div
                            className="relative w-full aspect-[2/3] flex items-center justify-center overflow-hidden"
                            style={{ backgroundColor: theme.elevated }}
                          >
                            {item.logo ? (
                              <img
                                src={item.logo}
                                alt={item.name}
                                referrerPolicy="no-referrer"
                                loading="lazy"
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                                }}
                              />
                            ) : effectiveSource === 'filmes' ? (
                              <Film className="w-8 h-8" style={{ color: theme.muted }} />
                            ) : (
                              <Layers className="w-8 h-8" style={{ color: theme.muted }} />
                            )}
                            {item.year && (
                              <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md text-[11px] font-bold bg-black/75 text-white tabular-nums">
                                {item.year}
                              </span>
                            )}
                          </div>
                          <div className="p-2.5">
                            <div className="text-xs font-bold leading-snug line-clamp-2">
                              {item.name}
                            </div>
                            <div className="text-[11px] mt-0.5 truncate" style={{ color: theme.muted }}>
                              {item.group || selectedCat?.name || 'Catálogo'}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {filteredItems.length > visibleLimit && (
                    <div className="py-5 text-center">
                      <button
                        type="button"
                        data-tv-focusable="true"
                        onClick={() => setVisibleLimit((n) => n + 80)}
                        className="px-5 py-2 rounded-xl text-xs font-semibold"
                        style={tvPanelStyle(theme, true)}
                      >
                        Carregar mais ({filteredItems.length - visibleLimit} restantes)
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Side Live Player / Preview Panel for Movies & Series */}
            <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-3.5 min-h-0">
              {effectiveSource === 'filmes' ? (
                <SideLivePlayer
                  theme={theme}
                  channel={previewItem}
                  isLive={false}
                  onExpandFullscreen={() => {
                    if (previewItem) void expandFullscreen(previewItem);
                  }}
                />
              ) : (
                <div
                  className="w-full aspect-video rounded-2xl overflow-hidden flex items-center justify-center relative"
                  style={{ backgroundColor: '#05070b', border: `1px solid ${themeHairline(theme)}` }}
                >
                  {previewItem?.logo ? (
                    <img
                      src={previewItem.logo}
                      alt={previewItem.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <Layers className="w-10 h-10" style={{ color: theme.muted }} />
                  )}
                </div>
              )}

              {previewItem && (
                <div className="p-4 rounded-2xl flex flex-col gap-3" style={tvPanelStyle(theme, true)}>
                  <div>
                    <div className="text-xs font-semibold" style={{ color: theme.accent }}>
                      {previewItem.group || selectedCat?.name}
                      {previewItem.year ? ` · ${previewItem.year}` : ''}
                    </div>
                    <h3 className="text-lg font-bold mt-1 leading-tight">{previewItem.name}</h3>
                    {previewItem.id && (
                      <p className="text-xs mt-1" style={{ color: theme.muted }}>
                        {previewItem.id}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => void expandFullscreen(previewItem)}
                    className="w-full py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2"
                    style={{
                      backgroundColor: theme.accent,
                      color: theme.isLight ? '#ffffff' : '#080b0d',
                    }}
                  >
                    <Play className="w-4 h-4 fill-current" />
                    {effectiveSource === 'series' ? 'Ver Temporadas e Episódios' : 'Assistir em Tela Cheia'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* LIVE TV & USER PLAYLISTS: Split-Screen Matching TV Photo (Left: Categories + Numbered Channel List, Right: Live Video Player + EPG Card) */
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Pane (~40%): Header + Horizontal Category Chips + Vertical Numbered Channels */}
          <section className="lg:col-span-5 xl:col-span-5 min-h-0 flex flex-col">
            <div className="flex items-baseline justify-between mb-2.5 px-1">
              <h2 className="text-xl font-bold">
                {source === 'usuario' ? 'Minhas Listas' : 'Canais'}
              </h2>
              <span className="text-xs font-semibold tabular-nums" style={{ color: theme.accent }}>
                {activeItemIndex > 0 ? `${activeItemIndex} / ` : ''}
                {filteredItems.length}
              </span>
            </div>

            {source === 'usuario' && userPlaylists.length > 0 && (
              <div className="mb-2.5 flex items-center gap-2 overflow-x-auto pb-1">
                {userPlaylists.map((pl) => (
                  <div
                    key={`${pl.kind}-${pl.target}`}
                    className="flex items-center gap-2 px-2.5 py-1 rounded-lg text-xs shrink-0"
                    style={{ backgroundColor: theme.elevated }}
                  >
                    <span className="font-medium max-w-[140px] truncate">{pl.name}</span>
                    <button
                      type="button"
                      onClick={() => void handleDeletePlaylist(pl)}
                      className="text-red-400 hover:text-red-300"
                      title="Remover lista"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Horizontal TV Category Selector right under "Canais" (matches photo) */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2.5 mb-2 kp-scroll">
              {catLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-8 w-24 rounded-full animate-pulse shrink-0"
                    style={{ backgroundColor: theme.panel }}
                  />
                ))
              ) : (
                categories.map((cat) => {
                  const active = selectedCat?.id === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => setSelectedCat(cat)}
                      className="px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                      style={{
                        backgroundColor: active ? rgbToRgba(theme.accent, 0.22) : theme.panel,
                        color: active ? theme.text : theme.muted,
                        border: active
                          ? `1.5px solid ${theme.accent}`
                          : `1px solid ${themeHairline(theme)}`,
                      }}
                    >
                      {cat.name}
                    </button>
                  );
                })
              )}
            </div>

            {/* Vertical Numbered Channel List */}
            <div className="flex-1 min-h-0 overflow-y-auto kp-scroll pr-1.5 space-y-1.5">
              {itemsLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-16 rounded-xl animate-pulse"
                    style={{ backgroundColor: theme.panel }}
                  />
                ))
              ) : filteredItems.length === 0 ? (
                <div
                  className="rounded-2xl p-8 text-center"
                  style={tvPanelStyle(theme)}
                >
                  <FolderPlus className="w-9 h-9 mx-auto mb-2" style={{ color: theme.muted }} />
                  <p className="text-sm font-semibold">Nenhum canal encontrado</p>
                  <p className="text-xs mt-1" style={{ color: theme.muted }}>
                    Troque a categoria acima ou adicione uma lista M3U.
                  </p>
                </div>
              ) : (
                <>
                  {filteredItems.slice(0, visibleLimit).map((item, idx) => {
                    const isActive =
                      previewItem?.name === item.name && previewItem?.url === item.url;
                    return (
                      <button
                        key={`${item.id || item.name}-${idx}`}
                        type="button"
                        data-tv-focusable="true"
                        onClick={() => void handleItemActivate(item)}
                        className="w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-3 transition-all"
                        style={{
                          backgroundColor: isActive
                            ? rgbToRgba(theme.accent, 0.16)
                            : theme.panel,
                          border: isActive
                            ? `2px solid ${theme.accent}`
                            : `1px solid ${themeHairline(theme)}`,
                        }}
                      >
                        <span
                          className="w-7 text-right text-xs font-bold tabular-nums shrink-0"
                          style={{ color: isActive ? theme.accent : theme.muted }}
                        >
                          {idx + 1}
                        </span>
                        <div
                          className="w-10 h-10 rounded-lg shrink-0 flex items-center justify-center overflow-hidden"
                          style={{ backgroundColor: theme.elevated }}
                        >
                          {item.logo ? (
                            <img
                              src={item.logo}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              className="w-full h-full object-contain p-1"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <Tv className="w-4 h-4" style={{ color: theme.muted }} />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold truncate">{item.name}</div>
                          <div className="text-xs truncate mt-0.5" style={{ color: theme.muted }}>
                            {item.epgNow?.title || item.group || selectedCat?.name || 'Ao Vivo'}
                          </div>
                        </div>
                        {isActive && (
                          <span
                            className="text-[11px] font-bold px-2 py-0.5 rounded-md shrink-0"
                            style={{
                              backgroundColor: theme.accent,
                              color: theme.isLight ? '#ffffff' : '#080b0d',
                            }}
                          >
                            NO AR
                          </span>
                        )}
                      </button>
                    );
                  })}

                  {filteredItems.length > visibleLimit && (
                    <div className="py-3 text-center">
                      <button
                        type="button"
                        data-tv-focusable="true"
                        onClick={() => setVisibleLimit((n) => n + 80)}
                        className="px-4 py-2 rounded-xl text-xs font-semibold"
                        style={tvPanelStyle(theme, true)}
                      >
                        Carregar mais ({filteredItems.length - visibleLimit})
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="pt-2.5 text-[11px] px-1" style={{ color: theme.muted }}>
              1º clique reproduz ao lado · 2º clique abre em tela cheia
            </div>
          </section>

          {/* Right Pane (~60%): Live Side-by-Side Player + EPG Program Info Card */}
          <section className="lg:col-span-7 xl:col-span-7 min-h-0 flex flex-col gap-3.5">
            <SideLivePlayer
              theme={theme}
              channel={previewItem}
              isLive={true}
              onExpandFullscreen={() => {
                if (previewItem) void expandFullscreen(previewItem);
              }}
            />

            {previewItem && (
              <div
                className="p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                style={tvPanelStyle(theme, true)}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs font-bold" style={{ color: theme.accent }}>
                    {activeItemIndex > 0 && <span className="tabular-nums">{activeItemIndex}</span>}
                    <span className="truncate">{previewItem.name}</span>
                    {previewItem.group && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate opacity-80" style={{ color: theme.muted }}>
                          {previewItem.group}
                        </span>
                      </>
                    )}
                  </div>
                  <h3 className="text-xl font-bold truncate mt-1">
                    {epgGuide?.now?.title || previewItem.epgNow?.title || previewItem.name}
                  </h3>
                  {(epgGuide?.now?.startLabel || previewItem.epgNow?.startLabel) && (
                    <div className="text-xs font-medium mt-1 tabular-nums" style={{ color: theme.muted }}>
                      {(epgGuide?.now || previewItem.epgNow)?.startLabel} –{' '}
                      {(epgGuide?.now || previewItem.epgNow)?.stopLabel}
                    </div>
                  )}
                  {(epgGuide?.next || previewItem.epgNext) && (
                    <div className="text-xs mt-1 truncate" style={{ color: theme.muted }}>
                      A seguir: {(epgGuide?.next || previewItem.epgNext)?.title}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => void expandFullscreen(previewItem)}
                  className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold shrink-0 whitespace-nowrap"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.isLight ? '#ffffff' : '#080b0d',
                  }}
                >
                  <Maximize2 className="w-4 h-4" />
                  Tela Cheia
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
