import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, RefreshCw, Star, Trophy, Tv } from 'lucide-react';
import type { KpTheme } from '../themes';
import type { FootballMatch, FootballMatchDetail } from '../types';
import { rgbToRgba, themeHairline, tvCardStyle, tvPanelStyle } from './TvMediaVisuals';

const FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: 'live', label: 'Ao vivo' },
  { id: 'mine', label: 'Meu Time' },
  { id: 'br', label: 'Brasil' },
  { id: 'eu', label: 'Europa' },
] as const;

const POPULAR_CLUBS = [
  'Flamengo',
  'Palmeiras',
  'Corinthians',
  'São Paulo',
  'Vasco',
  'Botafogo',
  'Grêmio',
  'Internacional',
  'Atlético-MG',
  'Cruzeiro',
  'Fluminense',
  'Santos',
  'Bahia',
  'Real Madrid',
  'Barcelona',
];

function normalizeClub(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

type RawDetailResponse =
  | ({ detail?: FootballMatchDetail } & Partial<FootballMatchDetail>)
  | null;

export const TvSportsView: React.FC<{
  theme: KpTheme;
  initialMatches: FootballMatch[];
  favoriteTeam: string;
  initialSelectedMatch?: FootballMatch | null;
  onClearInitialMatch?: () => void;
  onSelectFavoriteTeam: (team: string) => void;
  onWatchLiveSports: () => void;
  onMatchesLoaded: (matches: FootballMatch[]) => void;
}> = ({
  theme,
  initialMatches,
  favoriteTeam,
  initialSelectedMatch = null,
  onClearInitialMatch,
  onSelectFavoriteTeam,
  onWatchLiveSports,
  onMatchesLoaded,
}) => {
  const [matches, setMatches] = useState<FootballMatch[]>(initialMatches);
  const [loading, setLoading] = useState(initialMatches.length === 0);
  const [filter, setFilter] = useState<'all' | 'live' | 'mine' | 'br' | 'eu'>('all');
  const [selectedMatch, setSelectedMatch] = useState<FootballMatch | null>(null);
  const [detail, setDetail] = useState<FootballMatchDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTab, setDetailTab] = useState<'stats' | 'events' | 'lineups'>('stats');
  const [showTeamPicker, setShowTeamPicker] = useState(false);

  const fetchMatches = useCallback(
    async (force = false, silent = false) => {
      if (!silent) setLoading(true);
      try {
        const res = await fetch(`/api/football${force ? '?refresh=1' : ''}`);
        const data = (await res.json()) as { matches?: FootballMatch[] };
        const list = Array.isArray(data.matches) ? data.matches : [];
        setMatches(list);
        onMatchesLoaded(list);
      } catch {
        // keep current
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [onMatchesLoaded]
  );

  useEffect(() => {
    if (initialMatches.length === 0) {
      void fetchMatches(false);
    }
  }, [initialMatches.length, fetchMatches]);

  const openMatchDetail = useCallback(async (match: FootballMatch, silent = false) => {
    setSelectedMatch(match);
    if (!silent) {
      setDetail(null);
      setDetailTab('stats');
      setDetailLoading(true);
    }
    try {
      const res = await fetch(
        `/api/football/match?league=${encodeURIComponent(match.leagueCode)}&id=${encodeURIComponent(match.id)}`
      );
      const raw = (await res.json()) as RawDetailResponse;
      const resolved: FootballMatchDetail | null =
        raw?.detail ??
        (raw && (Array.isArray(raw.stats) || Array.isArray(raw.events) || Array.isArray(raw.homeLineup))
          ? {
              venue: raw.venue || '',
              attendance: raw.attendance || '',
              referee: raw.referee || '',
              homeForm: raw.homeForm || '',
              awayForm: raw.awayForm || '',
              homeFormation: raw.homeFormation || '',
              awayFormation: raw.awayFormation || '',
              stats: Array.isArray(raw.stats) ? raw.stats : [],
              events: Array.isArray(raw.events) ? raw.events : [],
              homeLineup: Array.isArray(raw.homeLineup) ? raw.homeLineup : [],
              awayLineup: Array.isArray(raw.awayLineup) ? raw.awayLineup : [],
            }
          : null);
      setDetail(resolved);
    } catch {
      if (!silent) setDetail(null);
    } finally {
      if (!silent) setDetailLoading(false);
    }
  }, []);

  // Open match directly if user clicked a match card from Home Hero or Placar shelf
  useEffect(() => {
    if (initialSelectedMatch) {
      void openMatchDetail(initialSelectedMatch);
      onClearInitialMatch?.();
    }
  }, [initialSelectedMatch, openMatchDetail, onClearInitialMatch]);

  // Auto-refresh live scores & active match stats every 45s while viewing Placar da Bola
  useEffect(() => {
    const id = window.setInterval(() => {
      void fetchMatches(true, true);
      if (selectedMatch) {
        void openMatchDetail(selectedMatch, true);
      }
    }, 45_000);
    return () => window.clearInterval(id);
  }, [fetchMatches, selectedMatch, openMatchDetail]);

  const liveCount = useMemo(() => matches.filter((m) => m.state === 'in').length, [matches]);

  const filtered = useMemo(() => {
    if (filter === 'live') return matches.filter((m) => m.state === 'in');
    if (filter === 'mine') {
      const needle = normalizeClub(favoriteTeam);
      if (needle.length < 3) return [];
      return matches.filter(
        (m) =>
          normalizeClub(m.home).includes(needle) ||
          normalizeClub(m.away).includes(needle)
      );
    }
    if (filter === 'br') return matches.filter((m) => m.region === 'br');
    if (filter === 'eu') return matches.filter((m) => m.region === 'eu');
    return matches;
  }, [matches, filter, favoriteTeam]);

  if (selectedMatch) {
    return (
      <div className="flex flex-col h-full min-h-0">
        <div
          className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-5"
          style={{ borderBottom: `1px solid ${themeHairline(theme)}` }}
        >
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSelectedMatch(null)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold"
              style={tvPanelStyle(theme, true)}
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar ao Placar
            </button>
            <button
              type="button"
              onClick={onWatchLiveSports}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap"
              style={{
                backgroundColor: theme.accent,
                color: theme.isLight ? '#ffffff' : '#080b0d',
              }}
            >
              <Tv className="w-4 h-4" />
              Assistir Esportes Ao Vivo
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div
              className="flex items-center gap-1 p-1 rounded-xl"
              style={{ backgroundColor: theme.panel, border: `1px solid ${themeHairline(theme)}` }}
            >
              {[
                { id: 'stats', label: `Estatísticas (${detail?.stats.length ?? 0})` },
                { id: 'events', label: `Eventos (${detail?.events.length ?? 0})` },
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
            <button
              type="button"
              onClick={() => void openMatchDetail(selectedMatch)}
              className="p-2.5 rounded-xl"
              style={tvPanelStyle(theme, true)}
              title="Atualizar estatísticas"
              aria-label="Atualizar estatísticas"
            >
              <RefreshCw className={`w-4 h-4 ${detailLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Scoreboard Hero */}
        <div
          className="p-6 rounded-2xl mb-5 flex items-center justify-between gap-6"
          style={{
            ...tvPanelStyle(theme, true),
            border: selectedMatch.state === 'in' ? `1px solid ${theme.accent}` : undefined,
          }}
        >
          <div className="flex items-center gap-4 flex-1 justify-end text-right min-w-0">
            <span className="text-xl font-bold truncate">{selectedMatch.home}</span>
            {selectedMatch.homeLogo && (
              <img
                src={selectedMatch.homeLogo}
                alt={selectedMatch.home}
                referrerPolicy="no-referrer"
                className="w-12 h-12 object-contain shrink-0"
              />
            )}
          </div>

          <div className="text-center px-6 shrink-0">
            <div className="text-xs font-bold mb-1" style={{ color: theme.accent }}>
              {selectedMatch.league} · {selectedMatch.state === 'in' ? `● ${selectedMatch.status}` : selectedMatch.status}
            </div>
            <div className="text-4xl font-extrabold tabular-nums tracking-tight">
              {selectedMatch.score || 'vs'}
            </div>
            {(detail?.venue || selectedMatch.venue || detail?.referee) && (
              <div className="text-xs mt-1" style={{ color: theme.muted }}>
                {[detail?.venue || selectedMatch.venue, detail?.referee ? `Árbitro: ${detail.referee}` : '']
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            )}
          </div>

          <div className="flex items-center gap-4 flex-1 min-w-0">
            {selectedMatch.awayLogo && (
              <img
                src={selectedMatch.awayLogo}
                alt={selectedMatch.away}
                referrerPolicy="no-referrer"
                className="w-12 h-12 object-contain shrink-0"
              />
            )}
            <span className="text-xl font-bold truncate">{selectedMatch.away}</span>
          </div>
        </div>

        {/* Detail Content */}
        <div
          className="flex-1 min-h-0 rounded-2xl p-6 overflow-y-auto kp-scroll"
          style={tvPanelStyle(theme)}
        >
          {detailLoading ? (
            <div className="py-12 text-center text-sm" style={{ color: theme.muted }}>
              Carregando estatísticas, eventos e escalações...
            </div>
          ) : !detail ? (
            <div className="py-12 text-center text-sm" style={{ color: theme.muted }}>
              Detalhes completos disponíveis assim que a partida iniciar.
            </div>
          ) : detailTab === 'stats' ? (
            <div className="space-y-4 max-w-3xl mx-auto">
              {detail.stats.length === 0 ? (
                <p className="text-center text-sm" style={{ color: theme.muted }}>
                  Nenhuma estatística registrada ainda para esta partida.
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
                        className="h-2.5 rounded-full overflow-hidden flex"
                        style={{ backgroundColor: rgbToRgba(theme.text, 0.14) }}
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
                      className="text-sm font-bold tabular-nums w-14 shrink-0"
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
                {detail.homeLineup.length === 0 ? (
                  <p className="text-xs" style={{ color: theme.muted }}>
                    Escalação ainda não divulgada.
                  </p>
                ) : (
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
                )}
              </div>
              <div>
                <h3 className="text-sm font-bold mb-3">
                  {selectedMatch.away} {detail.awayFormation ? `(${detail.awayFormation})` : ''}
                </h3>
                {detail.awayLineup.length === 0 ? (
                  <p className="text-xs" style={{ color: theme.muted }}>
                    Escalação ainda não divulgada.
                  </p>
                ) : (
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
                )}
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
        className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-5"
        style={{ borderBottom: `1px solid ${themeHairline(theme)}` }}
      >
        <div
          className="flex items-center gap-1 p-1 rounded-xl overflow-x-auto"
          style={{ backgroundColor: theme.panel, border: `1px solid ${themeHairline(theme)}` }}
        >
          {FILTERS.map((f) => {
            const label = f.id === 'live' ? `${f.label} (${liveCount})` : f.label;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className="px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap tabular-nums"
                style={{
                  backgroundColor: filter === f.id ? theme.accent : 'transparent',
                  color: filter === f.id ? (theme.isLight ? '#ffffff' : '#080b0d') : theme.muted,
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onWatchLiveSports}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap"
            style={{
              backgroundColor: theme.accent,
              color: theme.isLight ? '#ffffff' : '#080b0d',
            }}
          >
            <Tv className="w-4 h-4" />
            Assistir Esportes Ao Vivo
          </button>

          <button
            type="button"
            onClick={() => setShowTeamPicker((v) => !v)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold whitespace-nowrap"
            style={tvPanelStyle(theme, true)}
          >
            <Star className="w-4 h-4" style={{ color: theme.accent }} />
            Meu Time: {favoriteTeam}
          </button>

          <button
            type="button"
            onClick={() => void fetchMatches(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap"
            style={tvPanelStyle(theme, true)}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
        </div>
      </div>

      {showTeamPicker && (
        <div
          className="mb-4 p-3.5 rounded-2xl flex flex-wrap items-center gap-2"
          style={tvPanelStyle(theme, true)}
        >
          <span className="text-xs font-bold mr-1" style={{ color: theme.muted }}>
            Escolha seu time favorito:
          </span>
          {POPULAR_CLUBS.map((club) => {
            const active = club.toLowerCase() === favoriteTeam.toLowerCase();
            return (
              <button
                key={club}
                type="button"
                onClick={() => {
                  onSelectFavoriteTeam(club);
                  setShowTeamPicker(false);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
                style={{
                  backgroundColor: active ? theme.accent : theme.elevated,
                  color: active ? (theme.isLight ? '#ffffff' : '#080b0d') : theme.text,
                }}
              >
                {club}
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="h-32 rounded-xl animate-pulse" style={{ backgroundColor: theme.panel }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div
          className="flex-1 rounded-2xl flex flex-col items-center justify-center p-10 text-center space-y-4"
          style={tvPanelStyle(theme)}
        >
          <Trophy className="w-10 h-10" style={{ color: theme.muted }} />
          <p className="text-base font-semibold">
            {filter === 'live'
              ? 'Nenhuma partida em andamento neste momento'
              : filter === 'mine'
              ? `Nenhuma partida de ${favoriteTeam} na rodada atual`
              : 'Nenhuma partida neste filtro'}
          </p>
          <button
            type="button"
            onClick={onWatchLiveSports}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold"
            style={{
              backgroundColor: theme.accent,
              color: theme.isLight ? '#ffffff' : '#080b0d',
            }}
          >
            <Tv className="w-4 h-4" />
            Abrir Canais de Esportes Ao Vivo
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 overflow-y-auto kp-scroll pr-2">
          {filtered.map((m) => (
            <button
              key={`${m.leagueCode}-${m.id}`}
              type="button"
              onClick={() => void openMatchDetail(m)}
              className="text-left p-5 rounded-2xl transition-transform duration-150 hover:scale-[1.015] flex flex-col justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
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
                  {m.state === 'in' ? `● ${m.status}` : m.status}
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

                <span className="text-xl font-extrabold tabular-nums px-2 shrink-0" style={{ color: theme.accent }}>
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
                {m.preview || m.venue || 'Ver estatísticas, lances e escalações →'}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
