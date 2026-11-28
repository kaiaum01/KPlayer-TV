import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ListVideo,
  Maximize2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Tv,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { KpTheme } from '../themes';
import type { EpgChannelGuide, IptvChannel, LanguageCode, VideoFit } from '../types';
import { formatTime } from '../utils/media';
import { rgbToRgba } from './TvMediaVisuals';

const FIT_LABELS = ['Conter', 'Preencher', 'Esticar'] as const;
const RATES = [0.75, 1.0, 1.25, 1.5, 2.0] as const;

export const VideoScreen: React.FC<{
  theme: KpTheme;
  lang: LanguageCode;
  title: string;
  subtitle?: string;
  src: string;
  fallbackUrls?: string[];
  isLive: boolean;
  fit: VideoFit;
  rate: number;
  paused: boolean;
  channels?: IptvChannel[];
  activeChannel?: IptvChannel | null;
  onSelectChannel?: (ch: IptvChannel) => void;
  onTogglePause: () => void;
  onCycleFit: () => void;
  onCycleRate: () => void;
  onBack: () => void;
  onEnded: () => void;
}> = ({
  theme,
  title,
  subtitle,
  src,
  fallbackUrls,
  isLive,
  fit,
  rate,
  paused,
  channels = [],
  activeChannel = null,
  onSelectChannel,
  onTogglePause,
  onCycleFit,
  onCycleRate,
  onBack,
  onEnded,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [curMs, setCurMs] = useState(0);
  const [durMs, setDurMs] = useState(0);
  const [muted, setMuted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [sourceIdx, setSourceIdx] = useState(0);
  const [retryCount, setRetryCount] = useState(0);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [osdVisible, setOsdVisible] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [epgGuide, setEpgGuide] = useState<EpgChannelGuide | null>(null);
  const hideTimer = useRef<number | null>(null);
  const retryTimer = useRef<number | null>(null);

  const candidates = useMemo(() => {
    const out: string[] = [];
    for (const u of [src, ...(fallbackUrls ?? [])]) {
      if (u && !out.includes(u)) out.push(u);
    }
    return out;
  }, [src, fallbackUrls]);

  const activeUrl = candidates[sourceIdx] ?? '';
  const canZap = isLive && channels.length > 1 && Boolean(onSelectChannel);

  const activeChannelIdx = useMemo(() => {
    if (!channels.length) return -1;
    if (activeChannel) {
      const byUrl = channels.findIndex((c) => c.url === activeChannel.url);
      if (byUrl >= 0) return byUrl;
    }
    return channels.findIndex((c) => c.url === src || c.name === title);
  }, [channels, activeChannel, src, title]);

  const stepChannel = useCallback(
    (delta: number) => {
      if (!canZap || !onSelectChannel) return;
      const base = activeChannelIdx >= 0 ? activeChannelIdx : 0;
      const next = (base + delta + channels.length) % channels.length;
      onSelectChannel(channels[next]);
    },
    [canZap, onSelectChannel, activeChannelIdx, channels]
  );

  useEffect(() => {
    setSourceIdx(0);
    setRetryCount(0);
    setCurMs(0);
    setDurMs(0);
    setErrMsg(null);
    setLoading(true);
    if (retryTimer.current) window.clearTimeout(retryTimer.current);
  }, [src, fallbackUrls]);

  // Fetch Live EPG Now / Next for Top OSD
  useEffect(() => {
    if (!isLive || !title) {
      setEpgGuide(null);
      return;
    }
    let cancelled = false;
    const chId = activeChannel?.id || '';
    fetch(
      `/api/iptv/epg?channel=${encodeURIComponent(title)}&id=${encodeURIComponent(chId)}`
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
  }, [isLive, title, activeChannel]);

  const bumpOsd = useCallback(() => {
    setOsdVisible(true);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    if (drawerOpen) return;
    hideTimer.current = window.setTimeout(() => {
      setOsdVisible(false);
    }, 3800);
  }, [drawerOpen]);

  useEffect(() => {
    bumpOsd();
    return () => {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    };
  }, [activeUrl, paused, drawerOpen, bumpOsd]);

  const handleManualReconnect = useCallback(() => {
    if (retryTimer.current) window.clearTimeout(retryTimer.current);
    setErrMsg(null);
    setLoading(true);
    setRetryCount(0);
    setSourceIdx(0);
    setReloadNonce((n) => n + 1);
    bumpOsd();
  }, [bumpOsd]);

  const advanceMirrorOrFail = useCallback(() => {
    if (sourceIdx + 1 < candidates.length) {
      setSourceIdx((prev) => prev + 1);
      return;
    }
    if (isLive && retryCount < 2) {
      const nextTry = retryCount + 1;
      setRetryCount(nextTry);
      setLoading(true);
      setErrMsg(`Reconectando transmissão (tentativa ${nextTry}/2)...`);
      if (retryTimer.current) window.clearTimeout(retryTimer.current);
      retryTimer.current = window.setTimeout(() => {
        setErrMsg(null);
        setSourceIdx(0);
        setReloadNonce((n) => n + 1);
      }, 1800);
      return;
    }
    setLoading(false);
    setErrMsg('Não foi possível reproduzir este canal ou vídeo no momento.');
  }, [sourceIdx, candidates.length, isLive, retryCount]);

  useEffect(() => {
    return () => {
      if (retryTimer.current) window.clearTimeout(retryTimer.current);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeUrl) return;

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

    if (isHls && Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: isLive,
        maxBufferLength: 24,
      });
      hls.loadSource(streamSrc);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setLoading(false);
        setRetryCount(0);
        video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_ev, data) => {
        if (data.fatal) {
          hls?.destroy();
          advanceMirrorOrFail();
        }
      });
    } else {
      video.src = streamSrc;
      video.play().catch(() => {});
    }

    return () => {
      if (hls) hls.destroy();
    };
  }, [activeUrl, isLive, reloadNonce, advanceMirrorOrFail]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (paused) video.pause();
    else video.play().catch(() => {});
  }, [paused]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = isLive ? 1 : rate;
  }, [rate, isLive]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = muted;
  }, [muted]);

  const seekDelta = useCallback(
    (deltaSec: number) => {
      const video = videoRef.current;
      if (!video || isLive) return;
      video.currentTime = Math.max(0, Math.min(video.duration || 0, video.currentTime + deltaSec));
      bumpOsd();
    },
    [isLive, bumpOsd]
  );

  // TV Remote keyboard shortcuts inside fullscreen video player
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      bumpOsd();
      if (e.key === 'Escape' || e.key === 'Backspace') {
        e.preventDefault();
        if (drawerOpen) setDrawerOpen(false);
        else onBack();
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'MediaPlayPause') {
        if (drawerOpen) return;
        e.preventDefault();
        onTogglePause();
      } else if (e.key === 'ArrowLeft') {
        if (drawerOpen) return;
        e.preventDefault();
        seekDelta(-10);
      } else if (e.key === 'ArrowRight') {
        if (drawerOpen) return;
        e.preventDefault();
        seekDelta(10);
      } else if (e.key === 'PageUp' && canZap) {
        e.preventDefault();
        stepChannel(1);
      } else if (e.key === 'PageDown' && canZap) {
        e.preventDefault();
        stepChannel(-1);
      } else if ((e.key === 'c' || e.key === 'C') && canZap) {
        e.preventDefault();
        setDrawerOpen((open) => !open);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleManualReconnect();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        onCycleFit();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setMuted((m) => !m);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    bumpOsd,
    drawerOpen,
    onBack,
    onTogglePause,
    seekDelta,
    canZap,
    stepChannel,
    handleManualReconnect,
    onCycleFit,
  ]);

  const objectFitClass =
    fit === 0 ? 'object-contain' : fit === 1 ? 'object-cover' : 'object-fill';

  const pct = durMs > 0 ? Math.min(100, (curMs / durMs) * 100) : 0;
  const epgNow = epgGuide?.now ?? activeChannel?.epgNow ?? null;
  const epgNext = epgGuide?.next ?? activeChannel?.epgNext ?? null;
  const epgPct = epgNow?.progressPct ?? 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black flex items-center justify-center select-none"
      onMouseMove={bumpOsd}
      onClick={bumpOsd}
    >
      <video
        ref={videoRef}
        className={`w-full h-full ${objectFitClass}`}
        playsInline
        onLoadedData={() => {
          setLoading(false);
          setErrMsg(null);
          setRetryCount(0);
        }}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          setCurMs(v.currentTime * 1000);
          if (Number.isFinite(v.duration) && v.duration > 0) {
            setDurMs(v.duration * 1000);
          }
        }}
        onEnded={onEnded}
        onError={advanceMirrorOrFail}
      />

      {loading && !errMsg && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="px-6 py-4 rounded-xl bg-black/75 border border-white/15 text-white text-base font-medium">
            Carregando transmissão na TV...
          </div>
        </div>
      )}

      {errMsg && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 p-8 text-center">
          <p className="text-xl font-semibold text-white mb-2">{errMsg}</p>
          <p className="text-sm text-zinc-400 mb-6 max-w-md">
            Streams públicos podem oscilar ou exigir outra fonte da lista.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleManualReconnect}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-sm text-black"
              style={{ backgroundColor: theme.accent }}
            >
              <RefreshCw className="w-4 h-4" />
              Reconectar agora
            </button>
            {canZap && (
              <button
                type="button"
                onClick={() => stepChannel(1)}
                className="px-5 py-2.5 rounded-lg font-semibold text-sm bg-white/15 text-white hover:bg-white/25 transition-colors"
              >
                Próximo canal (CH+)
              </button>
            )}
            <button
              type="button"
              onClick={onBack}
              className="px-5 py-2.5 rounded-lg font-semibold text-sm bg-white/15 text-white hover:bg-white/25 transition-colors"
            >
              Voltar ao catálogo
            </button>
          </div>
        </div>
      )}

      {/* Top TV OSD + Live EPG Strip */}
      <div
        className={`absolute top-0 inset-x-0 px-10 pt-8 pb-20 bg-gradient-to-b from-black/90 via-black/55 to-transparent transition-opacity duration-200 ${
          osdVisible || paused || drawerOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex items-start justify-between gap-6">
          <div className="flex items-start gap-4 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar (ESC)
            </button>
            <div className="min-w-0">
              <div className="text-2xl font-bold text-white truncate">{title}</div>
              <div className="flex items-center gap-2 text-sm text-zinc-300 mt-0.5">
                {isLive && (
                  <>
                    <span className="font-semibold" style={{ color: theme.accent }}>
                      AO VIVO
                    </span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                {subtitle && <span className="truncate">{subtitle}</span>}
                {candidates.length > 1 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Fonte {sourceIdx + 1}/{candidates.length}
                    </span>
                  </>
                )}
              </div>

              {isLive && epgNow && (
                <div className="mt-2.5 max-w-xl space-y-1">
                  <div className="flex items-center gap-2 text-xs text-zinc-200">
                    <span className="font-bold" style={{ color: theme.accent }}>
                      AGORA
                    </span>
                    <span className="font-semibold truncate">{epgNow.title}</span>
                    <span className="text-zinc-400 tabular-nums shrink-0">
                      {epgNow.startLabel}–{epgNow.stopLabel}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(4, Math.min(100, epgPct))}%`,
                        backgroundColor: theme.accent,
                      }}
                    />
                  </div>
                  {epgNext && (
                    <div className="text-[11px] text-zinc-400 truncate">
                      A seguir ({epgNext.startLabel}): {epgNext.title}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
            {canZap && (
              <>
                <button
                  type="button"
                  onClick={() => stepChannel(-1)}
                  className="flex items-center gap-1 px-3 py-2 rounded-lg bg-white/12 hover:bg-white/22 text-white text-sm font-semibold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  title="Canal anterior (PageDown)"
                >
                  <ChevronDown className="w-4 h-4" />
                  CH-
                </button>
                <button
                  type="button"
                  onClick={() => stepChannel(1)}
                  className="flex items-center gap-1 px-3 py-2 rounded-lg bg-white/12 hover:bg-white/22 text-white text-sm font-semibold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  title="Próximo canal (PageUp)"
                >
                  <ChevronUp className="w-4 h-4" />
                  CH+
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDrawerOpen((o) => !o);
                  }}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  style={{
                    backgroundColor: drawerOpen ? theme.accent : 'rgba(255,255,255,0.14)',
                    color: drawerOpen ? (theme.isLight ? '#ffffff' : '#080a0c') : '#ffffff',
                  }}
                  title="Abrir lista de zapping (C)"
                >
                  <ListVideo className="w-4 h-4" />
                  Canais
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleManualReconnect}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/12 hover:bg-white/22 text-white text-sm font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              title="Reconectar stream (R)"
            >
              <RefreshCw className="w-4 h-4" />
              Reconectar
            </button>

            <button
              type="button"
              onClick={onCycleFit}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/12 hover:bg-white/20 text-white text-sm font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Maximize2 className="w-4 h-4" />
              Tela: {FIT_LABELS[fit]}
            </button>
            {!isLive && (
              <button
                type="button"
                onClick={onCycleRate}
                className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/12 hover:bg-white/20 text-white text-sm font-medium tabular-nums whitespace-nowrap"
              >
                <SlidersHorizontal className="w-4 h-4" />
                {RATES.includes(rate as (typeof RATES)[number]) ? `${rate}x` : '1x'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="p-2.5 rounded-lg bg-white/12 hover:bg-white/20 text-white"
              aria-label={muted ? 'Ativar som' : 'Silenciar'}
            >
              {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Right Slide-Over Zapping Channel Drawer */}
      {drawerOpen && canZap && onSelectChannel && (
        <aside
          className="absolute top-0 right-0 bottom-0 w-80 sm:w-96 z-30 bg-black/92 backdrop-blur-xl border-l border-white/15 flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-5 py-4 border-b border-white/12 flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-white">Zapping Rápido</div>
              <div className="text-xs text-zinc-400 tabular-nums">
                {channels.length} canais na grade atual
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
              aria-label="Fechar lista de canais"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
            {channels.map((ch, idx) => {
              const isCurrent = idx === activeChannelIdx;
              return (
                <button
                  key={`${ch.id || ch.name}-${idx}`}
                  type="button"
                  onClick={() => {
                    onSelectChannel(ch);
                    setDrawerOpen(false);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl text-left flex items-center gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  style={{
                    backgroundColor: isCurrent
                      ? rgbToRgba(theme.accent, 0.22)
                      : 'rgba(255,255,255,0.05)',
                    border: isCurrent
                      ? `1px solid ${theme.accent}`
                      : '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <div className="w-9 h-9 rounded-lg bg-white/10 shrink-0 overflow-hidden flex items-center justify-center">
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
                    <div className="text-sm font-semibold text-white truncate">{ch.name}</div>
                    <div className="text-xs text-zinc-400 truncate">
                      {ch.epgNow?.title || ch.group || 'Ao vivo'}
                    </div>
                  </div>
                  {isCurrent && (
                    <span
                      className="text-[11px] font-bold shrink-0"
                      style={{ color: theme.accent }}
                    >
                      NO AR
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>
      )}

      {/* Bottom TV Controls Bar */}
      <div
        className={`absolute bottom-0 inset-x-0 px-10 pb-8 pt-16 bg-gradient-to-t from-black/90 via-black/55 to-transparent transition-opacity duration-200 ${
          osdVisible || paused ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {!isLive && (
          <div className="mb-4">
            <div
              className="w-full h-2 rounded-full bg-white/20 cursor-pointer overflow-hidden"
              onClick={(e) => {
                const video = videoRef.current;
                if (!video || !durMs) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                video.currentTime = (durMs / 1000) * ratio;
              }}
            >
              <div
                className="h-full rounded-full transition-all duration-150"
                style={{ width: `${pct}%`, backgroundColor: theme.accent }}
              />
            </div>
            <div className="flex justify-between text-xs text-zinc-300 mt-1.5 tabular-nums">
              <span>{formatTime(curMs)}</span>
              <span>{formatTime(durMs)}</span>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {!isLive && (
              <button
                type="button"
                onClick={() => seekDelta(-10)}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-white/12 hover:bg-white/22 text-white text-sm font-medium"
              >
                <RotateCcw className="w-4 h-4" />
                -10s
              </button>
            )}
            <button
              type="button"
              onClick={onTogglePause}
              className="flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold text-sm transition-transform active:scale-95"
              style={{
                backgroundColor: theme.accent,
                color: theme.isLight ? '#ffffff' : '#080a0c',
              }}
            >
              {paused ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4 fill-current" />}
              {paused ? 'Continuar' : 'Pausar'}
            </button>
            {!isLive && (
              <button
                type="button"
                onClick={() => seekDelta(10)}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-white/12 hover:bg-white/22 text-white text-sm font-medium"
              >
                <RotateCw className="w-4 h-4" />
                +10s
              </button>
            )}
          </div>

          <div className="text-xs text-zinc-300" style={{ color: rgbToRgba('rgb(255,255,255)', 0.72) }}>
            {canZap
              ? 'PgUp/PgDn Zapping · C Canais · R Reconectar · F Tela · M Mudo · ESC Voltar'
              : 'OK Pausar · ← / → Avançar · F Proporção · M Mudo · ESC Voltar'}
          </div>
        </div>
      </div>
    </div>
  );
};
