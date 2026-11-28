import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Film,
  FolderPlus,
  Layers,
  Link2,
  Lock,
  Play,
  RefreshCw,
  Search,
  Trash2,
  Tv,
  Upload,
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
  { key: 'canais', label: 'Canais ao Vivo' },
  { key: 'filmes', label: 'Filmes' },
  { key: 'series', label: 'Séries' },
  { key: 'usuario', label: 'Minhas Listas' },
];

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
  const [items, setItems] = useState<IptvChannel[]>([]);
  const [catLoading, setCatLoading] = useState(false);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(80);

  // Series episode drawer
  const [activeSeries, setActiveSeries] = useState<IptvChannel | null>(null);
  const [episodes, setEpisodes] = useState<IptvChannel[]>([]);
  const [episodesLoading, setEpisodesLoading] = useState(false);
  const [selectedSeason, setSelectedSeason] = useState<number>(1);

  // Live EPG detail for hovered/focused live channel
  const [epgChannel, setEpgChannel] = useState<IptvChannel | null>(null);
  const [epgGuide, setEpgGuide] = useState<EpgChannelGuide | null>(null);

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

  const loadCategories = useCallback(
    async (src: IptvSourceKey, refresh = false) => {
      setCatLoading(true);
      setActiveSeries(null);
      setEpisodes([]);
      setQuery('');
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
          setSelectedCat(hinted ?? list[0]);
        } else {
          setSelectedCat(null);
          setItems([]);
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
        if (src === 'canais' && list.length > 0) {
          setEpgChannel(list[0]);
        }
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

  // Fetch EPG schedule when focused live channel changes
  useEffect(() => {
    if (effectiveSource !== 'canais' || !epgChannel) {
      setEpgGuide(null);
      return;
    }
    let cancelled = false;
    fetch(
      `/api/iptv/epg?channel=${encodeURIComponent(epgChannel.name)}&tvgId=${encodeURIComponent(
        epgChannel.id || ''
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
  }, [effectiveSource, epgChannel]);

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

  const handleItemClick = useCallback(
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
          ? 'Filmes IPTV'
          : effectiveSource === 'series'
          ? 'Séries IPTV'
          : 'Minhas Listas';
      onPlayChannel(item, label, items);
    },
    [effectiveSource, openSeries, onPlayChannel, items]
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

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) => it.name.toLowerCase().includes(q) || (it.group || '').toLowerCase().includes(q)
    );
  }, [items, query]);

  const seasons = useMemo(() => {
    const set = new Set<number>();
    for (const ep of episodes) set.add(ep.season || 1);
    return Array.from(set).sort((a, b) => a - b);
  }, [episodes]);

  const seasonEpisodes = useMemo(
    () => episodes.filter((ep) => (ep.season || 1) === selectedSeason),
    [episodes, selectedSeason]
  );

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Top IPTV Controls Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-5"
        style={{ borderBottom: `1px solid ${themeHairline(theme)}` }}
      >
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
                onClick={() => setSource(s.key)}
                className="px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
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

        <div className="flex items-center gap-3 flex-1 max-w-xl justify-end">
          {source === 'adult18' && (
            <div
              className="flex items-center gap-1 p-1 rounded-lg"
              style={{ backgroundColor: theme.panel, border: `1px solid ${themeHairline(theme)}` }}
            >
              {(['pornhub', 'xvideos'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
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

          <div
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl flex-1 max-w-xs"
            style={tvPanelStyle(theme)}
          >
            <Search className="w-4 h-4 shrink-0" style={{ color: theme.muted }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar canal, filme ou série..."
              className="bg-transparent outline-none text-sm w-full"
              style={{ color: theme.text }}
            />
          </div>

          {source === 'usuario' && (
            <>
              <button
                type="button"
                onClick={() => setShowAddUrl((v) => !v)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.isLight ? '#ffffff' : '#080b0d',
                }}
              >
                <Link2 className="w-4 h-4" />
                Adicionar Link M3U
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0"
                style={tvPanelStyle(theme, true)}
              >
                <Upload className="w-4 h-4" />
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
            onClick={() => void loadCategories(effectiveSource, true)}
            className="p-2.5 rounded-xl transition-colors shrink-0"
            style={tvPanelStyle(theme)}
            title="Atualizar catálogo IPTV"
          >
            <RefreshCw className={`w-4 h-4 ${catLoading || itemsLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Add User URL inline form */}
      {source === 'usuario' && showAddUrl && (
        <form
          onSubmit={handleAddUserUrl}
          className="mb-5 p-4 rounded-xl flex flex-wrap items-center gap-3"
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
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-4 min-w-0">
              <button
                type="button"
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
      ) : (
        /* Main 2-Pane TV IPTV Layout: Categories Rail + Channels Grid */
        <div className="flex-1 min-h-0 flex gap-6">
          {/* Categories Rail */}
          <aside
            className="w-64 shrink-0 flex flex-col min-h-0 rounded-2xl p-3 overflow-y-auto kp-scroll"
            style={tvPanelStyle(theme)}
          >
            <div className="px-2.5 py-1.5 text-xs font-semibold mb-1" style={{ color: theme.muted }}>
              Categorias ({categories.length})
            </div>

            {source === 'usuario' && userPlaylists.length > 0 && (
              <div className="mb-3 pb-3 space-y-1" style={{ borderBottom: `1px solid ${themeHairline(theme)}` }}>
                {userPlaylists.map((pl) => (
                  <div
                    key={`${pl.kind}-${pl.target}`}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs"
                    style={{ backgroundColor: theme.elevated }}
                  >
                    <span className="truncate font-medium">{pl.name}</span>
                    <button
                      type="button"
                      onClick={() => void handleDeletePlaylist(pl)}
                      className="p-1 rounded hover:bg-red-500/20 text-red-400 shrink-0"
                      title="Remover lista"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {catLoading ? (
              <div className="space-y-2 p-2">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-9 rounded-lg animate-pulse"
                    style={{ backgroundColor: theme.elevated }}
                  />
                ))}
              </div>
            ) : categories.length === 0 ? (
              <div className="p-4 text-sm text-center" style={{ color: theme.muted }}>
                {source === 'usuario'
                  ? 'Nenhuma lista personalizada ainda. Adicione uma URL .m3u8 acima.'
                  : 'Nenhuma categoria disponível.'}
              </div>
            ) : (
              <div className="space-y-1">
                {categories.map((cat) => {
                  const active = selectedCat?.id === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCat(cat)}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left text-sm transition-colors"
                      style={{
                        backgroundColor: active ? rgbToRgba(theme.accent, 0.16) : 'transparent',
                        color: active ? theme.text : theme.muted,
                        border: active
                          ? `1px solid ${rgbToRgba(theme.accent, 0.5)}`
                          : '1px solid transparent',
                      }}
                    >
                      <span className="truncate font-medium">{cat.name}</span>
                      <span className="text-xs tabular-nums shrink-0" style={{ color: theme.dim }}>
                        {cat.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Right Content: Live EPG Banner + Grid */}
          <div className="flex-1 min-w-0 flex flex-col min-h-0">
            {effectiveSource === 'canais' && epgChannel && (
              <div
                className="mb-4 p-4 rounded-2xl flex items-center justify-between gap-6"
                style={tvPanelStyle(theme, true)}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: theme.accent }}>
                    <span>Guia EPG ao Vivo</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate" style={{ color: theme.text }}>
                      {epgChannel.name}
                    </span>
                  </div>
                  <div className="text-base font-bold truncate mt-1">
                    {epgGuide?.now?.title || epgChannel.epgNow?.title || 'Programação contínua em exibição'}
                  </div>
                  {(epgGuide?.next || epgChannel.epgNext) && (
                    <div className="text-xs mt-0.5 truncate" style={{ color: theme.muted }}>
                      A seguir: {(epgGuide?.next || epgChannel.epgNext)?.startLabel}{' '}
                      {(epgGuide?.next || epgChannel.epgNext)?.title}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void handleItemClick(epgChannel)}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold shrink-0 whitespace-nowrap"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.isLight ? '#ffffff' : '#080b0d',
                  }}
                >
                  <Play className="w-4 h-4 fill-current" />
                  Assistir Agora
                </button>
              </div>
            )}

            {itemsLoading ? (
              <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-28 rounded-xl animate-pulse"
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
                <p className="text-base font-semibold">Nenhum item encontrado</p>
                <p className="text-sm mt-1" style={{ color: theme.muted }}>
                  Escolha outra categoria à esquerda ou adicione sua própria lista M3U.
                </p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto kp-scroll pr-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                  {filteredItems.slice(0, visibleLimit).map((item, idx) => {
                    const isEpgFocus = epgChannel?.name === item.name && effectiveSource === 'canais';
                    return (
                      <button
                        key={`${item.id || item.name}-${idx}`}
                        type="button"
                        onMouseEnter={() => {
                          if (effectiveSource === 'canais') setEpgChannel(item);
                        }}
                        onFocus={() => {
                          if (effectiveSource === 'canais') setEpgChannel(item);
                        }}
                        onClick={() => void handleItemClick(item)}
                        className="group text-left p-4 rounded-xl transition-transform duration-150 hover:scale-[1.015] focus-visible:outline-none flex flex-col justify-between gap-3"
                        style={tvCardStyle(theme, isEpgFocus)}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className="w-12 h-12 rounded-lg shrink-0 flex items-center justify-center overflow-hidden"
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
                            ) : effectiveSource === 'filmes' ? (
                              <Film className="w-5 h-5" style={{ color: theme.muted }} />
                            ) : effectiveSource === 'series' ? (
                              <Layers className="w-5 h-5" style={{ color: theme.muted }} />
                            ) : (
                              <Tv className="w-5 h-5" style={{ color: theme.muted }} />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-bold leading-snug line-clamp-2">
                              {item.name}
                            </div>
                            <div className="text-xs mt-1 truncate" style={{ color: theme.muted }}>
                              {item.group || selectedCat?.name || 'IPTV'}
                              {item.year ? ` · ${item.year}` : ''}
                            </div>
                          </div>
                        </div>

                        {item.epgNow && (
                          <div className="pt-2" style={{ borderTop: `1px solid ${themeHairline(theme)}` }}>
                            <div className="text-xs truncate" style={{ color: theme.muted }}>
                              {item.epgNow.startLabel} · {item.epgNow.title}
                            </div>
                            {typeof item.epgNow.progressPct === 'number' && (
                              <div
                                className="w-full h-1 rounded-full mt-1.5 overflow-hidden"
                                style={{ backgroundColor: rgbToRgba(theme.text, 0.12) }}
                              >
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${Math.min(100, Math.max(4, item.epgNow.progressPct))}%`,
                                    backgroundColor: theme.accent,
                                  }}
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {filteredItems.length > visibleLimit && (
                  <div className="py-6 text-center">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((n) => n + 80)}
                      className="px-6 py-2.5 rounded-xl text-sm font-semibold"
                      style={tvPanelStyle(theme, true)}
                    >
                      Carregar mais ({filteredItems.length - visibleLimit} restantes)
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
