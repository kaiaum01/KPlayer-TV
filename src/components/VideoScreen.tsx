import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  ArrowLeft,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { KpTheme } from '../themes';
import type { LanguageCode, VideoFit } from '../types';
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
  const [osdVisible, setOsdVisible] = useState(true);
  const hideTimer = useRef<number | null>(null);

  const candidates = useMemo(() => {
    const out: string[] = [];
    for (const u of [src, ...(fallbackUrls ?? [])]) {
      if (u && !out.includes(u)) out.push(u);
    }
    return out;
  }, [src, fallbackUrls]);

  const activeUrl = candidates[sourceIdx] ?? '';

  useEffect(() => {
    setSourceIdx(0);
    setCurMs(0);
    setDurMs(0);
    setErrMsg(null);
    setLoading(true);
  }, [src, fallbackUrls]);

  const bumpOsd = useCallback(() => {
    setOsdVisible(true);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      setOsdVisible(false);
    }, 3600);
  }, []);

  useEffect(() => {
    bumpOsd();
    return () => {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    };
  }, [activeUrl, paused, bumpOsd]);

  const advanceMirrorOrFail = useCallback(() => {
    setSourceIdx((prev) => {
      if (prev + 1 < candidates.length) {
        return prev + 1;
      }
      setLoading(false);
      setErrMsg('Não foi possível reproduzir este canal ou vídeo no momento.');
      return prev;
    });
  }, [candidates.length]);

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
  }, [activeUrl, isLive, advanceMirrorOrFail]);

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
        onBack();
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'MediaPlayPause') {
        e.preventDefault();
        onTogglePause();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekDelta(-10);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekDelta(10);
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
  }, [bumpOsd, onBack, onTogglePause, seekDelta, onCycleFit]);

  const objectFitClass =
    fit === 0 ? 'object-contain' : fit === 1 ? 'object-cover' : 'object-fill';

  const pct = durMs > 0 ? Math.min(100, (curMs / durMs) * 100) : 0;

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
        onLoadedData={() => setLoading(false)}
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
          <div className="flex items-center gap-3">
            {sourceIdx + 1 < candidates.length && (
              <button
                type="button"
                onClick={() => setSourceIdx((i) => i + 1)}
                className="px-5 py-2.5 rounded-lg font-semibold text-sm text-black"
                style={{ backgroundColor: theme.accent }}
              >
                Tentar fonte reserva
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

      {/* Top TV OSD */}
      <div
        className={`absolute top-0 inset-x-0 px-10 pt-8 pb-16 bg-gradient-to-b from-black/85 via-black/45 to-transparent transition-opacity duration-200 ${
          osdVisible || paused ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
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
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onCycleFit}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/12 hover:bg-white/20 text-white text-sm font-medium whitespace-nowrap"
            >
              <Maximize2 className="w-4 h-4" />
              Tela: {FIT_LABELS[fit]}
            </button>
            {!isLive && (
              <button
                type="button"
                onClick={onCycleRate}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/12 hover:bg-white/20 text-white text-sm font-medium tabular-nums whitespace-nowrap"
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
            OK Pausar · ← / → Avançar · F Proporção · M Mudo · ESC Voltar
          </div>
        </div>
      </div>
    </div>
  );
};
