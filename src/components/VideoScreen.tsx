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
  const [hoverSeekRatio, setHoverSeekRatio] = useState<number | null>(null);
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

  const quickStripChannels = useMemo(() => {
    if (!canZap) return [];
    const start = Math.max(0, activeChannelIdx - 2);
    const slice = channels.slice(start, start + 10);
    return slice.length > 0 ? slice : channels.slice(0, 10);
  }, [canZap, channels, activeChannelIdx]);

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

  // Fetch Live EPG Now / Next for Google TV Live OSD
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
    }, 4200);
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

  // TV Remote keyboard shortcuts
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
      className="fixed inset-0 z-50 bg-[#080A0D] flex items-center justify-center select-none overflow-hidden"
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

      {/* Google TV Minimal Buffering State */}
      {loading && !errMsg && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none bg-black/30 backdrop-blur-[2px]">
          <div className="w-11 h-11 rounded-full border-[3px] border-white/20 border-t-[#F1F3F4] animate-spin mb-4" />
          <div className="text-sm font-medium text-[#E8EAED] tracking-wide">
            Carregando reprodução...
          </div>
        </div>
      )}

      {/* Google TV Clean Error Recovery Overlay */}
      {errMsg && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0E1014]/92 backdrop-blur-xl p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center mb-5">
            <Tv className="w-7 h-7 text-[#E8EAED]" />
          </div>
          <p className="text-2xl font-bold text-[#F1F3F4] tracking-tight mb-2 max-w-lg">
            {errMsg}
          </p>
          <p className="text-sm text-[#9AA0A6] mb-7 max-w-md">
            Sinais públicos podem oscilar temporariamente. Você pode reconectar ou mudar para o próximo canal.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleManualReconnect}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-semibold text-sm bg-[#F1F3F4] text-[#0E1014] hover:scale-[1.03] transition-transform"
            >
              <RefreshCw className="w-4 h-4" />
              Reconectar agora
            </button>
            {canZap && (
              <button
                type="button"
                onClick={() => stepChannel(1)}
                className="px-6 py-3 rounded-full font-semibold text-sm bg-white/12 text-[#F1F3F4] hover:bg-white/22 transition-colors"
              >
                Próximo canal
              </button>
            )}
            <button
              type="button"
              onClick={onBack}
              className="px-6 py-3 rounded-full font-semibold text-sm bg-white/10 text-[#E8EAED] hover:bg-white/20 transition-colors"
            >
              Voltar
            </button>
          </div>
        </div>
      )}

      {/* GOOGLE TV TOP FLOATING OSD */}
      <div
        className={`absolute top-0 inset-x-0 px-8 lg:px-12 pt-7 pb-24 bg-gradient-to-b from-[#080A0D]/92 via-[#080A0D]/48 to-transparent transition-opacity duration-200 ${
          osdVisible || paused || drawerOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex items-start justify-between gap-6">
          <div className="flex items-start gap-4 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="w-11 h-11 rounded-full bg-white/12 hover:bg-[#F1F3F4] text-[#F1F3F4] hover:text-[#0E1014] flex items-center justify-center transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Voltar (ESC)"
              title="Voltar (ESC)"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div className="min-w-0 pt-0.5">
              <h1 className="text-2xl lg:text-3xl font-bold text-[#F1F3F4] tracking-tight truncate">
                {title}
              </h1>
              <div className="flex items-center gap-2 text-sm text-[#BDC1C6] mt-1">
                {isLive && (
                  <>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-red-400">
                      <span className="w-2 h-2 rounded-full bg-red-500" aria-hidden="true" />
                      Ao vivo
                    </span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                {subtitle && <span className="truncate">{subtitle}</span>}
                {candidates.length > 1 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums text-[#9AA0A6]">
                      Fonte {sourceIdx + 1}/{candidates.length}
                    </span>
                  </>
                )}
              </div>

              {isLive && epgNow && (
                <div className="mt-3 max-w-xl space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-[#E8EAED]">
                    <span className="font-semibold" style={{ color: theme.accent }}>
                      Agora
                    </span>
                    <span className="font-medium truncate">{epgNow.title}</span>
                    <span className="text-[#9AA0A6] tabular-nums shrink-0">
                      {epgNow.startLabel}–{epgNow.stopLabel}
                    </span>
                  </div>
                  <div className="w-full h-1 rounded-full bg-white/20 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#F1F3F4]"
                      style={{ width: `${Math.max(4, Math.min(100, epgPct))}%` }}
                    />
                  </div>
                  {epgNext && (
                    <div className="text-xs text-[#9AA0A6] truncate">
                      A seguir ({epgNext.startLabel}) · {epgNext.title}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Google TV Circular & Pill Action Cluster */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleManualReconnect}
              className="w-10 h-10 rounded-full bg-white/12 hover:bg-[#F1F3F4] text-[#F1F3F4] hover:text-[#0E1014] flex items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              title="Reconectar transmissão (R)"
              aria-label="Reconectar"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onCycleFit}
              className="h-10 px-4 rounded-full bg-white/12 hover:bg-[#F1F3F4] text-[#F1F3F4] hover:text-[#0E1014] flex items-center gap-2 text-xs font-semibold transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              title="Proporção da tela (F)"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              {FIT_LABELS[fit]}
            </button>

            {!isLive && (
              <button
                type="button"
                onClick={onCycleRate}
                className="h-10 px-4 rounded-full bg-white/12 hover:bg-[#F1F3F4] text-[#F1F3F4] hover:text-[#0E1014] flex items-center gap-1.5 text-xs font-semibold tabular-nums transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                title="Velocidade de reprodução"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {RATES.includes(rate as (typeof RATES)[number]) ? `${rate}x` : '1x'}
              </button>
            )}

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="w-10 h-10 rounded-full bg-white/12 hover:bg-[#F1F3F4] text-[#F1F3F4] hover:text-[#0E1014] flex items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label={muted ? 'Ativar som' : 'Silenciar'}
              title="Mudo (M)"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {canZap && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setDrawerOpen((o) => !o);
                }}
                className="h-10 px-4 rounded-full flex items-center gap-2 text-xs font-semibold transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                style={{
                  backgroundColor: drawerOpen ? '#F1F3F4' : 'rgba(255,255,255,0.14)',
                  color: drawerOpen ? '#0E1014' : '#F1F3F4',
                }}
                title="Guia de Canais (C)"
              >
                <ListVideo className="w-4 h-4" />
                Guia ({channels.length})
              </button>
            )}
          </div>
        </div>
      </div>

      {/* GOOGLE TV RIGHT SLIDE-OVER LIVE CHANNEL GUIDE */}
      {drawerOpen && canZap && onSelectChannel && (
        <aside
          className="absolute top-4 right-4 bottom-4 w-80 sm:w-96 z-30 rounded-3xl bg-[#13161B]/95 backdrop-blur-2xl border border-white/12 flex flex-col overflow-hidden shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between gap-3">
            <div>
              <div className="text-base font-bold text-[#F1F3F4]">Guia ao vivo</div>
              <div className="text-xs text-[#9AA0A6] tabular-nums">
                {channels.length} canais disponíveis
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-[#F1F3F4] text-[#F1F3F4] hover:text-[#0E1014] flex items-center justify-center transition-colors"
              aria-label="Fechar guia"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1.5 kp-scroll">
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
                  className="w-full px-4 py-3 rounded-2xl text-left flex items-center gap-3.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  style={{
                    backgroundColor: isCurrent ? '#F1F3F4' : 'rgba(255,255,255,0.05)',
                    color: isCurrent ? '#0E1014' : '#F1F3F4',
                  }}
                >
                  <div
                    className="w-10 h-10 rounded-xl shrink-0 overflow-hidden flex items-center justify-center"
                    style={{
                      backgroundColor: isCurrent ? 'rgba(14,16,20,0.12)' : 'rgba(255,255,255,0.08)',
                    }}
                  >
                    {ch.logo ? (
                      <img
                        src={ch.logo}
                        alt={ch.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain p-1"
                      />
                    ) : (
                      <Tv className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate">{ch.name}</div>
                    <div
                      className="text-xs truncate"
                      style={{ color: isCurrent ? '#3C4043' : '#9AA0A6' }}
                    >
                      {ch.epgNow?.title || ch.group || 'Transmissão ao vivo'}
                    </div>
                  </div>
                  {isCurrent && (
                    <span className="text-[11px] font-bold shrink-0">No ar</span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>
      )}

      {/* GOOGLE TV CINEMA BOTTOM TRANSPORT DECK */}
      <div
        className={`absolute bottom-0 inset-x-0 px-8 lg:px-12 pb-8 pt-24 bg-gradient-to-t from-[#080A0D]/95 via-[#080A0D]/60 to-transparent transition-opacity duration-200 ${
          osdVisible || paused ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Interactive Google TV Timeline Scrubber for VOD / Local Video */}
        {!isLive && (
          <div className="mb-6">
            <div
              className="group relative w-full py-2 cursor-pointer"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setHoverSeekRatio(Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)));
              }}
              onMouseLeave={() => setHoverSeekRatio(null)}
              onClick={(e) => {
                const video = videoRef.current;
                if (!video || !durMs) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                video.currentTime = (durMs / 1000) * ratio;
              }}
            >
              {hoverSeekRatio !== null && durMs > 0 && (
                <div
                  className="pointer-events-none absolute -top-7 -translate-x-1/2 px-2.5 py-1 rounded-md bg-[#1E2229] text-[#F1F3F4] text-[11px] font-semibold tabular-nums shadow-lg"
                  style={{ left: `${hoverSeekRatio * 100}%` }}
                >
                  {formatTime(durMs * hoverSeekRatio)}
                </div>
              )}
              <div className="w-full h-1.5 group-hover:h-2.5 rounded-full bg-white/22 transition-all overflow-visible relative">
                <div
                  className="h-full rounded-full bg-[#F1F3F4] relative"
                  style={{ width: `${pct}%` }}
                >
                  <span className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#F1F3F4] shadow-md scale-0 group-hover:scale-100 transition-transform" />
                </div>
              </div>
            </div>
            <div className="flex justify-between text-xs font-medium text-[#BDC1C6] mt-1 tabular-nums">
              <span>{formatTime(curMs)}</span>
              <span>{formatTime(durMs)}</span>
            </div>
          </div>
        )}

        {/* Centered Google TV Circular Transport Controls */}
        <div className="flex items-center justify-between gap-6">
          <div className="hidden md:block text-xs text-[#9AA0A6] max-w-xs truncate">
            {isLive ? (epgNow ? `Agora: ${epgNow.title}` : 'Transmissão ao vivo') : title}
          </div>

          <div className="flex items-center gap-4 mx-auto md:mx-0">
            {canZap ? (
              <button
                type="button"
                onClick={() => stepChannel(-1)}
                className="w-12 h-12 rounded-full bg-white/12 hover:bg-[#F1F3F4] text-[#F1F3F4] hover:text-[#0E1014] flex items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                title="Canal anterior (PageDown)"
                aria-label="Canal anterior"
              >
                <ChevronDown className="w-6 h-6" />
              </button>
            ) : (
              !isLive && (
                <button
                  type="button"
                  onClick={() => seekDelta(-10)}
                  className="w-12 h-12 rounded-full bg-white/12 hover:bg-[#F1F3F4] text-[#F1F3F4] hover:text-[#0E1014] flex items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  title="Voltar 10s"
                  aria-label="Voltar 10 segundos"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
              )
            )}

            <button
              type="button"
              onClick={onTogglePause}
              className="w-14 h-14 rounded-full bg-[#F1F3F4] text-[#0E1014] hover:scale-105 active:scale-95 flex items-center justify-center shadow-xl transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label={paused ? 'Continuar' : 'Pausar'}
              title={paused ? 'Continuar (Espaço)' : 'Pausar (Espaço)'}
            >
              {paused ? (
                <Play className="w-6 h-6 fill-current ml-0.5" />
              ) : (
                <Pause className="w-6 h-6 fill-current" />
              )}
            </button>

            {canZap ? (
              <button
                type="button"
                onClick={() => stepChannel(1)}
                className="w-12 h-12 rounded-full bg-white/12 hover:bg-[#F1F3F4] text-[#F1F3F4] hover:text-[#0E1014] flex items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                title="Próximo canal (PageUp)"
                aria-label="Próximo canal"
              >
                <ChevronUp className="w-6 h-6" />
              </button>
            ) : (
              !isLive && (
                <button
                  type="button"
                  onClick={() => seekDelta(10)}
                  className="w-12 h-12 rounded-full bg-white/12 hover:bg-[#F1F3F4] text-[#F1F3F4] hover:text-[#0E1014] flex items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  title="Avançar 10s"
                  aria-label="Avançar 10 segundos"
                >
                  <RotateCw className="w-5 h-5" />
                </button>
              )
            )}
          </div>

          <div className="hidden lg:block text-xs text-[#9AA0A6] text-right">
            {canZap
              ? 'PgUp/PgDn Canais · C Guia · F Tela · ESC Sair'
              : 'Espaço Pausar · ←/→ 10s · F Tela · ESC Sair'}
          </div>
        </div>

        {/* Google TV Quick Live Channel Shelf inside Player */}
        {canZap && quickStripChannels.length > 0 && onSelectChannel && (
          <div className="mt-5 flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {quickStripChannels.map((ch, idx) => {
              const isCurrent = ch.url === activeUrl || ch.name === title;
              return (
                <button
                  key={`strip-${ch.id || ch.name}-${idx}`}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectChannel(ch);
                  }}
                  className="shrink-0 px-3.5 py-2 rounded-xl flex items-center gap-2.5 text-xs font-semibold transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  style={{
                    backgroundColor: isCurrent ? '#F1F3F4' : 'rgba(255,255,255,0.10)',
                    color: isCurrent ? '#0E1014' : '#E8EAED',
                  }}
                >
                  {ch.logo ? (
                    <img
                      src={ch.logo}
                      alt={ch.name}
                      referrerPolicy="no-referrer"
                      className="w-4 h-4 object-contain shrink-0"
                    />
                  ) : (
                    <Tv className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="max-w-[140px] truncate">{ch.name}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
