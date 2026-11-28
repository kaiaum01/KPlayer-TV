import React, { useEffect, useState } from 'react';
import { Tv } from 'lucide-react';
import type { KpTheme } from '../themes';
import { rgbToRgba } from './TvMediaVisuals';
import tvBannerImg from '../assets/images/tv_android_banner_1795837094353.jpg';

export interface BootPreloadStatus {
  weather: boolean;
  football: boolean;
  ready: boolean;
}

export const BootSplashScreen: React.FC<{
  theme: KpTheme;
  status: BootPreloadStatus;
  onFinish: () => void;
}> = ({ theme, status, onFinish }) => {
  const [progress, setProgress] = useState(25);
  const finishRef = React.useRef(onFinish);
  finishRef.current = onFinish;

  useEffect(() => {
    const t1 = window.setTimeout(() => setProgress(72), 180);
    const t2 = window.setTimeout(() => setProgress(100), 460);
    const t3 = window.setTimeout(() => finishRef.current(), 720);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        finishRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-10 cursor-pointer select-none"
      style={{ backgroundColor: theme.bg, color: theme.text }}
      onClick={onFinish}
    >
      <div className="w-full max-w-xl text-center kp-boot-rise">
        <div
          className="relative mx-auto w-full max-w-md aspect-video rounded-2xl overflow-hidden mb-8"
          style={{
            border: `1px solid ${rgbToRgba(theme.text, 0.12)}`,
            boxShadow: `0 24px 64px rgba(0,0,0,0.55)`,
          }}
        >
          <img
            src={tvBannerImg}
            alt="KPlayer TV Android TV Box"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent flex flex-col justify-end p-6 text-left">
            <div className="flex items-center gap-2.5">
              <Tv className="w-6 h-6" style={{ color: theme.accent }} />
              <span className="text-2xl font-extrabold tracking-tight text-white">KPlayer TV</span>
            </div>
            <p className="text-sm text-zinc-300 mt-1">Central de Mídia · Android TV Box</p>
          </div>
        </div>

        <div
          className="w-72 h-1.5 mx-auto rounded-full overflow-hidden"
          style={{ backgroundColor: rgbToRgba(theme.text, 0.12) }}
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${progress}%`, backgroundColor: theme.accent }}
          />
        </div>

        <div className="mt-4 text-sm tabular-nums" style={{ color: theme.muted }}>
          {status.ready
            ? 'Pronto para o controle remoto'
            : 'Inicializando IPTV, Rádio, Mídias e Clima...'}
        </div>
      </div>
    </div>
  );
};
