import React, { useMemo, useState } from 'react';
import { AppWindow, Music2, Newspaper, Radio, Search, Trophy, Tv, X } from 'lucide-react';
import type { KpTheme } from '../themes';
import type { FootballMatch, IptvChannel, MediaTrack, NewsArticle, RadioStation } from '../types';
import type { LauncherTarget, PinnedTvApp } from './TvLauncherHome';
import { themeHairline, tvCardStyle, tvPanelStyle } from './TvMediaVisuals';

export const TvSpotlightSearch: React.FC<{
  theme: KpTheme;
  channels: IptvChannel[];
  radios: RadioStation[];
  tracks: MediaTrack[];
  matches: FootballMatch[];
  headlines: NewsArticle[];
  apps: PinnedTvApp[];
  onClose: () => void;
  onPlayChannel: (ch: IptvChannel) => void;
  onPlayRadio: (st: RadioStation) => void;
  onPlayTrack: (t: MediaTrack) => void;
  onLaunchApp: (a: PinnedTvApp) => void;
  onNavigate: (target: LauncherTarget) => void;
}> = ({
  theme,
  channels,
  radios,
  tracks,
  matches,
  headlines,
  apps,
  onClose,
  onPlayChannel,
  onPlayRadio,
  onPlayTrack,
  onLaunchApp,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const matchedChannels = useMemo(
    () => (q ? channels.filter((c) => c.name.toLowerCase().includes(q) || c.group.toLowerCase().includes(q)).slice(0, 6) : channels.slice(0, 4)),
    [channels, q]
  );
  const matchedRadios = useMemo(
    () => (q ? radios.filter((r) => r.name.toLowerCase().includes(q)).slice(0, 5) : radios.slice(0, 3)),
    [radios, q]
  );
  const matchedTracks = useMemo(
    () => (q ? tracks.filter((t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)).slice(0, 5) : tracks.slice(0, 3)),
    [tracks, q]
  );
  const matchedApps = useMemo(
    () => (q ? apps.filter((a) => a.name.toLowerCase().includes(q) || a.category.toLowerCase().includes(q)).slice(0, 5) : apps.slice(0, 4)),
    [apps, q]
  );
  const matchedMatches = useMemo(
    () => (q ? matches.filter((m) => `${m.home} ${m.away} ${m.league}`.toLowerCase().includes(q)).slice(0, 4) : []),
    [matches, q]
  );
  const matchedNews = useMemo(
    () => (q ? headlines.filter((h) => h.title.toLowerCase().includes(q)).slice(0, 4) : []),
    [headlines, q]
  );

  const hasAny =
    matchedChannels.length +
      matchedRadios.length +
      matchedTracks.length +
      matchedApps.length +
      matchedMatches.length +
      matchedNews.length >
    0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-start justify-center pt-16 px-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[78vh]"
        style={tvPanelStyle(theme, true)}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-6 py-4 flex items-center gap-3.5 border-b"
          style={{ borderColor: themeHairline(theme, true) }}
        >
          <Search className="w-5 h-5 shrink-0" style={{ color: theme.accent }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar canais IPTV, rádios, músicas, jogos, notícias ou apps da TV..."
            className="flex-1 bg-transparent text-base outline-none"
            style={{ color: theme.text }}
            autoFocus
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10"
            style={{ color: theme.muted }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {!hasAny && (
            <div className="py-10 text-center text-sm" style={{ color: theme.muted }}>
              Nenhum resultado encontrado para “{query}”.
            </div>
          )}

          {matchedChannels.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: theme.muted }}>
                <Tv className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                Canais IPTV
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {matchedChannels.map((ch, i) => (
                  <button
                    key={`${ch.name}-${i}`}
                    type="button"
                    onClick={() => {
                      onPlayChannel(ch);
                      onClose();
                    }}
                    className="px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold truncate"
                    style={tvCardStyle(theme, false)}
                  >
                    {ch.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedApps.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: theme.muted }}>
                <AppWindow className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                Aplicativos da TV
              </div>
              <div className="flex flex-wrap gap-2">
                {matchedApps.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      onLaunchApp(app);
                      onClose();
                    }}
                    className="px-3.5 py-2 rounded-xl text-sm font-semibold"
                    style={tvCardStyle(theme, false)}
                  >
                    {app.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedRadios.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: theme.muted }}>
                <Radio className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                Rádios Online
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {matchedRadios.map((r) => (
                  <button
                    key={r.uuid}
                    type="button"
                    onClick={() => {
                      onPlayRadio(r);
                      onClose();
                    }}
                    className="px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold truncate"
                    style={tvCardStyle(theme, false)}
                  >
                    {r.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedTracks.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: theme.muted }}>
                <Music2 className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                Músicas
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {matchedTracks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onPlayTrack(t);
                      onClose();
                    }}
                    className="px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold truncate"
                    style={tvCardStyle(theme, false)}
                  >
                    {t.title} · <span style={{ color: theme.muted }}>{t.artist}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedMatches.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: theme.muted }}>
                <Trophy className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                Placar da Bola
              </div>
              <div className="space-y-2">
                {matchedMatches.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      onNavigate('sports');
                      onClose();
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold flex justify-between"
                    style={tvCardStyle(theme, false)}
                  >
                    <span>
                      {m.home} {m.score} {m.away}
                    </span>
                    <span className="text-xs" style={{ color: theme.muted }}>
                      {m.league}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedNews.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: theme.muted }}>
                <Newspaper className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                Notícias
              </div>
              <div className="space-y-2">
                {matchedNews.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      onNavigate('news');
                      onClose();
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold truncate"
                    style={tvCardStyle(theme, false)}
                  >
                    {n.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
