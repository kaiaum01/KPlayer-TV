import React, { useEffect, useRef } from 'react';
import type { KpTheme } from '../themes';

export function parseRgb(rgb: string): [number, number, number] {
  const m = rgb.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (!m) return [24, 24, 28];
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

export function rgbToRgba(rgb: string, alpha: number): string {
  const [r, g, b] = parseRgb(rgb);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function mixRgb(rgbA: string, rgbB: string, ratioB: number): string {
  const [r1, g1, b1] = parseRgb(rgbA);
  const [r2, g2, b2] = parseRgb(rgbB);
  const t = Math.max(0, Math.min(1, ratioB));
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r}, ${g}, ${b})`;
}

export function themeHairline(theme: KpTheme, strong = false): string {
  return rgbToRgba(theme.text, theme.isLight ? (strong ? 0.18 : 0.11) : strong ? 0.16 : 0.08);
}

export function tvPanelStyle(theme: KpTheme, elevated = false): React.CSSProperties {
  return {
    backgroundColor: elevated ? theme.elevated : theme.panel,
    border: `1px solid ${themeHairline(theme, false)}`,
  };
}

export function tvCardStyle(theme: KpTheme, active = false): React.CSSProperties {
  return {
    backgroundColor: active ? mixRgb(theme.elevated, theme.accent, 0.14) : theme.panel,
    border: active ? `1.5px solid ${theme.accent}` : `1px solid ${themeHairline(theme, false)}`,
    boxShadow: active ? `0 0 0 2px ${rgbToRgba(theme.accent, 0.22)}` : 'none',
  };
}

export const VIZ_LABELS = [
  'Espectro',
  'Osciloscópio',
  'Circular',
  'Onda Espelho',
  'Estrelas',
  'Aurora',
  'Matriz EQ',
  'Anéis',
  'Horizonte',
  'Minimalista',
] as const;

export const VinylArt: React.FC<{
  theme: KpTheme;
  size?: number;
  spinning?: boolean;
  coverUrl?: string;
  label?: string;
}> = ({ theme, size = 140, spinning = false, coverUrl, label }) => {
  return (
    <div
      className={`relative rounded-full shrink-0 overflow-hidden select-none ${spinning ? 'kp-spin-slow' : ''}`}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 35% 30%, #2b3038 0%, #111318 65%, #07080a 100%)`,
        border: `2px solid ${rgbToRgba(theme.text, 0.14)}`,
        boxShadow: `0 18px 42px rgba(0, 0, 0, 0.45)`,
      }}
    >
      {coverUrl ? (
        <img
          src={coverUrl}
          alt={label || 'Capa do álbum'}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      ) : (
        <>
          <div
            className="absolute inset-[14%] rounded-full"
            style={{ border: `1px solid rgba(255,255,255,0.06)` }}
          />
          <div
            className="absolute inset-[24%] rounded-full"
            style={{ border: `1px solid rgba(255,255,255,0.05)` }}
          />
          <div
            className="absolute inset-[34%] rounded-full flex items-center justify-center"
            style={{
              backgroundColor: theme.accent,
              color: theme.isLight ? '#ffffff' : '#090b0e',
            }}
          >
            <span
              className="font-extrabold tracking-tight"
              style={{ fontSize: Math.max(12, Math.round(size * 0.16)) }}
            >
              K
            </span>
          </div>
        </>
      )}
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          width: Math.max(8, Math.round(size * 0.1)),
          height: Math.max(8, Math.round(size * 0.1)),
          backgroundColor: theme.bg,
          border: `1.5px solid ${rgbToRgba(theme.text, 0.24)}`,
        }}
      />
    </div>
  );
};

