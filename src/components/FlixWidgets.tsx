import React, { useEffect, useState } from 'react';
import { Plus, User, X } from 'lucide-react';
import type { FlixClockFormat, FlixClockStyle, FlixProfile } from '../flixSettings';

/**
 * Flix-inspired Duo / Thin / Bold Clock:
 * - duo: medium-bold white hours, ultra-light cool blue gradient minutes
 * - thin: all ultra-light crisp white
 * - bold: medium-bold hours & warm-amber gradient minutes
 */
export const FlixDuoClock: React.FC<{
  style: FlixClockStyle;
  format: FlixClockFormat;
  sizeClass?: string;
  showGreeting?: boolean;
  showDate?: boolean;
}> = ({ style, format, sizeClass = 'text-4xl sm:text-5xl', showGreeting = false, showDate = false }) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const rawHours = now.getHours();
  const isPm = rawHours >= 12;
  const displayHour =
    format === '12' ? String(rawHours % 12 || 12).padStart(2, '0') : String(rawHours).padStart(2, '0');
  const displayMin = String(now.getMinutes()).padStart(2, '0');

  const greeting =
    rawHours < 12 ? 'Bom dia' : rawHours < 18 ? 'Boa tarde' : 'Boa noite';
  const dateLabel = now.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  });

  const hourWeight = style === 'thin' ? 'font-light' : 'font-semibold';
  const minWeight = style === 'bold' ? 'font-semibold' : 'font-extralight';
  const minGradient =
    style === 'bold'
      ? 'linear-gradient(180deg, #FFFFFF 0%, #FFD8A8 100%)'
      : 'linear-gradient(180deg, #FFFFFF 0%, #A9DCFF 100%)';

  return (
    <div className="flex flex-col select-none">
      <div className={`flex items-baseline leading-none tracking-tight tabular-nums ${sizeClass}`}>
        <span className={`${hourWeight} text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.45)]`}>
          {displayHour}
        </span>
        <span className="font-extralight text-white/65 mx-0.5">:</span>
        <span
          className={`${minWeight} bg-clip-text text-transparent drop-shadow-[0_2px_14px_rgba(0,0,0,0.45)]`}
          style={{ backgroundImage: minGradient }}
        >
          {displayMin}
        </span>
        {format === '12' && (
          <span className="ml-1.5 text-sm font-medium text-white/70 uppercase">
            {isPm ? 'PM' : 'AM'}
          </span>
        )}
      </div>
      {(showGreeting || showDate) && (
        <div className="mt-1.5 flex items-center gap-2 text-xs sm:text-sm text-white/78 font-medium">
          {showGreeting && <span className="text-white font-semibold">{greeting}</span>}
          {showGreeting && showDate && <span className="text-white/40">·</span>}
          {showDate && <span className="capitalize">{dateLabel}</span>}
        </div>
      )}
    </div>
  );
};

function parseHmMinutes(isoOrHm: string | undefined, fallbackMin: number): number {
  if (!isoOrHm) return fallbackMin;
  const match = isoOrHm.match(/(\d{1,2}):(\d{2})/);
  if (!match) return fallbackMin;
  return Number(match[1]) * 60 + Number(match[2]);
}

