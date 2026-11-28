import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, RefreshCw, Trophy } from 'lucide-react';
import type { KpTheme } from '../themes';
import type { FootballMatch, FootballMatchDetail } from '../types';
import { rgbToRgba, themeHairline, tvCardStyle, tvPanelStyle } from './TvMediaVisuals';

const FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: 'live', label: 'Ao vivo' },
  { id: 'br', label: 'Brasil' },
  { id: 'eu', label: 'Europa' },
] as const;

export const TvSportsView: React.FC<{
  theme: KpTheme;
  initialMatches: FootballMatch[];
  onMatchesLoaded: (matches: FootballMatch[]) => void;
}> = ({ theme, initialMatches, onMatchesLoaded }) => {
  const [matches, setMatches] = useState<FootballMatch[]>(initialMatches);
  const [loading, setLoading] = useState(initialMatches.length === 0);
  const [filter, setFilter] = useState<'all' | 'live' | 'br' | 'eu'>('all');
  const [selectedMatch, setSelectedMatch] = useState<FootballMatch | null>(null);
  const [detail, setDetail] = useState<FootballMatchDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTab, setDetailTab] = useState<'stats' | 'events' | 'lineups'>('stats');

  const fetchMatches = useCallback(
    async (force = false) => {
      setLoading(true);
      try {
        const res = await fetch(`/api/football${force ? '?refresh=1' : ''}`);
        const data = (await res.json()) as { matches?: FootballMatch[] };
        const list = Array.isArray(data.matches) ? data.matches : [];
        setMatches(list);
        onMatchesLoaded(list);
      } catch {
        // keep current
      } finally {
        setLoading(false);
      }
    },
    [onMatchesLoaded]
  );

  useEffect(() => {
    if (initialMatches.length === 0) {
      void fetchMatches(false);
    }
  }, [initialMatches.length, fetchMatches]);

  const openMatchDetail = useCallback(async (match: FootballMatch) => {
    setSelectedMatch(match);
    setDetail(null);
    setDetailTab('stats');
    setDetailLoading(true);
    try {
      const res = await fetch(
        `/api/football/match?league=${encodeURIComponent(match.leagueCode)}&id=${encodeURIComponent(match.id)}`
      );
      const data = (await res.json()) as { detail?: FootballMatchDetail };
      setDetail(data.detail ?? null);
    } catch {
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const filtered = useMemo(() => {
    if (filter === 'live') return matches.filter((m) => m.state === 'in');
    if (filter === 'br') return matches.filter((m) => m.region === 'br');
    if (filter === 'eu') return matches.filter((m) => m.region === 'eu');
    return matches;
  }, [matches, filter]);

  if (selectedMatch) {
    return (
      <div className="flex flex-col h-full min-h-0">
        <div
          className="flex items-center justify-between gap-4 pb-5 mb-5"
          style={{ borderBottom: `1px solid ${themeHairline(theme)}` }}
        >
          <button
            type="button"
            onClick={() => setSelectedMatch(null)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold"
            style={tvPanelStyle(theme, true)}
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar ao Placar
          </button>

          <div
            className="flex items-center gap-1 p-1 rounded-xl"
            style={{ backgroundColor: theme.panel, border: `1px solid ${themeHairline(theme)}` }}
          >
            {[
              { id: 'stats', label: 'Estatísticas' },
              { id: 'events', label: 'Eventos' },
              { id: 'lineups', label: 'Escalações' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setDetailTab(t.id as 'stats' | 'events' | 'lineups')}
                className="px-4 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap"
                style={{
                  backgroundColor: detailTab === t.id ? theme.accent : 'transparent',
                  color: detailTab === t.id ? (theme.isLight ? '#ffffff' : '#080b0d') : theme.muted,
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scoreboard Hero */}
        <div
          className="p-6 rounded-2xl mb-5 flex items-center justify-between gap-6"
          style={tvPanelStyle(theme, true)}
        >
          <div className="flex items-center gap-4 flex-1 justify-end text-right">
            <span className="text-xl font-bold">{selectedMatch.home}</span>
            {selectedMatch.homeLogo && (
              <img
                src={selectedMatch.homeLogo}
                alt={selectedMatch.home}
                referrerPolicy="no-referrer"
                className="w-12 h-12 object-contain"
              />
            )}
          </div>

          <div className="text-center px-6 shrink-0">
            <div className="text-xs font-semibold mb-1" style={{ color: theme.accent }}>
              {selectedMatch.league} · {selectedMatch.status}
            </div>
            <div className="text-4xl font-extrabold tabular-nums tracking-tight">
              {selectedMatch.score || 'vs'}
            </div>
            {detail?.venue && (
              <div className="text-xs mt-1" style={{ color: theme.muted }}>
                {detail.venue}
              </div>
            )}
          </div>

          <div className="flex items-center gap-4 flex-1">
            {selectedMatch.awayLogo && (
              <img
                src={selectedMatch.awayLogo}
                alt={selectedMatch.away}
                referrerPolicy="no-referrer"
                className="w-12 h-12 object-contain"
              />
            )}
            <span className="text-xl font-bold">{selectedMatch.away}</span>
          </div>
        </div>

        {/* Detail Content */}
        <div
          className="flex-1 min-h-0 rounded-2xl p-6 overflow-y-auto kp-scroll"
          style={tvPanelStyle(theme)}
        >
          {detailLoading ? (
            <div className="py-12 text-center text-sm" style={{ color: theme.muted }}>
              Carregando estatísticas e eventos...
            </div>
          ) : !detail ? (
            <div className="py-12 text-center text-sm" style={{ color: theme.muted }}>
              Detalhes completos disponíveis assim que a partida iniciar.
            </div>
          ) : detailTab === 'stats' ? (
            <div className="space-y-4 max-w-3xl mx-auto">
              {detail.stats.length === 0 ? (
                <p className="text-center text-sm" style={{ color: theme.muted }}>
                  Nenhuma estatística registrada ainda.
                </p>
              ) : (
                detail.stats.map((st, idx) => {
                  const total = Math.max(1, st.homeNum + st.awayNum);
                  const homePct = Math.round((st.homeNum / total) * 100);
                  return (
                    <div key={idx}>
                      <div className="flex justify-between text-sm font-semibold tabular-nums mb-1.5">
                        <span>{st.home}</span>
                        <span style={{ color: theme.muted }}>{st.label}</span>
                        <span>{st.away}</span>
                      </div>
                      <div
                        className="h-2 rounded-full overflow-hidden flex"
                        style={{ backgroundColor: rgbToRgba(theme.text, 0.12) }}
                      >
                        <div style={{ width: `${homePct}%`, backgroundColor: theme.accent }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : detailTab === 'events' ? (
            <div className="space-y-2.5 max-w-3xl mx-auto">
              {detail.events.length === 0 ? (
                <p className="text-center text-sm" style={{ color: theme.muted }}>
                  Nenhum evento registrado ainda.
                </p>
              ) : (
                detail.events.map((ev, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-xl flex items-center gap-4"
                    style={{ backgroundColor: theme.elevated }}
                  >
                    <span
                      className="text-sm font-bold tabular-nums w-12 shrink-0"
                      style={{ color: theme.accent }}
                    >
                      {ev.minute}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold">{ev.desc}</div>
                      <div className="text-xs" style={{ color: theme.muted }}>
                        {ev.team}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-bold mb-3">
                  {selectedMatch.home} {detail.homeFormation ? `(${detail.homeFormation})` : ''}
                </h3>
                <div className="space-y-1.5">
                  {detail.homeLineup.map((p, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm"
                      style={{ backgroundColor: theme.elevated }}
                    >
                      <span className="w-7 font-bold tabular-nums" style={{ color: theme.accent }}>
                        {p.jersey}
                      </span>
                      <span className="flex-1 truncate font-medium">{p.name}</span>
                      <span className="text-xs" style={{ color: theme.muted }}>
                        {p.pos}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-sm font-bold mb-3">
                  {selectedMatch.away} {detail.awayFormation ? `(${detail.awayFormation})` : ''}
                </h3>
                <div className="space-y-1.5">
                  {detail.awayLineup.map((p, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm"
                      style={{ backgroundColor: theme.elevated }}
                    >
                      <span className="w-7 font-bold tabular-nums" style={{ color: theme.accent }}>
                        {p.jersey}
                      </span>
                      <span className="flex-1 truncate font-medium">{p.name}</span>
                      <span className="text-xs" style={{ color: theme.muted }}>
                        {p.pos}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <div
        className="flex items-center justify-between gap-4 pb-5 mb-5"
        style={{ borderBottom: `1px solid ${themeHairline(theme)}` }}
      >
        <div
          className="flex items-center gap-1 p-1 rounded-xl"
          style={{ backgroundColor: theme.panel, border: `1px solid ${themeHairline(theme)}` }}
        >
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className="px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap"
              style={{
                backgroundColor: filter === f.id ? theme.accent : 'transparent',
                color: filter === f.id ? (theme.isLight ? '#ffffff' : '#080b0d') : theme.muted,
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void fetchMatches(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold"
          style={tvPanelStyle(theme, true)}
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Atualizar Placares
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="h-32 rounded-xl animate-pulse" style={{ backgroundColor: theme.panel }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div
          className="flex-1 rounded-2xl flex flex-col items-center justify-center p-10 text-center"
          style={tvPanelStyle(theme)}
        >
          <Trophy className="w-10 h-10 mb-3" style={{ color: theme.muted }} />
          <p className="text-base font-semibold">Nenhuma partida neste filtro</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 overflow-y-auto kp-scroll pr-2">
          {filtered.map((m) => (
            <button
              key={`${m.leagueCode}-${m.id}`}
              type="button"
              onClick={() => void openMatchDetail(m)}
              className="text-left p-5 rounded-2xl transition-transform duration-150 hover:scale-[1.015] flex flex-col justify-between gap-4"
              style={tvCardStyle(theme, m.state === 'in')}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold truncate" style={{ color: theme.muted }}>
                  {m.league}
                </span>
                <span
                  className="font-bold shrink-0 tabular-nums"
                  style={{ color: m.state === 'in' ? theme.accent : theme.muted }}
                >
                  {m.status}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  {m.homeLogo && (
                    <img
                      src={m.homeLogo}
                      alt={m.home}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 object-contain shrink-0"
                    />
                  )}
                  <span className="text-sm font-bold truncate">{m.home}</span>
                </div>

                <span className="text-xl font-extrabold tabular-nums px-2 shrink-0">
                  {m.score || 'vs'}
                </span>

                <div className="flex items-center gap-2.5 min-w-0 flex-1 justify-end text-right">
                  <span className="text-sm font-bold truncate">{m.away}</span>
                  {m.awayLogo && (
                    <img
                      src={m.awayLogo}
                      alt={m.away}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 object-contain shrink-0"
                    />
                  )}
                </div>
              </div>

              <div className="text-xs truncate" style={{ color: theme.dim }}>
                {m.venue || 'Abrir estatísticas, eventos e escalações'}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