export const AudioVisualizer: React.FC<{
  theme: KpTheme;
  styleIndex: number;
  active: boolean;
  analyser?: AnalyserNode | null;
  className?: string;
}> = ({ theme, styleIndex, active, analyser, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const freqData = new Uint8Array(analyser ? analyser.frequencyBinCount : 64);
    const timeData = new Uint8Array(analyser ? analyser.fftSize : 128);
    const stars = Array.from({ length: 56 }, (_, idx) => ({
      x: ((idx * 97) % 1000) / 1000,
      y: ((idx * 193) % 1000) / 1000,
      z: 0.25 + ((idx * 37) % 75) / 100,
    }));

    const render = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(120, Math.floor(rect.width));
      const h = Math.max(60, Math.floor(rect.height));
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const t = now * 0.001;
      let hasLiveAudio = false;
      if (analyser && active) {
        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(timeData);
        let sum = 0;
        for (let i = 0; i < Math.min(32, freqData.length); i++) sum += freqData[i];
        hasLiveAudio = sum > 24;
      }

      const sampleBar = (idx: number, total: number): number => {
        if (!active) {
          return 0.08 + 0.04 * Math.sin(t * 1.4 + idx * 0.35);
        }
        if (hasLiveAudio) {
          const bin = Math.min(freqData.length - 1, Math.floor((idx / total) * (freqData.length * 0.65)));
          return Math.max(0.08, freqData[bin] / 255);
        }
        const wave1 = Math.sin(t * 3.1 + idx * 0.42) * 0.32;
        const wave2 = Math.cos(t * 2.05 - idx * 0.23) * 0.24;
        const beat = Math.pow(0.5 + 0.5 * Math.sin(t * 4.4), 2) * 0.28;
        return Math.max(0.1, Math.min(0.96, 0.34 + wave1 + wave2 + beat));
      };

      const accent = theme.accent;
      const accentSoft = rgbToRgba(accent, 0.35);
      const textSoft = rgbToRgba(theme.text, 0.22);
      const mode = ((styleIndex % 10) + 10) % 10;

      if (mode === 0) {
        // Spectrum Bars
        const bars = 36;
        const gap = 5;
        const bw = Math.max(3, (w - gap * (bars - 1)) / bars);
        for (let i = 0; i < bars; i++) {
          const v = sampleBar(i, bars);
          const bh = Math.max(4, v * (h - 14));
          const x = i * (bw + gap);
          const y = h - bh;
          const grad = ctx.createLinearGradient(0, y, 0, h);
          grad.addColorStop(0, accent);
          grad.addColorStop(1, accentSoft);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.roundRect(x, y, bw, bh, 3);
          ctx.fill();
        }
      } else if (mode === 1) {
        // Oscilloscope
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        const pts = 72;
        for (let i = 0; i <= pts; i++) {
          const x = (i / pts) * w;
          const amp = active ? 0.35 : 0.08;
          const y =
            h * 0.5 +
            Math.sin(t * 5.2 + i * 0.32) * h * amp * (0.4 + 0.6 * sampleBar(i, pts)) +
            Math.cos(t * 3.1 - i * 0.18) * h * amp * 0.35;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else if (mode === 2) {
        // Circular Spectrum
        const cx = w / 2;
        const cy = h / 2;
        const baseR = Math.min(w, h) * 0.25;
        const bars = 48;
        for (let i = 0; i < bars; i++) {
          const a = (i / bars) * Math.PI * 2 + t * 0.25;
          const v = sampleBar(i, bars);
          const len = baseR * 0.85 * v;
          ctx.strokeStyle = i % 2 === 0 ? accent : rgbToRgba(accent, 0.58);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * baseR, cy + Math.sin(a) * baseR);
          ctx.lineTo(cx + Math.cos(a) * (baseR + len), cy + Math.sin(a) * (baseR + len));
          ctx.stroke();
        }
      } else if (mode === 3) {
        // Mirror Wave
        const bars = 32;
        const bw = (w - (bars - 1) * 4) / bars;
        for (let i = 0; i < bars; i++) {
          const v = sampleBar(i, bars);
          const half = Math.max(3, v * (h * 0.44));
          const x = i * (bw + 4);
          ctx.fillStyle = accent;
          ctx.beginPath();
          ctx.roundRect(x, h / 2 - half, bw, half * 2, 3);
          ctx.fill();
        }
      } else if (mode === 4) {
        // Starfield
        const energy = sampleBar(4, 16);
        for (const s of stars) {
          s.z -= (active ? 0.008 + energy * 0.015 : 0.002);
          if (s.z <= 0.05) {
            s.z = 1;
            s.x = Math.random();
            s.y = Math.random();
          }
          const sx = (s.x - 0.5) / s.z * w * 0.55 + w / 2;
          const sy = (s.y - 0.5) / s.z * h * 0.55 + h / 2;
          const r = Math.max(1, (1 - s.z) * 3.5);
          ctx.fillStyle = s.z < 0.4 ? accent : rgbToRgba(theme.text, 0.55);
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (mode === 5) {
        // Aurora Ribbons
        for (let layer = 0; layer < 3; layer++) {
          ctx.beginPath();
          ctx.moveTo(0, h);
          for (let x = 0; x <= w; x += 12) {
            const norm = x / w;
            const v = sampleBar(Math.floor(norm * 24), 24);
            const y =
              h * (0.58 + layer * 0.1) -
              Math.sin(norm * 5 + t * (1.4 + layer * 0.4) + layer) * h * 0.22 * v;
            ctx.lineTo(x, y);
          }
          ctx.lineTo(w, h);
          ctx.closePath();
          ctx.fillStyle = rgbToRgba(accent, 0.28 - layer * 0.07);
          ctx.fill();
        }
      } else if (mode === 6) {
        // EQ Matrix
        const cols = 20;
        const rows = 9;
        const cw = (w - (cols - 1) * 4) / cols;
        const ch = (h - (rows - 1) * 4) / rows;
        for (let c = 0; c < cols; c++) {
          const lit = Math.round(sampleBar(c, cols) * rows);
          for (let r = 0; r < rows; r++) {
            const on = rows - 1 - r < lit;
            ctx.fillStyle = on ? accent : textSoft;
            ctx.beginPath();
            ctx.roundRect(c * (cw + 4), r * (ch + 4), cw, ch, 2);
            ctx.fill();
          }
        }
      } else if (mode === 7) {
        // Pulse Rings
        const cx = w / 2;
        const cy = h / 2;
        const maxR = Math.min(w, h) * 0.45;
        for (let i = 0; i < 6; i++) {
          const v = sampleBar(i * 4, 24);
          const phase = ((t * 0.45 + i / 6) % 1);
          const r = phase * maxR * (0.65 + v * 0.45);
          ctx.strokeStyle = rgbToRgba(accent, (1 - phase) * 0.85);
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (mode === 8) {
        // Horizon Terrain
        const lines = 6;
        for (let l = 0; l < lines; l++) {
          ctx.strokeStyle = rgbToRgba(accent, 0.25 + (l / lines) * 0.65);
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          const baseY = h * 0.35 + (l / lines) * h * 0.58;
          for (let x = 0; x <= w; x += 10) {
            const v = sampleBar(Math.floor((x / w) * 24) + l, 30);
            const y = baseY - Math.sin((x / w) * 8 + t * 2 + l) * 18 * v;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      } else {
        // Minimal Line
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        const mid = h / 2;
        for (let x = 0; x <= w; x += 6) {
          const v = sampleBar(Math.floor((x / w) * 32), 32);
          const y = mid + Math.sin(x * 0.04 + t * 4.5) * v * (h * 0.32);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [theme, styleIndex, active, analyser]);

  return <canvas ref={canvasRef} className={`w-full h-full block ${className}`} />;
};