function formatHm(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Flix-inspired Sunrise & Sunset Sun Arc Widget (SunArcView):
 * Displays a dashed solar arc above the horizon with the travelled golden curve
 * and a luminous sun position dot tracking the current minute of the day.
 */
export const FlixSunArc: React.FC<{
  sunrise?: string;
  sunset?: string;
  compact?: boolean;
}> = ({ sunrise, sunset, compact = false }) => {
  const [nowMin, setNowMin] = useState(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      const d = new Date();
      setNowMin(d.getHours() * 60 + d.getMinutes());
    }, 60000);
    return () => window.clearInterval(id);
  }, []);

  const riseMin = parseHmMinutes(sunrise, 6 * 60 + 5);
  const setMin = parseHmMinutes(sunset, 18 * 60 + 15);
  const span = Math.max(60, setMin - riseMin);
  const t = Math.max(0, Math.min(1, (nowMin - riseMin) / span));
  const isDaytime = nowMin >= riseMin && nowMin <= setMin;

  const w = compact ? 136 : 164;
  const h = compact ? 48 : 56;
  const pad = 10;
  const horizonY = h - 18;
  const peakY = 8;

  // Quadratic Bezier point along M(pad, horizonY) Q(w/2, peakY - 6) (w-pad, horizonY)
  const p0x = pad;
  const p0y = horizonY;
  const p1x = w / 2;
  const p1y = peakY - 4;
  const p2x = w - pad;
  const p2y = horizonY;

  const oneMinusT = 1 - t;
  const sunX = oneMinusT * oneMinusT * p0x + 2 * oneMinusT * t * p1x + t * t * p2x;
  const sunY = oneMinusT * oneMinusT * p0y + 2 * oneMinusT * t * p1y + t * t * p2y;

  // Sub-curve control point for travelled portion [0..t]
  const subCpx = p0x + t * (p1x - p0x);
  const subCpy = p0y + t * (p1y - p0y);

  const arcPath = `M ${p0x} ${p0y} Q ${p1x} ${p1y} ${p2x} ${p2y}`;
  const travelledPath = `M ${p0x} ${p0y} Q ${subCpx} ${subCpy} ${sunX} ${sunY}`;

  return (
    <div className="flex flex-col items-center select-none shrink-0" title="Arco solar · Nascer e pôr do sol">
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
        <defs>
          <linearGradient id="flixSunTravelled" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFB35C" />
            <stop offset="100%" stopColor="#FFE6A8" />
          </linearGradient>
          <radialGradient id="flixSunHalo">
            <stop offset="0%" stopColor={isDaytime ? '#FFE8A3' : '#93C5FD'} stopOpacity="0.85" />
            <stop offset="100%" stopColor={isDaytime ? '#FFB35C' : '#60A5FA'} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Horizon hairline */}
        <line x1={2} y1={horizonY} x2={w - 2} y2={horizonY} stroke="rgba(255,255,255,0.22)" strokeWidth="1" />

        {/* Dashed remaining solar arc */}
        <path
          d={arcPath}
          fill="none"
          stroke="rgba(255,255,255,0.32)"
          strokeWidth="1.25"
          strokeDasharray="3 4"
        />

        {/* Travelled golden daylight arc */}
        {isDaytime && t > 0.01 && (
          <path
            d={travelledPath}
            fill="none"
            stroke="url(#flixSunTravelled)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        )}

        {/* Glowing sun / moon marker */}
        <circle cx={sunX} cy={sunY} r="10" fill="url(#flixSunHalo)" />
        <circle
          cx={sunX}
          cy={sunY}
          r="3.6"
          fill={isDaytime ? '#FFF7D6' : '#CBD5E1'}
          stroke={isDaytime ? '#FFB35C' : '#64748B'}
          strokeWidth="1"
        />

        {/* Sunrise & Sunset timestamps */}
        <text
          x={pad}
          y={h - 3}
          fill="rgba(255,255,255,0.72)"
          fontSize="9.5"
          fontWeight="600"
          className="tabular-nums"
        >
          {formatHm(riseMin)}
        </text>
        <text
          x={w - pad}
          y={h - 3}
          textAnchor="end"
          fill="rgba(255,255,255,0.72)"
          fontSize="9.5"
          fontWeight="600"
          className="tabular-nums"
        >
          {formatHm(setMin)}
        </text>
      </svg>
    </div>
  );
};

/**
 * Flix "Who's Watching?" Profile Switcher Modal
 */
export const FlixWhosWatchingModal: React.FC<{
  profiles: FlixProfile[];
  activeProfileId: string;
  accentColor: string;
  onSelectProfile: (id: string) => void;
  onAddProfile: (name: string) => void;
  onClose: () => void;
}> = ({ profiles, activeProfileId, accentColor, onSelectProfile, onAddProfile, onClose }) => {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddProfile(trimmed);
    setNewName('');
    setAdding(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-xl flex items-center justify-center p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-[#10141C] border border-white/15 p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white tracking-tight">Quem está assistindo?</h2>
            <p className="text-sm text-white/60 mt-1">
              Escolha um perfil para personalizar a tela inicial do KPlayer TV.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {profiles.map((p) => {
            const active = p.id === activeProfileId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onSelectProfile(p.id);
                  onClose();
                }}
                className="group flex flex-col items-center gap-3 p-4 rounded-2xl transition-all hover:scale-105"
                style={{
                  backgroundColor: active ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)',
                  boxShadow: active ? `0 0 0 2px ${accentColor}` : 'none',
                }}
              >
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center text-lg font-bold text-white shadow-lg"
                  style={{
                    backgroundColor: p.color,
                    boxShadow: active ? `0 0 28px ${p.color}88` : undefined,
                  }}
                >
                  {p.initials || <User className="w-7 h-7" />}
                </div>
                <div className="text-center">
                  <div className="text-sm font-semibold text-white">{p.name}</div>
                  {active && <div className="text-[11px] text-white/60 mt-0.5">Perfil ativo</div>}
                </div>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="flex flex-col items-center justify-center gap-3 p-4 rounded-2xl bg-white/[0.04] hover:bg-white/[0.09] border border-dashed border-white/20 transition-all"
          >
            <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center text-white">
              <Plus className="w-7 h-7" />
            </div>
            <div className="text-sm font-semibold text-white/85">Novo perfil</div>
          </button>
        </div>

        {adding && (
          <form onSubmit={handleCreate} className="mt-6 flex items-center gap-3">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nome do perfil (ex: Quarto, Família)"
              autoFocus
              className="flex-1 px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-white/45 focus:outline-none focus:border-white/50"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-bold text-white whitespace-nowrap shrink-0"
              style={{ backgroundColor: accentColor }}
            >
              Criar perfil
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
